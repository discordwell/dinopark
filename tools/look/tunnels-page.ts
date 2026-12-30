// "Show tunnels" on the built page (src/game/builder/underground.ts): one place of a scripted zoo whose builder digs tunnels, as it is and with them shown.
//   node tools/look/tunnels-page.ts OUT [names, by commas] [--zoo='seed=45&played=careful&days=11'] [--at=X,Z] [--near=3] [--isle='seed=1&days=16'] [--cost] [--card]
// DIST=folder: a built page; without it dist/. tools/look/tunnel-places.ts finds zoos where one lies in the open.
//   day; walk (a pen whose guests' walk goes over the tunnel, which stands from then on); on; hand (a pen in the hand, its keepers as is usual there, and hand-t: the other way); evening; evening-on; whole, whole-on; isle, isle-on, isle-whole (a zone of the island, and all of it)
//   --cost   what a frame of each view costs: calls, triangles, and milliseconds until the graphics card has done with it, the least and the median of 60. --card: on this machine's own card, else in software
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { areaSpec } from '../../src/core/data/areas.ts'
import { KIND, doorOf, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { MONTH_TICKS, months } from '../../src/core/running/clock.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { roomNear } from './tunnel-places.ts'

type Win = Window & { __run?: RunHooks; __areas?: AreasHooks; __drawn?: { calls: number; tris: number; gl: WebGL2RenderingContext | null } }
const args = process.argv.slice(2), [out = 'shots/tunnels', only = ''] = args.filter((a) => !a.startsWith('--'))
const flag = (name: string, usual: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? usual
const zoo = flag('zoo', 'seed=45&played=careful&days=11'), isle = flag('isle', 'seed=1&days=16'), cost = args.includes('--cost'), card = args.includes('--card'), near = Number(flag('near', '4'))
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

const shot = async (page: Page, name: string, onIsle = false): Promise<void> => {
  await page.screenshot({ path: join(out, `${name}.png`), timeout: 600_000 })
  console.log(`${name}${cost ? `: ${await costOf(page, onIsle)}` : ''}`)
}

if (['day', 'walk', 'on', 'hand', 'evening', 'evening-on', 'whole', 'whole-on'].some(wants)) {
  const page = await opened(`day=run&headless=1&escape=none&${zoo}&keepers=tunnel`)
  await page.waitForFunction(() => (window as Win).__run !== undefined)
  const step = (n = 8): Promise<void> => page.evaluate((k) => { for (let i = 0; i < k; i++) (window as Win).__run!.step(0.1) }, n)
  const parkNow = async (): Promise<FbPark> => JSON.parse(await page.evaluate((f) => { const p = new Function(`return ${f}`)() as (k: string, v: unknown) => unknown; return JSON.stringify((window as Win).__run!.run().park, p) }, plain.toString()), revived) as FbPark
  const setPark = (p: FbPark): Promise<void> => page.evaluate(({ text, f }) => { const revive = new Function(`return ${f}`)() as (k: string, v: never) => unknown, r = (window as Win).__run!.run() as { park: FbPark }; r.park = JSON.parse(text, revive as never) as FbPark }, { text: JSON.stringify(p, plain), f: revived.toString() })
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
  // A pen whose guests' walk goes over the tunnel, and from here on it stands there.
  const walks = roomNear(was, spotX, spotZ, 150).filter((r) => r.over.length).sort((a, b) => a.over.length - b.over.length || off(a.centre) - off(b.centre))[0], now = wants('walk') && walks ? walks.park : was
  if (wants('walk')) {
    if (!walks) console.log('no walk goes over it here')
    else { console.log(`a ${walks.name} at ${xOf(walks.centre)},${yOf(walks.centre)}, its walk over ${walks.over.length} squares of tunnel`); await setPark(now); await step(12); await shot(page, 'walk') }
  }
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
    await page.evaluate((id) => { const h = (window as Win).__run!; h.enter({ kind: 'evening', pen: id, ride: null, ahead: 1 } as never) }, was.pens.find((p) => p.tunnel)!.id)
    const to = await page.evaluate(([m, s]) => { const h = (window as Win).__run!; return (Math.floor(h.run().tick / m!) + 1) * m! + s! }, [MONTH_TICKS, months(0.93)])
    for (let i = 0; i < 40; i++) if (await page.evaluate(async (t) => { const h = (window as Win).__run!; h.skip(t - h.run().tick); if (h.run().escape) await h.answer(); return t - h.run().tick }, to) <= 0) break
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
if (['isle', 'isle-on', 'isle-whole'].some(wants)) {
  const page = await opened(`areas=1&headless=1&${isle}&keepers=tunnel`)
  await page.waitForFunction(() => (window as Win).__areas !== undefined)
  const at = await page.evaluate(() => { const a = [...(window as Win).__areas!.isle().areas].sort((p, q) => q.site.pens.length - p.site.pens.length)[0]!, y = a.site.buildings.find((b) => b.kind === 'yard') ?? a.site.buildings[0]!; return { id: a.id, yard: { corner: y.corner, turn: y.turn, kind: y.kind } } })
  const s = areaSpec(at.id), c = mid(doorOf(at.yard as never))
  const from = (half: number): Promise<void> => page.evaluate(({ id, v }) => { const g = (window as Win).__areas!; g.enter(id as never); g.look(v); for (let i = 0; i < 12; i++) g.step(0.05) }, { id: at.id, v: { x: s.x + c.x, z: s.z + c.z, half } as never })
  const step = (): Promise<void> => page.evaluate(() => { for (let i = 0; i < 12; i++) (window as Win).__areas!.step(0.05) })
  await from(90)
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
