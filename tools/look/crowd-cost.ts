// What a frame of an island takes, in two builds or more, turn about: the page's own milliseconds with nothing drawn, and what the card is handed.
//   node tools/look/crowd-cost.ts ISLAND.txt DIST [DIST...] [--rounds=24] [--frames=30]     (ISLAND: kept by tools/look/crowd-count.ts --kept)
// Views: the first zone whole, and from sixty and thirty metres of half height over its middle. The middle frame of each short round, and the least of the rounds: other work on the machine only ever adds.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { loadavg } from 'node:os'
import { chromium } from 'playwright'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const args = process.argv.slice(2), plain = args.filter((a) => !a.startsWith('--')), n = (name: string, or: number): number => Number(args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? or)
const [isle, ...dists] = plain as [string, ...string[]], text = readFileSync(isle, 'utf8'), rounds = n('rounds', 24), frames = n('frames', 30)
type Hooked = Window & { __areas: AreasHooks; __blind: boolean }
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
const VIEWS = { 'the zone whole': 186, 'sixty metres': 60, 'thirty metres': 30 } as const
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'], env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } as Record<string, string> })
const told = new Map<string, { ms: number[]; calls: number; triangles: number }>()
const pages = await Promise.all(dists.map(async (d) => {
  const root = resolve(d), site = createServer(async (q, r) => { const p = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname); try { const b = await readFile(join(root, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'text/html' }); r.end(b) } catch { r.writeHead(404).end() } })
  await new Promise<void>((done) => site.listen(0, '127.0.0.1', done))
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage()
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript((t) => {
    localStorage.setItem('dinopark.areas', t)
    const w = window as unknown as Hooked, gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>
    w.__blind = true
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear']) { const was = gl[k]!; gl[k] = function (this: unknown, ...a: unknown[]) { return w.__blind ? undefined : was.apply(this, a) } }
    gl.clientWaitSync = function (this: unknown) { return (this as WebGL2RenderingContext).CONDITION_SATISFIED }
  }, text)
  await page.goto(`http://127.0.0.1:${(site.address() as { port: number }).port}/index.html?areas=1&headless=1&kept=1`)
  await page.waitForFunction(() => '__areas' in window)
  const began = performance.now()
  await page.evaluate(() => { const g = (window as unknown as Hooked).__areas; g.enter('landing'); for (let i = 0; i < 120; i++) g.step(0.1) })
  console.log(`${d}: twelve seconds of the park in ${((performance.now() - began) / 1000).toFixed(1)} s`)
  return { d, page }
}))
for (let k = 0; k < rounds; k++) for (const [says, half] of Object.entries(VIEWS)) for (const { d, page } of pages) {
  const got = await page.evaluate(({ half, frames }) => {
    const g = (window as unknown as Hooked).__areas, all: number[] = []
    g.look({ x: 330, z: 977, half })
    for (let i = 0; i < 12; i++) g.step(1 / 60)
    for (let i = 0; i < frames; i++) { const t = performance.now(); g.step(1 / 60); all.push(performance.now() - t) }
    return { ms: all.sort((a, b) => a - b)[frames >> 1]!, ...g.cost(), out: g.run().escape !== null }
  }, { half, frames })
  if (got.out) console.log(`${d}: an animal is out, this row is not the park at rest`)
  const row = told.get(`${says}|${d}`) ?? { ms: [], calls: 0, triangles: 0 }
  row.ms.push(got.ms); row.calls = got.calls; row.triangles = got.triangles
  told.set(`${says}|${d}`, row)
}
console.log(`load ${loadavg()[0]!.toFixed(1)}`)
for (const says of Object.keys(VIEWS)) for (const { d } of pages) { const t = told.get(`${says}|${d}`)!; console.log(`${says.padEnd(16)} ${Math.min(...t.ms).toFixed(2).padStart(6)} ms a frame  ${String(t.calls).padStart(4)} calls  ${t.triangles.toLocaleString('en').padStart(10)} triangles   ${d}`) }
await browser.close()
process.exit(0)
