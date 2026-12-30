// Usage: node tools/look/slow-frames.ts <address of a page> [--over 45] [--warm]
//   e.g. node tools/look/slow-frames.ts "https://…/?areas=1&seed=19&days=18&cut=landing&attack=1"
// Takes the control of a night, walks and turns for nine seconds on this machine's own graphics card, and says of every frame over so many ms when it was and what its
// graphics calls waited for. Two that wait in getProgramInfoLog are a program drawn for the first time (src/gfx/drawnOnce.ts draws one of each kind before the first picture).
//
// LOOK AT IT COLD. The driver keeps every shader it has once made, on the disk, past the browser's own profile: the first run of a build shows its slow frames and the second
// shows none, whatever was mended in between. Two candidates "had none" that way (far-faults 178, 2026-12-25). So each run here puts a line of its own into every fragment
// shader, which never does anything, and the driver has seen none of them; `--warm` leaves it out, as for somebody who has played before.
import { chromium } from 'playwright'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const args = process.argv.slice(2), at = args.indexOf('--over'), over = at < 0 ? 45 : Number(args[at + 1]), address = args[0]
if (address === undefined) throw new Error('which page?')
type Call = readonly [at: number, name: string, ms: number]
interface Told { readonly frames: readonly (readonly [at: number, ms: number])[]; readonly calls: readonly Call[]; readonly zero: number }

const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await (await browser.newContext({ viewport: { width: 1512, height: 860 }, deviceScaleFactor: 2 })).newPage()
await page.addInitScript(keepPointerInPage)
await page.addInitScript((cold: boolean) => {
  const calls: Call[] = [], gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>
  ;(window as unknown as { __calls: Call[] }).__calls = calls
  const own = (Math.random() * 1e6 + 10).toFixed(3), source = WebGL2RenderingContext.prototype.shaderSource
  if (cold) WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
    const fragment = this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER
    source.call(this, shader, fragment ? text.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (m) => `${m} if(gl_FragCoord.x<-${own}) discard; `) : text)
  }
  for (const name of ['linkProgram', 'getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'bufferData', 'readPixels', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const was = gl[name]!
    gl[name] = function (...a) { const t = performance.now(), r = was.apply(this, a), ms = performance.now() - t; if (ms > 0.4 || name === 'linkProgram') calls.push([t, name, ms]); return r }
  }
}, !args.includes('--warm'))
await page.goto(address, { waitUntil: 'load', timeout: 90_000 })
await page.getByText(/^Click (the view|to look around)/).first().waitFor({ timeout: 240_000 })
await page.waitForTimeout(500)
await page.evaluate(() => {
  const w = window as unknown as { __told: { frames: [number, number][]; zero: number } }, zero = performance.now()
  w.__told = { frames: [], zero }
  let last = zero
  const tick = (now: number): void => { w.__told.frames.push([last, now - last]); last = now; requestAnimationFrame(tick) }
  requestAnimationFrame(tick)
})
await page.mouse.click(756, 430)
await page.waitForTimeout(600)
for (let i = 0; i < 3; i++) {
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(2200)
  await page.mouse.move(756 + (i % 2 ? -160 : 160), 430, { steps: 12 })
  await page.waitForTimeout(600)
}
await page.keyboard.up('KeyW')
const { frames, calls, zero } = await page.evaluate((): Told => { const w = window as unknown as { __told: Omit<Told, 'calls'>; __calls: Call[] }; return { ...w.__told, calls: w.__calls } })
await browser.close()
const slow = frames.filter(([, ms]) => ms > over)
console.log(`${frames.length} frames, ${slow.length} over ${over} ms`)
for (const [from, ms] of slow) {
  const by = new Map<string, [number, number]>()
  for (const [t, name, took] of calls) if (t >= from - 1 && t <= from + ms + 1) { const g = by.get(name) ?? [0, 0]; by.set(name, [g[0] + 1, g[1] + took]) }
  console.log(`  ${((from - zero) / 1000).toFixed(2)} s: ${ms.toFixed(0)} ms; ${[...by].sort((a, b) => b[1][1] - a[1][1]).slice(0, 4).map(([name, [n, took]]) => `${name} ${n} times ${took.toFixed(0)} ms`).join(', ')}`)
}
