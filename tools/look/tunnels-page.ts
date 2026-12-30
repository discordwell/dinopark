// "Show tunnels" on the built page (src/game/builder/underground.ts): one place of a scripted zoo whose builder digs tunnels, as it is and with them shown.
//   node tools/look/tunnels-page.ts OUT [names, by commas] [--zoo='seed=45&played=careful&days=9'] [--at=X,Z] [--near=3] [--isle='seed=1&days=16'] [--cost] [--card]
// DIST=folder: a built page; without it dist/. tools/look/tunnel-places.ts finds zoos where one lies in the open.
//   day; walk (a guests' walk laid over the tunnel, which lies there from then on); on; hand (a pen in the hand, its keepers as is usual there, and hand-t: the other way); evening; evening-on; whole, whole-on; isle, isle-on, isle-whole (a zone of the island, and all of it)
//   fresh: from a new zoo to its first pen with a tunnel, by mouse
//   --cost   what a frame of each view costs: calls, triangles, and milliseconds until the graphics card has done with it, the least and the median of 60. --card: on this machine's own card, else in software
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { areaSpec } from '../../src/core/data/areas.ts'
import { act } from '../../src/core/frontback/actions.ts'
import { KIND, W, doorOf, isPath, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { openToSky } from '../../src/core/frontback/staffWay.ts'
import { isBelow } from '../../src/core/frontback/ways.ts'
import { MONTH_TICKS, months } from '../../src/core/running/clock.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { roomNear } from './tunnel-places.ts'

type Win = Window & { __run?: RunHooks; __areas?: AreasHooks; __drawn?: { calls: number; tris: number; gl: WebGL2RenderingContext | null } }
const args = process.argv.slice(2), [out = 'shots/tunnels', only = ''] = args.filter((a) => !a.startsWith('--'))
const flag = (name: string, usual: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? usual
const zoo = flag('zoo', 'seed=45&played=careful&days=9'), isle = flag('isle', 'seed=1&days=16'), cost = args.includes('--cost'), card = args.includes('--card'), near = Number(flag('near', '4'))
const names = only.split(',').filter(Boolean), wants = (n: string): boolean => names.length === 0 || names.includes(n)
const [spotX, spotZ] = flag('at', '275,444').split(',').map(Number) as [number, number]
mkdirSync(out, { recursive: true })

const dist = resolve(process.env.DIST ?? 'dist'), types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
const server = createServer((req, res) => {
  const file = join(dist, decodeURIComponent((req.url ?? '/').split('?')[0]!))
  if (!existsSync(file) || statSync(file).isDirectory()) return void res.writeHead(404).end()
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const { port } = server.address() as { port: number }
const browser = await chromium.launch(card ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] } : { channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

const plain = (_: string, v: unknown): unknown => (ArrayBuffer.isView(v) ? { cells: [...(v as Uint8Array)] } : v)
const revived = (k: string, v: { cells?: number[] } | null): unknown => (v?.cells && ['kind', 'owner', 'pathParent', 'laneParent', 'below'].includes(k) ? (k === 'kind' ? Uint8Array.from(v.cells) : Int16Array.from(v.cells)) : v)
const M = 24, mid = (c: number): { x: number; z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })

async function opened(query: string): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(600_000)
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript(() => {
    const n = ((window as Win).__drawn = { calls: 0, tris: 0, gl: null as WebGL2RenderingContext | null })
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
      const was = WebGL2RenderingContext.prototype[name] as (...a: number[]) => void
      ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...a: number[]) {
        n.gl = this
        n.calls++
        n.tris += ((name.startsWith('drawE') ? a[1]! : a[2]!) * (name.endsWith('Instanced') ? a.at(-1)! : 1)) / 3
        was.apply(this, a)
      }
    }
  })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await page.goto(`http://127.0.0.1:${port}/index.html?${query}`)
  return page
}
/** What a frame costs that is drawn again and again, `step` its hook. */
const costOf = (page: Page, isleToo: boolean): Promise<string> => page.evaluate((onIsle) => {
  const w = window as Win, n = w.__drawn!, step = (s: number): void => (onIsle ? w.__areas!.step(s) : w.__run!.step(s)), pixel = new Uint8Array(4)
  for (let i = 0; i < 20; i++) step(1 / 60)
  n.calls = n.tris = 0
  step(1 / 60)
  const said = `${n.calls} calls, ${Math.round(n.tris)} triangles`, ms: number[] = []
  // The card has done with a picture when a point of it can be read.
  const until = (): void => n.gl!.readPixels(0, 0, 1, 1, n.gl!.RGBA, n.gl!.UNSIGNED_BYTE, pixel)
  until()
  for (let i = 0; i < 60; i++) { const from = performance.now(); step(1 / 60); until(); ms.push(performance.now() - from) }
  ms.sort((a, b) => a - b)
  return `${said}, ${ms[0]!.toFixed(1)} ms at the least, ${ms[30]!.toFixed(1)} the median`
}, isleToo)

/** The place with a guests' walk over an open square of its tunnel, as near as there is: from the nearest walk to there, straight across, and some squares on or to a walk on the other side. */
function walkOver(was: FbPark, off: (c: number) => number): FbPark | null {
  const free = (c: number): boolean => was.kind[c] === KIND.free && !isBelow(was, c), beside = (c: number): number[] => [c - 1, c + 1, c - W, c + W].filter((n) => n >= 0 && n < was.kind.length && Math.abs(xOf(n) - xOf(c)) < 2)
  /** The squares from `first` to where a walk is beside one; null: none so near. */
  const way = (first: number): number[] | null => {
    if (!free(first)) return null
    const from = new Map([[first, -1]])
    for (const c of from.keys()) {
      if (beside(c).some((n) => isPath(was.kind[n]!))) { const out: number[] = []; for (let n = c; n >= 0; n = from.get(n)!) out.push(n); return out }
      if (from.size < 120) for (const n of beside(c)) if (free(n) && !from.has(n)) from.set(n, c)
    }
    return null
  }
  for (const c of [...was.kind.keys()].filter((k) => openToSky(was, k)).sort((a, b) => off(a) - off(b))) for (const by of [1, -1, W, -W]) {
    if (isBelow(was, c - by) || isBelow(was, c + by)) continue
    const near = way(c - by), over = way(c + by)
    if (!near) continue
    const put = [...near, c, ...(over && over.length < 7 ? [...over].reverse() : free(c + by) ? [c + by] : [])], got = act({ ...was, cashM: 500 }, { type: 'walk', put, take: [] })
    if (got.ok) { console.log(`a walk of ${put.length} squares over ${xOf(c)},${yOf(c)}`); return got.park }
    console.log(`not over ${xOf(c)},${yOf(c)}: ${JSON.stringify(got.refusal)}`)
  }
  return null
}
const shot = async (page: Page, name: string, onIsle = false): Promise<void> => {
  await page.screenshot({ path: join(out, `${name}.png`), timeout: 600_000 })
  console.log(`${name}${cost ? `: ${await costOf(page, onIsle)}` : ''}`)
}

if (['day', 'walk', 'on', 'hand', 'evening', 'evening-on', 'whole', 'whole-on'].some(wants)) {
  const page = await opened(`day=run&headless=1&escape=none&${zoo}&keepers=tunnel&tunnels=1`)
  await page.waitForFunction(() => (window as Win).__run !== undefined)
  const step = (n = 8): Promise<void> => page.evaluate((k) => { for (let i = 0; i < k; i++) (window as Win).__run!.step(0.1) }, n)
  const parkNow = async (): Promise<FbPark> => JSON.parse(await page.evaluate((f) => { const p = new Function(`return ${f}`)() as (k: string, v: unknown) => unknown; return JSON.stringify((window as Win).__run!.run().park, p) }, plain.toString()), revived) as FbPark
  const setPark = (p: FbPark): Promise<void> => page.evaluate(({ text, f }) => { const revive = new Function(`return ${f}`)() as (k: string, v: never) => unknown, r = (window as Win).__run!.run() as { park: FbPark }; r.park = { ...(JSON.parse(text, revive as never) as FbPark), day: r.park.day } }, { text: JSON.stringify(p, plain), f: revived.toString() })
  /** The view on a place of the site, `by` a step of the wheel. */
  const view = async (at: { x: number; z: number }, by: number): Promise<void> => {
    const park = await parkNow(), pens = [...park.kind.keys()].filter((c) => park.kind[c] === KIND.pen), middle = (of: (c: number) => number): number => (pens.reduce((s, c) => s + of(c), 0) / Math.max(1, pens.length)) * M
    // The hook goes nearer and never back: out to the whole first, by the wheel.
    await page.mouse.move(640, 300)
    for (let i = 0; i < 9; i++) { await page.mouse.wheel(0, 240); await step(1) }
    await page.evaluate(([e, s, n]) => (window as Win).__run!.look(e!, s!, n!), [at.x - middle(xOf), at.z - middle(yOf), by])
    await step(14)
  }
  const show = async (is: boolean): Promise<void> => {
    if ((await page.locator('[data-sign="tunnels"]').first().getAttribute('aria-pressed')) !== String(is)) await page.keyboard.press('KeyV')
    await step(6)
  }
  const here = { x: spotX, z: spotZ }, off = (c: number): number => Math.hypot(mid(c).x - spotX, mid(c).z - spotZ), was = await parkNow()
  await view(here, near)
  if (wants('day')) await shot(page, 'day')
  // A guests' walk laid straight over the tunnel, and from here on it lies there.
  const walks = wants('walk') ? walkOver(was, off) : null, now = walks ?? was
  if (wants('walk')) { if (!walks) console.log('no walk goes over it here'); else { await setPark(now); await step(12); await shot(page, 'walk') } }
  if (wants('on')) { await show(true); await shot(page, 'on'); await show(false) }
  if (wants('hand')) {
    // A pen in the hand where it can stand in the picture, and for which something is dug.
    const can = roomNear(now, spotX, spotZ, 170).filter((r) => r.dug > 1).sort((a, b) => Math.abs(a.dug - 6) - Math.abs(b.dug - 6) || off(a.centre) - off(b.centre))[0]
    if (!can) console.log('no room for a pen in the hand')
    else {
      await page.evaluate(() => { const r = (window as Win).__run!.run() as { park: FbPark }; r.park = { ...r.park, cashM: 500 } })
      await page.locator('[data-b="sign:animals"]').first().evaluate((b) => (b as HTMLElement).click())
      await step(3)
      await page.locator(`[data-action="hold"][data-id*="${can.name}"]`).first().evaluate((b) => (b as HTMLElement).click(), undefined, { timeout: 20_000 }).catch(() => console.log('no tile for it'))
      await step(3)
      const at = await page.evaluate((c) => (window as Win).__run!.screenAt(c), can.centre)
      if (at) { await page.mouse.move(at.x - 30, at.y); await page.mouse.move(at.x, at.y); await step(6) }
      console.log(`a ${can.name} in the hand at ${xOf(can.centre)},${yOf(can.centre)}, ${can.dug} squares to dig`)
      await shot(page, 'hand')
      // And the other way, where that is not the usual one there.
      await page.keyboard.press('KeyT')
      await step(6)
      await shot(page, 'hand-t')
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await step(6)
    }
    await setPark(now)
  }
  if (wants('evening') || wants('evening-on')) {
    // An evening is had only in the zoo's last months: a zoo that has come so far, with this one's ground laid into it as its evening begins.
    await page.goto(page.url().replace(/days=\d+/, 'days=14'))
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    const called = await page.evaluate(() => { const h = (window as Win).__run!, r = h.run() as unknown as { park: FbPark }; r.park = { ...r.park, cashM: 200 }; return h.enter({ kind: 'evening', pen: r.park.pens[0]!.id, ride: null, ahead: 1 } as never) })
    if (!called) console.log('no evening could be called')
    const to = await page.evaluate(([m, s]) => { const h = (window as Win).__run!; return (Math.floor(h.run().tick / m!) + 1) * m! + s! }, [MONTH_TICKS, months(0.93)])
    for (let i = 0; i < 40; i++) if (await page.evaluate(async (t) => { const h = (window as Win).__run!; h.skip(t - h.run().tick); if (h.run().escape) await h.answer(); return t - h.run().tick }, to) <= 0) break
    await setPark(now)
    await view(here, near)
    if (wants('evening')) await shot(page, 'evening')
    if (wants('evening-on')) { await show(true); await shot(page, 'evening-on'); await show(false) }
  }
  if (wants('whole') || wants('whole-on')) {
    await view({ x: 290, z: 290 }, 7)
    if (wants('whole')) await shot(page, 'whole')
    if (wants('whole-on')) { await show(true); await shot(page, 'whole-on') }
  }
  await page.close()
}
if (names.includes('fresh')) {
  // From a new zoo to the first pen with a tunnel, by mouse and keys as anybody plays it: what stands on the bar and in the hand on the way there.
  const page = await opened(`day=run&headless=1&escape=none&seed=${new URLSearchParams(zoo).get('seed') ?? 45}`)
  await page.waitForFunction(() => (window as Win).__run !== undefined)
  const step = (n = 8): Promise<void> => page.evaluate((k) => { for (let i = 0; i < k; i++) (window as Win).__run!.step(0.1) }, n)
  const now = async (): Promise<{ park: FbPark; tick: number; guests: number }> => { const r = JSON.parse(await page.evaluate((f) => { const q = new Function(`return ${f}`)() as (k: string, v: unknown) => unknown, run = (window as Win).__run!.run(); return JSON.stringify({ park: run.park, tick: run.tick, guests: (run as unknown as { today?: { guests?: number } }).today?.guests ?? 0 }, q) }, plain.toString()), revived) as { park: FbPark; tick: number; guests: number }; return r }
  const sign = (): Promise<string> => page.evaluate(() => { const b = document.querySelector<HTMLElement>('[data-sign="tunnels"]'); return !b || b.hidden ? 'no switch' : b.getAttribute('aria-pressed') === 'true' ? 'switch on' : 'switch off' })
  await step(10)
  console.log(`a new zoo: ${await sign()}`)
  let done = false
  for (let turn = 0; turn < 60 && !done; turn++) {
    const { park, tick } = await now(), tile = page.locator('[data-action="hold"][data-id*="gallimimus"]').first()
    const spots = roomNear({ ...park, cashM: 500 }, 290, 290, 400).filter((r) => r.name === 'gallimimus').sort((a, b) => Math.hypot(xOf(a.centre) - 12, yOf(a.centre) - 12) - Math.hypot(xOf(b.centre) - 12, yOf(b.centre) - 12)), spot = spots.find((r) => r.dug > 0) ?? spots[0]
    if (park.cashM < 13 || !spot) { await page.evaluate((m) => (window as Win).__run!.skip(m), Math.round(MONTH_TICKS / 4)); await step(4); continue }
    if (!(await tile.isVisible().catch(() => false))) { await page.locator('[data-b="sign:animals"]').first().evaluate((b) => (b as HTMLElement).click()); await step(3) }
    await tile.evaluate((b) => (b as HTMLElement).click())
    await step(3)
    const at = await page.evaluate((c) => (window as Win).__run!.screenAt(c), spot.centre)
    if (!at) { console.log('the place is not on the page'); break }
    await page.mouse.move(at.x - 30, at.y); await page.mouse.move(at.x, at.y); await step(6)
    const plates = await page.evaluate(() => document.querySelectorAll('[data-v="back"],[data-v="allRound"],[data-v="tunnel"]').length)
    if (plates && (await page.evaluate(() => document.querySelector('[data-v="back"].on') !== null))) { await page.keyboard.press('KeyT'); await step(6) }
    if (plates) await shot(page, 'fresh-hand')
    await page.mouse.click(at.x, at.y)
    await step(6)
    await page.keyboard.press('Escape')
    await step(6)
    const then = (await now()).park, pen = then.pens.at(-1)
    console.log(`month ${(tick / MONTH_TICKS).toFixed(1)}: ${then.pens.length} pens, the last ${pen?.tunnel ? 'with a tunnel' : 'without one'}; plates ${plates}; ${await sign()}`)
    if (pen?.tunnel) { done = true; await shot(page, 'fresh-stands'); await page.keyboard.press('KeyV'); await step(6); console.log(await sign()); await shot(page, 'fresh-on'); await page.keyboard.press('KeyV'); await step(6); console.log(await sign()) }
  }
  if (!done) console.log('no pen with a tunnel came of it')
  await page.close()
}
if (['isle', 'isle-on', 'isle-whole'].some(wants)) {
  const page = await opened(`areas=1&headless=1&${isle}&keepers=tunnel&tunnels=1`)
  await page.waitForFunction(() => (window as Win).__areas !== undefined)
  const at = await page.evaluate(() => { const a = [...(window as Win).__areas!.isle().areas].sort((p, q) => q.site.pens.length - p.site.pens.length)[0]!, y = a.site.buildings.find((b) => b.kind === 'yard') ?? a.site.buildings[0]!; return { id: a.id, yard: { corner: y.corner, turn: y.turn, kind: y.kind } } })
  const s = areaSpec(at.id), c = mid(doorOf(at.yard as never))
  const from = (half: number): Promise<void> => page.evaluate(({ id, v }) => { const g = (window as Win).__areas!; g.enter(id as never); g.look(v); for (let i = 0; i < 12; i++) g.step(0.05) }, { id: at.id, v: { x: s.x + c.x, z: s.z + c.z, half } as never })
  const step = (): Promise<void> => page.evaluate(() => { for (let i = 0; i < 12; i++) (window as Win).__areas!.step(0.05) })
  await from(90)
  // The land's banks are worked out beside the page.
  await page.waitForTimeout(15_000)
  await step()
  if (wants('isle')) await shot(page, 'isle', true)
  await page.keyboard.press('KeyV')
  await step()
  if (wants('isle-on')) await shot(page, 'isle-on', true)
  if (wants('isle-whole')) { await from(700); await shot(page, 'isle-whole', true) }
  await page.close()
}
await browser.close()
server.close()
process.exit(0)
