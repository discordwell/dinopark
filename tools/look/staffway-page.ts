// The keepers' tunnels on the built page (src/game/builder/staffway.ts), the same views in each look: node tools/look/staffway-page.ts OUT LOOKS [names, by commas] [--zoo='seed=3&played=careful&days=14'] [--isle='seed=1&days=16'] [--cost] [--card]
//   LOOKS, by commas: road (a zoo whose builder lays staff roads alone), inside (one who digs tunnels where that is the usual choice). DIST=folder: a built page; without it dist/.
//   zoo, zone, back (behind the pen farthest from its yard), door, mouth, hand (a pen in the hand), window (a pen's window open), evening, two (three pens in a row, a walk all the way round two: staffway-park.ts), isle (a zone of the island)
//   --at=X,Z   and one place of the zoo, in metres of its site
//   --cost   what a frame of each view costs: calls, triangles, and milliseconds until the graphics card has done with it, the least and the median of 60. --card: on this machine's own card, else in software
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { areaSpec } from '../../src/core/data/areas.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { KIND, TURNS, W, doorOf, isLane, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../src/core/frontback/park.ts'
import { keeperSteps } from '../../src/core/frontback/rules.ts'
import { MONTH_TICKS, months } from '../../src/core/running/clock.ts'
import { ownDayView } from '../../src/core/view/ownDayView.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { inBlock } from '../../src/core/squares/zones.ts'
import { ontoZone, rowOfPens, testPlace } from './staffway-park.ts'

type Win = Window & { __run?: RunHooks; __areas?: AreasHooks; __drawn?: { calls: number; tris: number; gl: WebGL2RenderingContext | null } }
const args = process.argv.slice(2), [out = 'shots/staffway-page', looks = 'road,inside', only = ''] = args.filter((a) => !a.startsWith('--'))
const flag = (name: string, usual: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? usual
const zoo = flag('zoo', 'seed=3&played=careful&days=14'), isle = flag('isle', 'seed=1&days=16'), cost = args.includes('--cost'), card = args.includes('--card')
const names = only.split(',').filter(Boolean), wants = (n: string): boolean => names.length === 0 || names.includes(n)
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

/** `level`: without the banks of the land, which are worked out beside the page and know nothing of a zone laid by hand. */
async function opened(query: string, level = false): Promise<Page> {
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
  if (level) await page.route(/\/w-[^/]*\.js/, (r) => r.abort())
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

for (const look of looks.split(',')) {
  const word = look === 'road' ? '' : '&keepers=tunnel'
  const shot = async (page: Page, name: string, onIsle = false): Promise<void> => {
    await page.screenshot({ path: join(out, `${name}-${look}.png`), timeout: 600_000 })
    console.log(`${name} ${look}${cost ? `: ${await costOf(page, onIsle)}` : ''}`)
  }
  if (['at', 'zoo', 'zone', 'back', 'door', 'mouth', 'hand', 'window', 'evening', 'two'].some(wants)) {
    const page = await opened(`day=run&headless=1&escape=none&${zoo}${word}`)
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    const parkNow = async (): Promise<FbPark> => JSON.parse(await page.evaluate((f) => { const p = new Function(`return ${f}`)() as (k: string, v: unknown) => unknown; return JSON.stringify((window as Win).__run!.run().park, p) }, plain.toString()), revived) as FbPark
    const step = (n = 8): Promise<void> => page.evaluate((k) => { for (let i = 0; i < k; i++) (window as Win).__run!.step(0.1) }, n)
    let middle = { x: 0, z: 0 }
    const measured = (p: FbPark): void => { const pens = [...p.kind.keys()].filter((c) => p.kind[c] === KIND.pen); middle = { x: (pens.reduce((s, c) => s + xOf(c), 0) / Math.max(1, pens.length)) * M, z: (pens.reduce((s, c) => s + yOf(c), 0) / Math.max(1, pens.length)) * M } }
    /** The view on a place of the site, `near` a step of the wheel. */
    const view = async (at: { x: number; z: number }, near: number): Promise<void> => {
      // The hook goes nearer and never back: out to the whole first, by the wheel.
      await page.mouse.move(640, 300)
      for (let i = 0; i < 9; i++) { await page.mouse.wheel(0, 240); await step(1) }
      await page.evaluate(([e, s, n]) => (window as Win).__run!.look(e!, s!, n!), [at.x - middle.x, at.z - middle.z, near])
      await step(14)
    }
    const bare = await page.addStyleTag({ content: '.overlay { visibility: hidden !important }' })
    let park = await parkNow()
    measured(park)
    const steps = keeperSteps(park), fed = park.pens.filter((p) => penEnds(p).back >= 0 && (look === 'road' ? isLane(park.kind[penEnds(p).back]!) && steps[penEnds(p).back]! >= 0 : p.tunnel === true)), far = (of: readonly FbPen[]): FbPen => of.reduce((a, b) => (steps[penEnds(b).back]! > steps[penEnds(a).back]! ? b : a))
    // One whose back the day sees best, if there is one: to the south or the east.
    const seen = fed.filter((p) => p.turn === 'north' || p.turn === 'west'), pen = far(seen.length ? seen : fed), back = mid(penEnds(pen).back), yard = park.buildings.find((b) => b.kind === 'yard') ?? park.buildings.find((b) => b.kind === 'lab')!
    if (wants('zoo')) { await view({ x: middle.x, z: middle.z }, 7); await shot(page, 'zoo') }
    if (wants('zone')) { await view(mid(doorOf(yard)), 5); await shot(page, 'zone') }
    const spot = flag('at', '').split(',').map(Number)
    if (wants('at') && spot.length === 2) { await view({ x: spot[0]!, z: spot[1]! }, 3); await shot(page, 'at') }
    if (wants('back')) { await view(back, 2); await shot(page, 'back') }
    // On the door itself, a little way into the pen, and up to its top.
    if (wants('door')) { const [dx, dz] = ({ north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] } as const)[pen.turn]; await view({ x: back.x + dx * 14 - 3, z: back.z + dz * 14 - 3 }, 1); await shot(page, 'door') }
    if (wants('mouth')) { await view(mid(doorOf(yard)), 1); await shot(page, 'mouth') }
    if (wants('window')) {
      await view(back, 4)
      const at = await page.evaluate((c) => (window as Win).__run!.screenAt(c), pen.corner + (sideOf(pen) >> 1) * (W + 1))
      if (at) { await bare.evaluate((e) => ((e as unknown as HTMLStyleElement).disabled = true)); await page.mouse.click(at.x, at.y); await step(4); await shot(page, 'window'); await page.keyboard.press('Escape'); await bare.evaluate((e) => ((e as unknown as HTMLStyleElement).disabled = false)) }
    }
    if (wants('hand')) {
      // Rich, and a pen in the hand where it can stand and its keepers go some way for it.
      await page.evaluate(() => { const r = (window as Win).__run!.run() as { park: FbPark }; r.park = { ...r.park, cashM: 500 } })
      park = { ...park, cashM: 500 }
      const species = 'gallimimus' as const, side = FB_SPECIES[species].side
      const can = [...park.kind.keys()].flatMap((corner) => TURNS.flatMap((turn) => { const a: Action = { type: 'pen', species, corner, turn, fence: 'wire' }, got = act(park, a); if (!got.ok) return []; const p = got.park.pens.at(-1)!, n = keeperSteps(got.park)[penEnds(p).back]!; return n > 3 && n < 13 ? [{ corner, turn, n }] : [] })).sort((a, b) => b.n - a.n)
      const best = can.find((c) => c.turn === 'north') ?? can[0]
      if (!best) console.log('no room for a pen in the hand')
      else {
        const centre = best.corner + (side >> 1) * (W + 1)
        await view(mid(centre), 5)
        await page.locator('[data-b="sign:animals"]').first().evaluate((b) => (b as HTMLElement).click())
        await step(3)
        await page.locator(`[data-action="hold"][data-id*="${species}"]`).first().evaluate((b) => (b as HTMLElement).click(), undefined, { timeout: 20_000 }).catch(() => console.log('no tile for it'))
        await step(3)
        const at = await page.evaluate((c) => (window as Win).__run!.screenAt(c), centre)
        if (at) { await page.mouse.move(at.x - 30, at.y); await page.mouse.move(at.x, at.y); await step(6) }
        await shot(page, 'hand')
        await page.keyboard.press('Escape')
        await step(3)
      }
    }
    if (wants('evening')) {
      await page.evaluate((id) => { const h = (window as Win).__run!; h.enter({ kind: 'evening', pen: id, ride: null, ahead: 1 } as never) }, pen.id)
      const to = await page.evaluate(([m, s]) => { const h = (window as Win).__run!; return (Math.floor(h.run().tick / m!) + 1) * m! + s! }, [MONTH_TICKS, months(0.93)])
      for (let i = 0; i < 40; i++) if (await page.evaluate(async (t) => { const h = (window as Win).__run!; h.skip(t - h.run().tick); if (h.run().escape) await h.answer(); return t - h.run().tick }, to) <= 0) break
      await view(mid(doorOf(yard)), 4)
      await shot(page, 'evening')
    }
    if (wants('two')) {
      const two = rowOfPens(), its = await opened(`day=run&headless=1&escape=none&seed=7&played=careful&days=4${word}`)
      await its.waitForFunction(() => (window as Win).__run !== undefined)
      await its.addStyleTag({ content: '.overlay { visibility: hidden !important }' })
      await its.evaluate(({ text, f }) => {
        const revive = new Function(`return ${f}`)() as (k: string, v: never) => unknown, r = (window as Win).__run!.run() as { park: FbPark; parties: unknown[]; keepers: unknown[] }
        const p = JSON.parse(text, revive as never) as FbPark
        r.parties = []; r.keepers = []
        r.park = { ...r.park, ...p, day: r.park.day }
      }, { text: JSON.stringify(two.park, plain), f: revived.toString() })
      measured(two.park)
      await its.evaluate(([e, s]) => { const h = (window as Win).__run!; h.look(e!, s!, 5); for (let i = 0; i < 6; i++) h.step(0.1); h.skip(420); for (let i = 0; i < 20; i++) h.step(0.1); h.look(e!, s!, 5); for (let i = 0; i < 14; i++) h.step(0.1) }, [(two.at.x + 0.5) * M - middle.x, (two.at.y + 0.5) * M - middle.z])
      await shot(its, 'two')
      await its.close()
    }
    await page.close()
  }
  if (['test', 'test-near', 'test-mouth', 'test-line', 'test-evening', 'test-door'].some((n) => names.includes(n)) && look !== 'road') {
    // The test place, laid over a zone of the island that has two squares side by side.
    const page = await opened(`areas=1&headless=1&${isle}${word}`, true)
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    const shut = await page.addStyleTag({ content: '.overlay { visibility: hidden !important }' })
    const zones = JSON.parse(await page.evaluate((f) => { const p = new Function(`return ${f}`)() as (k: string, v: unknown) => unknown; return JSON.stringify((window as Win).__areas!.isle().areas.map((a) => ({ id: a.id, squares: a.squares, site: a.site })), p) }, plain.toString()), revived) as { id: Parameters<typeof areaSpec>[0]; squares?: number[]; site: FbPark }[]
    const fits = zones.flatMap((z) => (z.squares ? inBlock(z.id, z.squares) : []).flatMap((k, _, all) => (k % 3 < 2 && all.includes(k + 1) ? [{ ...z, left: (k % 3) * 10, top: Math.floor(k / 3) * 10 }] : [])))[0]
    if (!fits) { console.log('no zone with two squares side by side on this island'); await page.close(); continue }
    const t = testPlace(), { hotel, ...laid } = ontoZone(fits.site, t, fits.left, fits.top), s = areaSpec(fits.id), its = fits.id
    // It and the landing alone: what stands beside it throws its shadows over it here.
    let eve = 0
    if (names.includes('test-evening')) {
      // An evening he calls, once the great night is behind him (tools/look/months.ts).
      const his = await page.evaluate(() => { const h = (window as Win).__areas!, r = h.run() as unknown as { isle: { day: number; cashM: number; big?: unknown } }; r.isle = { ...r.isle, cashM: 900, big: { on: r.isle.day, came: r.isle.day } }; h.enter('landing'); h.step(0.2); return { isle: h.isle(), tick: h.run().tick } })
      const asks = ownDayView(his.isle, his.tick, null)
      const called = asks && (await page.evaluate((asked) => (window as Win).__areas!.act({ do: 'ownDay', asked }), { ...asks.asked, ahead: 2 }))
      if (!called) console.log('no evening could be called:', asks?.refused ?? 'nothing to ask')
      eve = (Math.floor(his.tick / MONTH_TICKS) + 2) * MONTH_TICKS + months(0.93)
    }
    const lay = (): Promise<void> => page.evaluate(({ id, its: as, text, f, hotel: h }) => {
      const revive = new Function(`return ${f}`)() as (k: string, v: never) => unknown, r = (window as Win).__areas!.run() as unknown as { isle: { areas: { id: string; site: object; heart?: object }[] } }
      const site = JSON.parse(text, revive as never) as object
      r.isle = { ...r.isle, areas: r.isle.areas.filter((a) => a.id === id || a.id === 'landing').map((a) => (a.id !== id ? a : { ...a, id: as, site: { ...a.site, ...site }, resorts: [h], ranges: [], ride: null, ...(a.heart ? { heart: { ...a.heart, pieces: [], ride: undefined } } : {}) })) }
    }, { id: fits.id, its, text: JSON.stringify(laid, plain), f: revived.toString(), hotel })
    await lay()
    const on = (x: number): { x: number; z: number } => ({ x: s.x + (fits.left + x + 0.5) * M, z: s.z + (fits.top + t.at.y + 0.5) * M })
    const from = async (at: { x: number; z: number }, half: number, seconds = 2, enters = true): Promise<void> => page.evaluate(({ id, v, n, enters: goes }) => { const g = (window as Win).__areas!; if (goes) g.enter(id as never); g.look(v); for (let i = 0; i < n; i++) g.step(0.1); g.look(v); g.step(0.05) }, { id: its, v: { ...at, half }, n: seconds * 10, enters })
    // The one keeper a zoo of one pen has, sent on his round by hand: the rules of this branch know no way under a house. `at`: how many squares from the yard's door.
    const sends = (at: number): Promise<void> => page.evaluate(({ id, row, from: door, to, pen, i }) => {
      const run = (window as Win).__areas!.run() as unknown as { walks: Map<string, { run: { keepers: object[] } }> }, there = Array.from({ length: to - door + 1 }, (_, k) => ({ cell: row + door + k, feeds: -1 }))
      run.walks.get(id)!.run.keepers = [{ id: 1, yard: 0, route: [...there, { cell: row + to, feeds: pen }, ...[...there].reverse()], i, step: 10, feedUntil: 0 }]
    }, { id: its, row: (fits.top + t.at.y) * W + fits.left, from: 3, to: 12, pen: t.pen, i: at })
    if (names.includes('test')) { await from(on(t.at.x), 90, 12); await sends(7); await from(on(t.at.x), 90, 0.1); await shot(page, 'test', true) }
    if (names.includes('test-near')) { await from(on(9.2), 52, 8); await sends(7); await from(on(9.2), 52, 0.1); await shot(page, 'test-near', true) }
    if (names.includes('test-mouth')) { await from(on(4.4), 34, 4); await sends(0); await from(on(4.4), 34, 0.1); await shot(page, 'test-mouth', true) }
    if (names.includes('test-door')) { await from(on(12.6), 27, 4); await shot(page, 'test-door', true) }
    if (names.includes('test-line')) {
      await from(on(t.at.x), 90, 1)
      // The yard's window: a pen's has its animal in it, drawn on the same canvas.
      const pen = await page.evaluate(([x, z]) => (window as Win).__areas!.pageOf(x!, z!), [on(1.5).x, on(1.5).z - 12])
      const tick = (): Promise<void> => page.evaluate(() => { for (let i = 0; i < 3; i++) (window as Win).__areas!.step(0.05) })
      await shut.evaluate((e) => ((e as unknown as HTMLStyleElement).disabled = true))
      await page.mouse.move(pen.x - 20, pen.y); await tick(); await page.mouse.move(pen.x, pen.y); await tick(); await page.mouse.down(); await page.mouse.up(); await tick()
      await shut.evaluate((e) => ((e as unknown as HTMLStyleElement).disabled = false))
      // An act of the rules, which know of no house over a staff path yet, has made it theirs again.
      await lay()
      // To go there anew would shut the window.
      await from(on(t.at.x), 90, 1, false)
      await shot(page, 'test-line', true)
      await page.keyboard.press('Escape')
    }
    if (names.includes('test-evening')) {
      await page.evaluate((to) => { const h = (window as Win).__areas!; for (let i = 0; i < 60 && h.run().tick < to; i++) { h.skip(to - h.run().tick); if (h.run().escape) h.answer() } }, eve)
      await lay()
      await from(on(9.2), 60, 1)
      await shot(page, 'test-evening', true)
    }
    await page.close()
  }
  if (names.includes('isle') || names.includes('foot')) {
    const page = await opened(`areas=1&headless=1&${isle}${word}`)
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    await page.addStyleTag({ content: '.overlay { visibility: hidden !important }' })
    const at = await page.evaluate(() => { const g = (window as Win).__areas!, a = [...g.isle().areas].sort((p, q) => q.site.pens.length - p.site.pens.length)[0]!, y = a.site.buildings.find((b) => b.kind === 'yard' || b.kind === 'lab')!; return { id: a.id, corner: y.corner } })
    const s = areaSpec(at.id), c = mid(at.corner)
    for (const [name, half] of names.includes('isle') ? [['isle', 150], ['isle-near', 60]] as const : []) {
      await page.evaluate(({ id, v }) => { const g = (window as Win).__areas!; g.enter(id as never); g.look(v); for (let i = 0; i < 12; i++) g.step(0.05) }, { id: at.id, v: { x: s.x + c.x, z: s.z + c.z, half } })
      await shot(page, name, true)
    }
    if (names.includes('foot')) {
      // On his feet before a mouth, over the way, and inside a fence before a door.
      const site = JSON.parse(await page.evaluate(({ id, f }) => { const p = new Function(`return ${f}`)() as (k: string, v: unknown) => unknown; return JSON.stringify((window as Win).__areas!.isle().areas.find((a) => a.id === id)!.site, p) }, { id: at.id, f: plain.toString() }), revived) as FbPark
      const yard = site.buildings.find((b) => b.kind === 'yard' || b.kind === 'lab')!, east = yard.turn === 'west' || yard.turn === 'south', m = mid(doorOf(yard)), pen = site.pens.find((p) => penEnds(p).back >= 0 && isLane(site.kind[penEnds(p).back]!))!
      const b = mid(penEnds(pen).back), inTo = ({ north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] } as const)[pen.turn], doorEast = pen.turn === 'east' || pen.turn === 'north', d = { x: b.x + inTo[0] * 16.6, z: b.z + inTo[1] * 16.6 }
      const places = [['foot-mouth', m, east, 13, 3], ['foot-door', d, doorEast, 9, 2]] as const
      await page.evaluate(() => { const h = (window as Win).__areas!, r = h.run() as unknown as { isle: { day: number; big?: unknown } }; r.isle = { ...r.isle, big: { on: r.isle.day, came: r.isle.day } } })
      for (const [name, to, toEast, off, by] of places) {
        await page.evaluate(({ id, x, z, yaw }) => { const h = (window as Win).__areas!; h.enter(id as never); h.step(0.2); h.seat.stand(x, z, yaw); for (let k = 0; k < 60; k++) h.step(0.1) }, { id: at.id, x: to.x + (toEast ? off : by), z: to.z + (toEast ? by : off), yaw: toEast ? -Math.PI / 2 : Math.PI })
        await shot(page, name, true)
        // Up again, for the next place.
        await page.evaluate(() => { const h = (window as Win).__areas!; h.seat.press('Escape', true); h.seat.press('Escape', false); for (let k = 0; k < 40; k++) h.step(0.1) })
      }
    }
    await page.close()
  }
}
await browser.close()
server.close()
process.exit(0)
