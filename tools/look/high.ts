// The whole island from high up, in one build or more by the same eye.
//   node tools/look/high.ts OUT DIST[,DIST...] [--isles=3,7,13] [--from=.audit/high] [--at=whole,high,low,zone or metres] [--also=plain,alarm,out,hand,evening,point,names] [--size=1280x720] [--ask=QUERY]
// ISLES: files FROM/N.txt, and N-alarm.txt and N-evening.txt, an island as the browser keeps it (made by tools/look/high-isles.ts). Pictures go to OUT/<build>-<isle>-<at>[-<also>].jpg; <build> is the folder's own name.
//   film    --film: ten seconds from the whole island down to one zone and up again, OUT/<build>-<isle>.mp4
//   cost    --cost: at a height in metres he is on his way up or down, and both drawings are there. Draw calls, triangles and milliseconds of a picture at each height, nothing photographed, and the longest picture of the first ones after the island opens
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { availableParallelism, loadavg } from 'node:os'
import { basename, extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { areaName, waysOn } from '../../src/core/areas/state.ts'
import { placeOnIsle } from '../../src/core/journey/place.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { AHEAD } from '../areas/goesSoon.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

type Hooked = Window & { __areas: AreasHooks; __blind: boolean }
const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or, has = (n: string): boolean => args.includes(`--${n}`)
const [out, dists] = args.filter((a) => !a.startsWith('--')) as [string, string]
const isles = flag('isles', '3,7,13').split(','), from = flag('from', '.audit/high'), also = flag('also', 'plain').split(','), [width, height] = flag('size', '1280x720').split('x').map(Number) as [number, number], ask = flag('ask', '')
/** Half the view's height, metres, of the four heights; the first is what the page itself takes for the whole island. */
const HEIGHTS: Readonly<Record<string, number>> = { whole: 0, high: 700, low: 430, zone: 215 }
const at = flag('at', Object.keys(HEIGHTS).join()).split(',')
const halfOf = (h: string): number => HEIGHTS[h] ?? Number(h)
mkdirSync(out, { recursive: true })
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
const browser = await chromium.launch({ channel: 'chromium', args: [process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'], env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } as Record<string, string> })

async function serve(dist: string): Promise<string> {
  const root = resolve(dist), site = createServer(async (q, r) => { const p = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname); try { const b = await readFile(join(root, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'text/html' }); r.end(b) } catch { r.writeHead(404).end() } })
  await new Promise<void>((done) => site.listen(0, '127.0.0.1', done))
  return `http://127.0.0.1:${(site.address() as { port: number }).port}/`
}
/** So many steps of the game, the last of them alone drawn. */
const step = (page: Page, seconds: number, n = 1): Promise<void> => page.evaluate(([s, k]) => { const w = window as unknown as Hooked; for (let i = 0; i < k!; i++) { w.__blind = i < k! - 1; w.__areas.step(s!) } }, [seconds, n])

async function opened(url: string, isle: string): Promise<{ page: Page; first: number[] }> {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage()
  page.setDefaultTimeout(110_000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${isle}: ${e.message}`))
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript((text) => { 
    localStorage.setItem('dinopark.areas', text)
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>, w = window as unknown as { __blind: boolean }, on = new WeakMap<object, unknown>()
    gl.clientWaitSync = function (this: unknown) { return (this as WebGL2RenderingContext).CONDITION_SATISFIED }
    // While `__blind` nothing is drawn to the page's own surface, only what is kept: the pictures of the zones.
    w.__blind = true
    const bind = gl.bindFramebuffer!
    gl.bindFramebuffer = function (this: object, target: unknown, surface: unknown) { if (target !== (this as WebGL2RenderingContext).READ_FRAMEBUFFER) on.set(this, surface); return bind.call(this, target, surface) }
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear']) { const was = gl[k]!; gl[k] = function (this: object, ...a: unknown[]) { return w.__blind && !on.get(this) ? undefined : was.apply(this, a) } }
  }, readFileSync(join(from, `${isle}.txt`), 'utf8'))
  await page.goto(`${url}index.html?areas=1&headless=1&kept=1${ask && `&${ask}`}`)
  await page.waitForFunction(() => '__areas' in window)
  // Every zone's picture, one a frame.
  const first = await page.evaluate((cost) => { const w = window as unknown as Hooked, g = w.__areas, all: number[] = []; w.__blind = !cost; for (let i = 0; i < 18; i++) { const t = performance.now(); g.step(1 / 30); all.push(performance.now() - t) } return all }, has('cost'))
  return { page, first }
}
/** The view of the whole island is the page's own: its key for it. */
async function whole(page: Page): Promise<{ x: number; z: number; half: number }> {
  await page.evaluate(() => { const g = (window as unknown as Hooked).__areas; if (g.view().half < 471) dispatchEvent(new KeyboardEvent('keydown', { code: 'Home', bubbles: true })) })
  await step(page, 1 / 4, 5)
  return page.evaluate(() => ({ ...(window as unknown as Hooked).__areas.view() }))
}
/** From the whole island toward the middle of the landing, as the wheel goes. */
const between = (all: { x: number; z: number; half: number }, half: number): { x: number; z: number; half: number } => { const k = Math.min(1, (all.half - half) / (all.half - 470)); return { x: all.x + (360 - all.x) * k, z: all.z + (960 - all.z) * k, half } }

async function pictures(page: Page, build: string, isle: string): Promise<void> {
  const all = await whole(page), to = (h: string): { x: number; z: number; half: number } => (h === 'whole' ? all : between(all, halfOf(h)))
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${build}-${isle}-${name}.jpg`), type: 'jpeg', quality: 90 }) }
  const look = (h: string): Promise<void> => page.evaluate((v) => (window as unknown as Hooked).__areas.look(v), to(h)).then(() => step(page, 1 / 5, 2))
  const point = async (x: number, y: number): Promise<void> => { await page.mouse.move(x - 4, y); await page.mouse.move(x, y); await step(page, 1 / 30, 3) }
  await point(width - 8, 60)
  if (also.includes('plain')) for (const h of at) { await look(h); await shot(h) }
  if (also.includes('point')) {
    // The pointer on the middle of the second zone.
    await look('whole')
    const p = await page.evaluate(() => { const g = (window as unknown as Hooked).__areas, id = g.isle().areas[2]!.id, [, x, z] = /@(-?\d+),(-?\d+)/.exec(id)!; return g.pageOf((Number(x) + 0.7) * 240, (Number(z) + 0.7) * 240) })
    await point(p.x, p.y); await shot('whole-point'); await point(width - 8, 60)
  }
  if (also.includes('names')) {
    // Every zone's name on a small plate: a picture for the choice, and nothing the game does (notes/design/13: from far the names are on the pointer).
    const { isle: his } = openIsle(readFileSync(join(from, `${isle}.txt`), 'utf8'))!.run, plates = his.areas.map((a) => { const m = placeOnIsle(waysOn(his), a.id); return { name: areaName(his, a.id), x: m.x + 40, z: m.z + 40 } })
    for (const h of at.filter((h) => h === 'whole' || h === 'high')) {
      await look(h)
      await page.evaluate((all) => {
        document.querySelectorAll('.high-name').forEach((e) => e.remove())
        for (const p of all) { const at = (window as unknown as Hooked).__areas.pageOf(p.x, p.z), e = Object.assign(document.createElement('div'), { className: 'high-name', textContent: p.name }); e.style.cssText = `position:fixed;left:${at.x}px;top:${at.y}px;transform:translate(-50%,-50%);z-index:3;background:var(--b-sign,#123849);color:var(--b-sign-ink,#fff5d5);font:600 11px/1 var(--b-type,sans-serif);letter-spacing:.03em;text-transform:uppercase;padding:3px 6px 2px;border-radius:3px;border-top:2px solid #6fb7e6;white-space:nowrap;pointer-events:none`; document.querySelector('.ar .chips')!.append(e) }
      }, plates)
      await shot(`${h}-names`)
    }
    await page.evaluate(() => document.querySelectorAll('.high-name').forEach((e) => e.remove()))
  }
  if (also.includes('hand')) {
    // An animal of the landing's on its way to another zone.
    await page.evaluate(() => { const g = (window as unknown as Hooked).__areas, r = g.run() as unknown as { isle: { cashM: number } }; r.isle = { ...r.isle, cashM: 400 } })
    const pen = await page.evaluate(() => { const g = (window as unknown as Hooked).__areas, a = g.isle().areas[0]!, p = a.site.pens.at(-1)!; g.look({ x: ((p.corner % 30) + 1.5) * 24, z: 720 + (Math.floor(p.corner / 30) + 1.5) * 24, half: 130 }); g.step(1 / 30); return g.pageOf(((p.corner % 30) + 1.5) * 24, 720 + (Math.floor(p.corner / 30) + 1.5) * 24) })
    await point(pen.x, pen.y); await page.mouse.down(); await step(page, 1 / 30); await page.mouse.up(); await step(page, 1 / 10, 10)
    const took = await page.evaluate(() => { const b = document.querySelector<HTMLElement>('.run-animal [data-action="crate"]') ?? document.querySelector<HTMLElement>('.run-animal [data-action="move"]'); b?.scrollIntoView({ block: 'nearest' }); const r = b?.getBoundingClientRect(); return r ? { what: b!.dataset.action, x: r.x + r.width / 2, y: r.y + r.height / 2 } : null })
    if (took) { await page.mouse.move(took.x - 4, took.y); await page.mouse.click(took.x, took.y) }
    await step(page, 1 / 10, 14); await look('whole'); await point(width * 0.62, height * 0.55); await step(page, 1 / 10, 6)
    console.log(`${build} ${isle}: in the hand by ${took?.what}: ${await page.evaluate(() => JSON.stringify((window as unknown as Hooked).__areas.zones()))}`)
    await shot('whole-hand')
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await step(page, 1 / 10, 6)
  }
}

/** The whole island, and nearer, while something is the matter or in the evening. */
async function stateOf(page: Page, build: string, isle: string, state: 'alarm' | 'out' | 'evening' | ''): Promise<void> {
  await page.mouse.move(width - 8, 60)
  const all = await whole(page)
  // On till the page says that it goes at any moment.
  if (state !== 'evening') await page.evaluate((n) => { const w = window as unknown as Hooked; w.__blind = true; w.__areas.skip(n); for (let i = 0; i < 90 && !w.__areas.run().escape && !document.querySelector('.chip.gold,.b-news.alarm,.b-news.warns'); i++) { w.__areas.skip(4); w.__areas.step(0.05) } }, AHEAD - 90)
  if (state === 'out') await page.evaluate(() => { const g = (window as unknown as Hooked).__areas; (window as unknown as Hooked).__blind = true; for (let i = 0; i < 200 && !g.run().escape; i++) { g.skip(3); g.step(0.05) } })
  for (const h of at.filter((h) => h === 'whole' || (h === 'low' && state === 'evening'))) { await page.evaluate((v) => (window as unknown as Hooked).__areas.look(v), h === 'whole' ? all : between(all, halfOf(h))); await step(page, 1 / 5, 3); await page.screenshot({ path: join(out, `${build}-${isle}-${h}-${state}.jpg`), type: 'jpeg', quality: 90 }) }
}

const film = async (page: Page, build: string, isle: string): Promise<void> => {
  const all = await whole(page), low = between(all, HEIGHTS.zone!), n = 300, file = join(out, `${build}-${isle}.mp4`)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] })
  for (let i = 0; i < n; i++) {
    // Whole for a second, in for three and a half, one zone for a second, out for three and a half, and a second whole.
    const t = i / 30, u = t < 1 ? 0 : t < 4.5 ? (t - 1) / 3.5 : t < 5.5 ? 1 : t < 9 ? 1 - (t - 5.5) / 3.5 : 0, e = u * u * (3 - 2 * u), half = all.half * (low.half / all.half) ** e
    await page.evaluate((v) => { const w = window as unknown as Hooked; w.__blind = false; w.__areas.look(v); w.__areas.step(1 / 30) }, between(all, half))
    if (!ff.stdin!.write(await page.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin!.once('drain', r))
  }
  ff.stdin!.end()
  await new Promise((r) => ff.on('close', r))
}

const cost = async (page: Page, build: string, isle: string, first: readonly number[]): Promise<void> => {
  const all = await whole(page), rows: string[] = [`first 18 pictures: longest ${Math.max(...first.slice(1)).toFixed(0)} ms, mean ${(first.slice(1).reduce((a, b) => a + b, 0) / (first.length - 1)).toFixed(0)}`]
  for (const h of at) {
    const got = await page.evaluate((v) => {
      const w = window as unknown as Hooked, g = w.__areas; w.__blind = false; const gl = document.querySelector('canvas')!.getContext('webgl2')!, ms: number[] = []
      g.look(v); for (let i = 0; i < 14; i++) { w.__blind = i < 11; g.look({ ...v, half: v.half + (v.moves ? i % 2 : 0) }); g.step(1 / 30) }
      const dot = new Uint8Array(4)
      // Until the picture is there: the card, here the processor, has done all of it.
      for (let i = 0; i < 11; i++) { const t = performance.now(); if (v.moves) g.look({ ...v, half: v.half + (i % 2) }); g.step(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); ms.push(performance.now() - t) }
      ms.sort((a, b) => a - b)
      return { ...g.cost(), ms: ms[5]!, least: ms[0]! }
    }, { ...(h === 'whole' ? all : between(all, halfOf(h))), moves: !(h in HEIGHTS) })
    rows.push(`${h}: ${got.calls} calls, ${Math.round(got.triangles / 1000)}k triangles, ${got.ms.toFixed(1)} ms (least ${got.least.toFixed(1)}), ${got.pictures} pictures ${got.pictureMB.toFixed(0)} MB`)
  }
  console.log(`${build} ${isle} (load ${loadavg()[0]!.toFixed(1)} of ${availableParallelism()})\n  ${rows.join('\n  ')}`)
}

/** Another state of an island is another page of it. */
const states = (['alarm', 'out', 'evening'] as const).filter((a) => also.includes(a)), jobs = dists.split(',').flatMap((d) => isles.flatMap((isle) => [...(also.some((a) => !(states as readonly string[]).includes(a)) || has('cost') || has('film') ? [{ d, isle, state: '' as const }] : []), ...states.map((state) => ({ d, isle, state }))]))
const one = async ({ d, isle, state }: { d: string; isle: string; state: 'alarm' | 'out' | 'evening' | '' }): Promise<void> => {
  const t = Date.now(), build = basename(d).replace(/^dist-/, ''), { page, first } = await opened(await serve(d), state ? `${isle}-${state === 'out' ? 'alarm' : state}` : isle)
  if (has('cost')) await cost(page, build, isle, first)
  else if (has('film')) await film(page, build, isle)
  else if (state) await stateOf(page, build, isle, state)
  else await pictures(page, build, isle)
  await page.context().close()
  console.log(`${build} ${isle}: ${((Date.now() - t) / 1000).toFixed(0)} s`)
}
// What is measured is measured alone.
if (has('cost')) for (const j of jobs) await one(j)
else await Promise.all(jobs.map((j) => one(j).catch((e: unknown) => console.log(`${j.d} ${j.isle}: ${(e as Error).message.slice(0, 400)}`))))
await browser.close()
process.exit(0)
