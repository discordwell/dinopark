/**
 * Whether the printing of the map stops the picture while he plays: a night on the built page, taken at once, and every frame of its first minute.
 *   node tools/paper/steady.ts [--query='areas=1&seed=120&days=18&cut=landing&attack=1'] [--seconds=60] [--card] [--map] [--late] [--cold] [--slow=N] [--size=960x540] [--shot=DIR]
 * `--card`: this Mac's own graphics card (one browser); `--at=URL`: the same, with a build served elsewhere; else it is drawn by the processor. `--map`: he has the map up as soon as he may. `--late`: all of it is printed while he plays, as on a machine that was too slow for the dark. `--cold`: with shaders the driver has never seen, as somebody has who plays for the first time. `--slow=N`: with a page so many times as slow as this machine's. `DRIVE_NO_BUILD=1` where dist/ is built.
 * Prints the frames over 50 ms with the second each was in, the middle frame, and of the printing how long each step held the card (window.__paperSteps) and when each sheet was done.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium, type Page } from 'playwright'
import { driveBuild } from '../drive.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const args = process.argv.slice(2), option = (name: string): string | undefined => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3), has = (name: string): boolean => args.includes(`--${name}`)
const query = option('query') ?? 'areas=1&seed=120&days=18&cut=landing&attack=1', seconds = Number(option('seconds') ?? 60), [w, h] = (option('size') ?? '960x540').split('x').map(Number) as [number, number], shots = option('shot')
if (shots !== undefined) mkdirSync(shots, { recursive: true })

interface Seen { frames: [at: number, ms: number][]; zero: number }
const card = has('card') || option('at') !== undefined ? await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }) : null
const watched = async (_page: Page | null, url: (file: string) => string): Promise<void> => {
  const page = card === null ? _page! : await card.newPage()
  await page.setViewportSize({ width: w, height: h })
  page.on('console', (m) => { if (/map|print/i.test(m.text())) console.log('page:', m.text().slice(0, 300)) })
  page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 300)))
  await page.addInitScript(keepPointerInPage)
  if (option('slow') !== undefined) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(option('slow')) })
  if (has('cold')) {
    // The driver keeps every shader it has once made, past the browser's own profile: here each run's are new to it, on the page and in what works beside it.
    const cold = `(() => { const own = ${(Math.random() * 1e6 + 10).toFixed(3)}, gl = WebGL2RenderingContext.prototype, source = gl.shaderSource; gl.shaderSource = function (shader, text) { source.call(this, shader, this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER ? text.replace(/void\\s+main\\s*\\(\\s*(void)?\\s*\\)\\s*\\{/, (m) => m + ' if(gl_FragCoord.x<-' + own + ') discard; ') : text) } })();\n`
    await page.addInitScript(cold)
    await page.route(/w-[^/]*\.js$/, async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: `if (typeof WebGL2RenderingContext !== 'undefined') ${cold}${await r.text()}` }) })
  }
  if (has('late')) await page.addInitScript(() => {
    const post = Worker.prototype.postMessage, wait = window.setTimeout
    // The printing is asked for as he takes the night over, and the dark does not wait for it (hooks.ts SHEET_WAITS).
    Worker.prototype.postMessage = function (this: Worker, data: unknown, ...more: []) { if (typeof data === 'object' && data !== null && 'print' in data) void wait(() => post.call(this, data, ...more), (window as unknown as { __seen?: unknown }).__seen === undefined ? 9000 : 0); else post.call(this, data, ...more) } as typeof post
    window.setTimeout = ((f: TimerHandler, ms?: number, ...rest: unknown[]) => wait(f, ms === 2500 ? 0 : ms, ...rest)) as typeof window.setTimeout
  })
  const from = Date.now()
  await page.goto(url(`index.html?${query}`))
  await page.getByText(/^Click (the view|to look around)/).first().waitFor({ timeout: 900_000 })
  console.log(`the night stood after ${((Date.now() - from) / 1000).toFixed(0)} s`)
  await page.evaluate(() => {
    const seen = window as unknown as { __seen: Seen }, zero = performance.now()
    seen.__seen = { frames: [], zero }
    let last = zero
    const tick = (now: number): void => { seen.__seen.frames.push([last - zero, now - last]); last = now; requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  })
  await page.mouse.click(w / 2, h / 2)
  await page.waitForTimeout(3000)
  const beat = 5000
  for (let t = 3000, n = 0; t < seconds * 1000; t += beat, n++) {
    if (!has('map')) await page.keyboard.down('KeyW')
    else if (await page.evaluate(() => document.querySelector<HTMLElement>('canvas.paper-map')?.style.display !== 'block')) await page.keyboard.press('KeyM')
    await page.waitForTimeout(beat * 0.7)
    await page.keyboard.up('KeyW')
    await page.mouse.move(w / 2 + (n % 2 ? -90 : 90), h / 2, { steps: 6 })
    await page.waitForTimeout(beat * 0.3)
    if (shots !== undefined && n < 6) await page.screenshot({ path: join(shots, `at-${Math.round((t + beat) / 1000)}.jpg`), type: 'jpeg', quality: 82 })
  }
  const { frames } = await page.evaluate(() => (window as unknown as { __seen: Seen }).__seen), steps = await page.evaluate(() => [...((window as unknown as { __paperSteps?: [number, string][] }).__paperSteps ?? [])])
  const sorted = frames.map(([, ms]) => ms).sort((a, b) => a - b), at = (share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0
  console.log(`${frames.length} frames in ${seconds} s: the middle one ${at(0.5).toFixed(0)} ms, one in a hundred over ${at(0.99).toFixed(0)}, the longest ${at(1).toFixed(0)}`)
  console.log(`over 25 ms: ${frames.filter(([, ms]) => ms > 25).length}`)
  const slow = frames.filter(([, ms]) => ms > Math.max(50, 2 * at(0.5)))
  console.log(`over 50 ms and twice the middle one: ${slow.length}${slow.length === 0 ? '' : `: ${slow.sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t, ms]) => `${ms.toFixed(0)} ms at ${(t / 1000).toFixed(1)} s`).join(', ')}`}`)
  const done = await page.evaluate(() => (window as unknown as { __paperDone?: number[] }).__paperDone ?? []), zero = await page.evaluate(() => (window as unknown as { __seen: Seen }).__seen.zero)
  if (done.length > 0) console.log(`sheets done at second ${done.map((t) => ((t - zero) / 1000).toFixed(1)).join(' and ')} of the night`)
  const by = steps.map(([ms]) => ms).sort((a, b) => a - b)
  if (by.length > 0) console.log(`steps of the printing while he played: ${by.length}; the middle one held the card ${by[Math.floor(by.length / 2)]!.toFixed(1)} ms, one in a hundred over ${by[Math.floor(by.length * 0.99)]!.toFixed(1)}, the longest ${by.at(-1)!.toFixed(1)}\n  the longest were ${[...steps].sort((a, b) => b[0] - a[0]).slice(0, 6).map(([ms, what]) => `${ms.toFixed(1)} (${what})`).join(', ')}`)
  await card?.close()
}
const at = option('at')
if (at === undefined) await driveBuild(3000, watched)
else await watched(null, (file) => new URL(file, at).href)
