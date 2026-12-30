/**
 * The trial of the walk all the way round, on the built page: node tools/look/all-round-page.ts OUT [names, by commas] [--cost] [--card]      DIST=folder: a built page (tools/look/build-game.ts)
 *   hand     a pen in the hand and the two plates over the tray: all the way round, and at the back
 *   sides    the same animal twice: seen from one side, its keepers over a back area; and from four, its keepers from below
 *   window   the window of the one with the back area, with its offer
 *   lay      "Path" pulled round a pen, over the tunnel that serves it, back and on again; "Remove"; and "Tunnel" by a click on a pen with a staff path
 *   --cost   what a frame of `sides` costs with people on four sides of every pen, and with the same zoo's guests at the fronts alone; --card: on this machine's own card
 */
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import type { SpeciesId } from '../../src/contract/park.ts'
import { act, type Action, type Served } from '../../src/core/frontback/actions.ts'
import { KIND, W, cellOf, isPath, newFbPark, sideOf, xOf, yOf, type FbPark, type Turn } from '../../src/core/frontback/park.ts'
import { roundWay } from '../../src/core/frontback/ways.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

type Win = Window & { __run?: RunHooks }
const args = process.argv.slice(2), [out = 'shots/all-round', only = ''] = args.filter((a) => !a.startsWith('--')), names = only.split(',').filter(Boolean), wants = (n: string): boolean => names.length === 0 || names.includes(n)
mkdirSync(out, { recursive: true })
const M = 24, dist = resolve(process.env.DIST ?? 'dist'), types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
const server = createServer((req, res) => {
  const file = join(dist, decodeURIComponent((req.url ?? '/').split('?')[0]!))
  if (!existsSync(file) || statSync(file).isDirectory()) return void res.writeHead(404).end()
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const { port } = server.address() as { port: number }
const browser = await chromium.launch(args.includes('--card') ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

/** A meadow with the same animal twice, back to the south, where the day looks from: `round` how the second is served, the first always over a back area. More pens beside them for a full zoo. */
function twice(round: Served, more = false): { readonly park: FbPark; readonly plain: number; readonly other: number } {
  const bare = newFbPark(7), turn: Turn = 'north'
  let park: FbPark = { ...bare, round: 5, cashM: 900, sightlines: true, terrain: bare.terrain.map(() => 'open' as const) }
  const does = (a: Action): void => { const o = act(park, a); if (!o.ok) throw new Error(`${JSON.stringify(a)}: ${JSON.stringify(o.refusal)}`); park = o.park }
  const pen = (species: SpeciesId, x: number, y: number, served: Served): void => does({ type: 'pen', species, corner: cellOf(x, y), turn, fence: 'wire', ...served })
  does({ type: 'building', kind: 'yard', corner: cellOf(10, 12), turn, way: 'tunnel' })
  pen('triceratops', 4, 5, { way: 'back' })
  const plain = park.pens.at(-1)!.id
  pen('triceratops', 12, 5, round)
  const other = park.pens.at(-1)!.id
  if (more) for (const [s, x, y] of [['gallimimus', 20, 5], ['stegosaurus', 20, 10], ['dilophosaurus', 14, 13], ['velociraptor', 24, 5], ['gallimimus', 4, 12]] as const) { const o = act(park, { type: 'pen', species: s, corner: cellOf(x, y), turn, fence: 'wire', ...round }); if (o.ok) park = o.park }
  return { park, plain, other }
}
const plainOf = (_: string, v: unknown): unknown => (ArrayBuffer.isView(v) ? { cells: [...(v as Uint8Array)] } : v)
const revived = (k: string, v: { cells?: number[] } | null): unknown => (v?.cells && ['kind', 'owner', 'pathParent', 'laneParent', 'below'].includes(k) ? (k === 'kind' ? Uint8Array.from(v.cells) : Int16Array.from(v.cells)) : v)
const middleOf = (p: FbPark): { x: number; z: number } => { const pens = [...p.kind.keys()].filter((c) => p.kind[c] === KIND.pen); return { x: (pens.reduce((s, c) => s + xOf(c), 0) / pens.length) * M, z: (pens.reduce((s, c) => s + yOf(c), 0) / pens.length) * M } }

/** The running page with this park in it, looked at from `near` over a square, once guests have walked it for a while. */
async function opened(park: FbPark, at: { readonly x: number; readonly y: number }, near: number, ticks = 700): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(600_000)
  await page.addInitScript(keepPointerInPage)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await page.goto(`http://127.0.0.1:${port}/index.html?tunnels=1&day=run&headless=1&escape=none&seed=7&played=careful&days=4`)
  await page.waitForFunction(() => (window as Win).__run !== undefined)
  await page.evaluate(({ text, f }) => {
    const revive = new Function(`return ${f}`)() as (k: string, v: never) => unknown, r = (window as Win).__run!.run() as { park: FbPark; parties: unknown[]; keepers: unknown[] }, p = JSON.parse(text, revive as never) as FbPark
    r.parties = []; r.keepers = []
    r.park = { ...r.park, ...p, day: r.park.day }
  }, { text: JSON.stringify(park, plainOf), f: revived.toString() })
  const middle = middleOf(park)
  await page.evaluate(([e, s, n, t]) => { const h = (window as Win).__run!; h.look(e!, s!, n!); for (let i = 0; i < 6; i++) h.step(0.1); h.skip(t!); for (let i = 0; i < 20; i++) h.step(0.1); h.look(e!, s!, n!); for (let i = 0; i < 14; i++) h.step(0.1) }, [(at.x + 0.5) * M - middle.x, (at.y + 0.5) * M - middle.z, near, ticks])
  return page
}
const step = (page: Page, n = 4): Promise<void> => page.evaluate((k) => { for (let i = 0; i < k; i++) (window as Win).__run!.step(0.1) }, n)
const at = (page: Page, cell: number): Promise<{ x: number; y: number } | null> => page.evaluate((c) => (window as Win).__run!.screenAt(c), cell)
const middleCell = (park: FbPark, id: number): number => { const p = park.pens.find((q) => q.id === id)!; return p.corner + (sideOf(p) >> 1) * (W + 1) }

const both = twice({ way: 'tunnel', round: true })
if (wants('sides')) {
  const page = await opened(both.park, { x: 10.5, y: 8 }, 5)
  await page.addStyleTag({ content: '.overlay { visibility: hidden !important }' })
  await page.screenshot({ path: join(out, 'sides.png') })
  const stands = await page.evaluate(([a, b]) => { const { parties } = (window as Win).__run!.run(); return [a, b].map((id) => parties.filter((p) => p.pen === id && (p.doing === 'look' || p.doing === 'wait')).reduce<Record<number, number>>((n, p) => ({ ...n, [p.at]: (n[p.at] ?? 0) + 1 }), {})) }, [both.plain, both.other])
  console.log('sides: parties at each square before the one with a back area, and before the other', JSON.stringify(stands))
  await page.close()
}
if (wants('window')) {
  const page = await opened(both.park, { x: 8.5, y: 8 }, 4), to = await at(page, middleCell(both.park, both.plain))
  if (to) { await page.mouse.click(to.x, to.y); await step(page) }
  await page.screenshot({ path: join(out, 'window.png') })
  const offer = page.locator('.run-animal [data-action="round"], [data-action="round"]').first(), are = (): Promise<string> => page.evaluate(() => { const { park } = (window as Win).__run!.run(); return `from below ${park.pens.map((p) => p.tunnel === true).join()}, ${park.walks?.length ?? 0} squares of walk round them` })
  console.log('window:', JSON.stringify(await offer.innerText({ timeout: 20_000 }).catch(() => 'NO OFFER')), await are())
  // Under the pointer's last place a button that costs waits a moment.
  await page.waitForTimeout(900)
  await offer.click({ timeout: 20_000 }).catch(() => console.log('NOT CLICKED'))
  await step(page)
  console.log('  after a click on it:', await are(), JSON.stringify(await offer.innerText({ timeout: 5000 }).catch(() => 'gone')))
  await page.screenshot({ path: join(out, 'window-after.png') })
  await page.close()
}
if (wants('hand')) {
  // The yard's arch and the glass roofs in sight beside the pen that is held.
  const page = await opened(both.park, { x: 16.5, y: 9.5 }, 7)
  await page.locator('[data-b="sign:animals"]').first().evaluate((b) => (b as HTMLElement).click())
  await step(page)
  await page.locator('[data-action="hold"][data-id*="stegosaurus"]').first().evaluate((b) => (b as HTMLElement).click())
  await step(page)
  const over = await at(page, cellOf(21, 7))
  if (over) { await page.mouse.move(over.x - 30, over.y); await page.mouse.move(over.x, over.y); await step(page, 6) }
  const says = (): Promise<string[]> => page.locator('.ways button').evaluateAll((all) => all.map((b) => `${b.classList.contains('on') ? '*' : ''}${(b as HTMLElement).title}: ${(b as HTMLElement).innerText.replace(/\s+/g, ' ')}`))
  console.log('hand:', JSON.stringify(await says()))
  await page.screenshot({ path: join(out, 'hand.png') })
  await page.keyboard.press('t')
  await step(page, 6)
  console.log('  after T:', JSON.stringify(await says()))
  await page.screenshot({ path: join(out, 'hand-back.png') })
  await page.locator('.ways button[data-v="round"]').click()
  if (over) { await page.mouse.move(over.x - 20, over.y); await page.mouse.move(over.x, over.y) }
  await step(page, 6)
  console.log('  after a click on the first plate:', JSON.stringify(await says()))
  if (over) { await page.mouse.click(over.x, over.y); await step(page, 6) }
  console.log('  set down:', JSON.stringify(await page.evaluate(() => { const p = (window as Win).__run!.run().park, l = p.pens.at(-1)!; return { species: l.species, tunnel: l.tunnel ?? false, walks: p.walks?.length ?? 0 } })))
  await page.close()
}
if (wants('lay')) {
  const two = twice({ way: 'tunnel' }), page = await opened(two.park, { x: 11.5, y: 8 }, 6), pen = two.park.pens.find((p) => p.id === two.other)!
  const takes = async (id: string): Promise<void> => { await page.locator('[data-b="sign:garden"]').first().evaluate((b) => (b as HTMLElement).click()); await step(page); await page.locator(`[data-action="shelf"][data-id="${id}"]`).first().evaluate((b) => (b as HTMLElement).click()); await step(page) }
  const goes = async (cells: readonly number[], from?: { x: number; y: number }): Promise<{ x: number; y: number }> => { let last = from ?? { x: 0, y: 0 }; for (const c of cells) { const to = await at(page, c); if (!to) { console.log('  off the window', c); continue } await page.mouse.move(to.x, to.y, { steps: 3 }); await step(page, 1); last = to } return last }
  const says = (): Promise<string> => page.locator('.run-hand').first().innerText({ timeout: 3000 }).then((t) => t.replace(/\s+/g, ' ')).catch(() => ''), are = (): Promise<string> => page.evaluate(() => { const { park } = (window as Win).__run!.run(); return `walk ${park.byHand?.walk.length ?? 0}, tunnel ${park.byHand?.tunnel.length ?? 0} by hand, from below ${park.pens.map((p) => p.tunnel === true).join()}, cash ${park.cashM.toFixed(1)}` })
  const ring = roundWay(two.park, pen), front = ring.findIndex((c) => isPath(two.park.kind[c]!)), way = [...ring.slice(front), ...ring.slice(0, front)].filter((c) => !isPath(two.park.kind[c]!))
  await takes('path')
  await goes(way.slice(0, 1)); await page.mouse.down(); await goes(way.slice(1, -1))
  console.log('lay: pulled round but for one square:', JSON.stringify(await says()))
  await page.screenshot({ path: join(out, 'lay-pull.png') })
  await goes(way.slice(-1))
  console.log('  and that one:', JSON.stringify(await says()))
  await page.screenshot({ path: join(out, 'lay-closes.png') })
  await goes([...way].reverse().slice(0, 4)); console.log('  pulled back by three:', JSON.stringify(await says()))
  await goes(way.slice(-3)); await page.mouse.up(); await step(page, 4)
  console.log('  let go:', await are())
  await takes('take'); await goes(way.slice(2, 3)); console.log('  Remove over it:', JSON.stringify(await says()))
  await takes('tunnel'); await goes([middleCell(two.park, two.plain)]); console.log('  Tunnel over the pen with a staff path:', JSON.stringify(await says()))
  await page.screenshot({ path: join(out, 'lay-tunnel.png') })
  await page.mouse.down(); await page.mouse.up(); await step(page, 4)
  console.log('  clicked:', await are())
  await page.screenshot({ path: join(out, 'lay-after.png') })
  await page.close()
}
if (args.includes('--cost')) for (const [name, served] of [['fronts alone', { way: 'tunnel' }], ['four sides', { way: 'tunnel', round: true }]] as const) {
  const page = await opened(twice(served, true).park, { x: 14, y: 9 }, 6, 1500)
  const said = await page.evaluate(() => {
    const h = (window as Win).__run!, ms: number[] = [], gl = document.querySelector('canvas')!, pixel = new Uint8Array(4), c = (gl.getContext('webgl2') as WebGL2RenderingContext | null)
    for (let i = 0; i < 20; i++) h.step(1 / 60)
    for (let i = 0; i < 90; i++) { const t = performance.now(); h.step(1 / 60); c?.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, pixel); ms.push(performance.now() - t) }
    ms.sort((a, b) => a - b)
    return `${h.run().parties.length} parties, ${ms[0]!.toFixed(1)} ms at the least, ${ms[45]!.toFixed(1)} the median`
  })
  console.log(`cost, ${name}: ${said}`)
  await page.close()
}
await browser.close()
server.close()
