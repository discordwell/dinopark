/**
 * New land and what he holds, on the page with the mouse, as a player has it (2026-12-29: some 20 clicks to find land just bought; a hotel gone from the hand as he zoomed out; a riding trail that could not be pulled):
 *   OUT=shots node tools/areas/newLand.ts buy hand pull --seed=5 --days=11      builds the page first; with DRIVE_NO_BUILD=1 it takes the dist/ that is there
 *   buy   a plot pointed at, drawn over and bought: where the view is then, what lies over it and what it says
 *   hand  every thing of his trays in the hand, zoomed out to the whole island, over a zone and over land that is not his, and down again into another zone: it is in his hand all the while
 *   pull  the riding trail pulled with the button down from the red arch to a place and on to the blue one, and a press beside it, which moves the map
 * A line for each: `ok` or `FAILS` with what the page said.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tryAct } from '../../src/core/areas/acts.ts'
import { landSays, forSaleNow } from '../../src/core/areas/landActs.ts'
import { rideGates, rideOn } from '../../src/core/areas/ride.ts'
import { areaUnder, zonesOn, type Isle } from '../../src/core/areas/state.ts'
import { SQUARE_M, areaSpec, kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { colOf, rowOf } from '../../src/core/data/squares.ts'
import { H, W, xOf, yOf } from '../../src/core/frontback/park.ts'
import { besides } from '../../src/core/squares/zones.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { driveBuild } from '../drive.ts'
import { openList } from '../onBar.ts'

type Hooked = Window & { __areas?: AreasHooks }
const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const things = args.filter((a) => !a.startsWith('--')), wants = (t: string): boolean => things.length === 0 || things.includes(t), out = process.env.OUT ?? 'shots', M = 24
mkdirSync(out, { recursive: true })
let failed = 0
const says = (ok: boolean, what: string): void => { if (!ok) failed++; console.log(`${ok ? 'ok   ' : 'FAILS'} ${what}`) }

await driveBuild(3000, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  page.on('pageerror', (e) => says(false, `the page threw: ${e.message}`))
  const step = (s: number): Promise<void> => page.evaluate((n) => { const g = (window as Hooked).__areas!; for (let left = n; left > 0.001;) { const d = Math.min(left, 0.05); g.step(d); left -= d } }, s)
  const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.trim().replace(/\s*\n\s*/g, ' / ')).join(' || ').slice(0, 400), q)
  const shot = async (n: string): Promise<void> => { await page.screenshot({ path: join(out, `${n}.jpg`), type: 'jpeg', quality: 80 }); console.log(`      picture ${n}.jpg`) }
  const isle = async (): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify((window as Hooked).__areas!.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_, v) => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells as number[]) : v)) as Isle
  const view = (): Promise<{ x: number; z: number; half: number }> => page.evaluate(() => { const { x, z, half } = (window as Hooked).__areas!.view(); return { x, z, half } })
  const pageOf = (x: number, z: number): Promise<{ x: number; y: number }> => page.evaluate(([a, b]) => (window as Hooked).__areas!.pageOf(a!, b!), [x, z])
  const over = async (p: { x: number; y: number }): Promise<void> => { await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.3) }
  const click = async (p: { x: number; y: number }): Promise<void> => { await over(p); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.2) }
  const press = async (sel: string): Promise<boolean> => { const at = await page.evaluate((s) => { const b = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0)?.getBoundingClientRect(); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null }, sel); if (at) await click(at); return at !== null }
  const plot = (q: number): Promise<{ x: number; y: number }> => pageOf((colOf(q) + 0.5) * SQUARE_M, (rowOf(q) + 0.5) * SQUARE_M)
  const spot = (id: HeartId, c: number): Promise<{ x: number; y: number }> => pageOf(areaSpec(id).x + (xOf(c) + 0.5) * M, areaSpec(id).z + (yOf(c) + 0.5) * M)
  const inHand = (): Promise<string> => words('.ar .tip')
  const open = async (): Promise<void> => {
    await page.goto(url(`index.html?areas=1&headless=1&seed=${flag('seed', '5')}&days=${flag('days', '11')}`))
    await page.waitForFunction(() => (window as Hooked).__areas !== undefined, undefined, { timeout: 300_000 })
    await step(3)
    await page.keyboard.press('Space')
    await page.evaluate(() => { (window as Hooked).__areas!.isle() })
  }

  if (wants('buy')) {
    await open()
    // A plot beside his land, once he can pay a hotel on it.
    const plotFor = (i: Isle): number | undefined => { const his = new Set(zonesOn(i).flatMap((z) => z.squares)); return forSaleNow(i).filter((x) => besides(x).some((n) => his.has(n))).find((x) => { const s = landSays(i, [x]); return s.no === null && s.uses.some((u) => u.use === 'resort' && u.priceM <= i.cashM) }) }
    let was = await isle()
    for (let n = 0; n < 20 && plotFor(was) === undefined; n++) { await page.evaluate(() => { const g = (window as Hooked).__areas!; g.skip(300); if (g.run().escape) g.answer() }); was = await isle() }
    const q = plotFor(was)
    if (q === undefined) return says(false, `no plot he can pay ($${was.cashM.toFixed(1)}M)`)
    await step(1)
    await press('.b-sign[data-sign="land"]')
    console.log(`      on the bar: ${await words('.b-tile')}`)
    await press('[data-b="tile:squares"]')
    await step(1.4)
    await over(await plot(q))
    console.log(`      pointed at: ${await words('.land-card')}`)
    await shot('buy-1-pointed')
    await click(await plot(q))
    await press('.land-card [data-v="resort"]')
    console.log(`      picked: ${await words('.land-card .use.on, .land-card .buy')}`)
    await shot('buy-2-picked')
    await press('.land-card .buy')
    await step(1.3)
    const now = await isle(), zone = now.areas.at(-1)!, v = await view()
    says(now.areas.length === was.areas.length + 1, `bought: ${zone.id}`)
    says(areaUnder(now, v)?.id === zone.id, `the middle of the view is on it (${areaUnder(now, v)?.id ?? 'nobody’s land'}), half the height ${Math.round(v.half)} m`)
    const sign = await words('.chip.here')
    says(/Resort/.test(sign) && /hotel/.test(sign), `over it: "${sign}"`)
    await shot('buy-3-bought')
    await step(4)
    says((await words('.chip.here')) === sign, 'and four seconds later')
    await step(6)
    says((await words('.chip.here')) === '', 'gone after ten')
    await shot('buy-4-later')
  }

  if (wants('hand')) {
    await open()
    const now = await isle(), first = now.areas[0]!.id, other = now.areas.find((a) => a.id !== first && kindOf(a.id) !== 'landing')!.id
    const free = forSaleNow(now), his = new Set(zonesOn(now).flatMap((z) => z.squares)), wild = free.find((x) => besides(x).filter((n) => his.has(n)).length === 0 && x > 20) ?? free[0]!
    const TILES: readonly (readonly [list: 'build' | 'garden' | 'rides' | 'animals' | 'range', sel: string, name: RegExp])[] = [
      ['build', `.ar .tools [data-v='{"kind":"resort"}']`, /Hotel/], ['build', `.ar .tools [data-v='{"kind":"nursery"}']`, /Nursery/], ['build', `.ar .tools [data-v='{"kind":"building","what":"yard"}']`, /yard/], ['build', `.ar .tools [data-v='{"kind":"tower"}']`, /tower/i],
      ['animals', `.ar .tools [data-v*='"kind":"pen"']`, /./], ['range', `.ar .tools [data-v*='"kind":"range"']`, /field/i], ['garden', '.ar .tools [data-id="bench"]', /Bench/], ['garden', '.ar .tools [data-id="hedge"]', /Hedge/], ['rides', '.ar .tools [data-id="line"], .ar .tools .dp-tile', /Gondola/],
    ]
    const zone = zonesOn(now).find((z) => z.id === other)!, middle = zone.squares[0]!
    for (const [i, [list, sel, name]] of TILES.entries()) {
      await page.evaluate((id) => { (window as Hooked).__areas!.enter(id as HeartId) }, first)
      await step(1.2)
      await openList(page, list, () => step(0.3))
      const there = await page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); b?.click(); return b?.innerText.replace(/\s+/g, ' ') ?? null }, sel)
      if (there === null) { console.log(`      ${list}: no such tile (${sel})`); continue }
      await over({ x: 640, y: 380 })
      const near = await inHand()
      for (let n = 0; n < 9; n++) { await page.mouse.wheel(0, 300); await step(0.1) }
      await step(1.5)
      await over(await plot(middle))
      const far = await inHand(), lit = await words('.chip.here'), room = await words('.ar .just')
      says(name.test(far), `${there}: from over the island "${far}", signs "${lit}", beside the list "${room}" (near it said "${near.slice(0, 90)}")`)
      await over(await plot(wild))
      const wilds = await inHand()
      says(/Not your land/.test(wilds), `  over land that is not his: "${wilds}"`)
      if (i < 1 || i === 6) await shot(`hand-${i}-far`)
      await click(await plot(middle))
      await step(1.3)
      await over({ x: 640, y: 420 })
      const down = await inHand(), held = await page.evaluate(() => document.querySelector('.ar .tools .on:not([data-a="tab"])')?.textContent?.trim() ?? '')
      says(held !== '', `  down in ${other}: "${held.slice(0, 60)}" is in the hand, "${down.slice(0, 90)}"`)
      if (i === 0) {
        // Over the nearest land that is not his, from near.
        const v = await view(), near_ = free.map((x) => ({ x, d: Math.hypot((colOf(x) + 0.5) * SQUARE_M - v.x, (rowOf(x) + 0.5) * SQUARE_M - v.z) })).sort((a, b) => a.d - b.d)[0]!.x
        await page.evaluate((to) => { (window as Hooked).__areas!.look(to) }, { x: (colOf(near_) + 0.5) * SQUARE_M, z: (rowOf(near_) + 0.5) * SQUARE_M, half: 260 })
        await step(0.3)
        await over({ x: 640, y: 400 })
        says(/Not your land/.test(await inHand()), `  over the plot beside it, from near: "${await inHand()}"`)
        await shot('hand-0-near')
      }
      await page.keyboard.press('Escape')
      await step(0.3)
      await page.keyboard.press('Escape')
      await step(0.3)
    }
  }

  if (wants('pull')) {
    await open()
    const now = await isle(), a = now.areas.find((x) => kindOf(x.id) === 'stables')
    if (!a) return says(false, 'he has no stables')
    const { id } = a, gates = rideGates(a)!, all = Array.from({ length: W * H }, (_, c) => c)
    if (a.ride) await page.evaluate((x) => (window as Hooked).__areas!.act({ do: 'ride', area: x as HeartId, line: null }), id)
    const bare = (await isle()).areas.find((x) => x.id === id)!
    const via = all.map((_, k) => all[(k * 137 + 61) % all.length]!).find((c) => {
      const one = rideOn(bare, [gates.out], c), line = one && [gates.out, ...one], two = line && rideOn(bare, line, gates.home)
      return two !== null && two !== undefined && line!.length > 7 && line!.length + two.length < 40 && tryAct(now, { do: 'ride', area: id, line: [...line!, ...two] }).ok
    })
    if (via === undefined) return says(false, `${id}: the rules know no trail here`)
    await page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [id, { x: areaSpec(id).x + xOf(gates.out) * M, z: areaSpec(id).z + (yOf(gates.out) + 2) * M, half: 170 }] as const)
    await step(0.4)
    await openList(page, 'rides', () => step(0.3))
    await page.evaluate(() => document.querySelector<HTMLElement>(`.ar .tools [data-v='{"kind":"loop"}']`)?.click())
    await step(1)
    await over({ x: 400, y: 300 })
    const before = await view()
    await page.mouse.down()
    await page.mouse.move(440, 330, { steps: 4 })
    await step(0.1)
    await page.mouse.up()
    await step(0.2)
    const slid = await view()
    says(Math.hypot(slid.x - before.x, slid.z - before.z) > 10, 'a press beside it moves the map')
    const out_ = [gates.out, ...rideOn(bare, [gates.out], via)!], home = rideOn(bare, out_, gates.home)!
    const still = await view(), pull = async (cells: readonly number[]): Promise<void> => { for (const c of cells) { const p = await spot(id, c); await page.mouse.move(p.x, p.y, { steps: 2 }); await step(0.04) } }
    await over(await spot(id, gates.out))
    await page.mouse.down()
    await pull(out_.slice(1))
    const half = await inHand()
    await shot('pull-1-half')
    await page.mouse.up()
    await step(0.2)
    const after = await view()
    says(Math.hypot(after.x - still.x, after.z - still.z) < 1, `pulled from the red arch to ${xOf(via)},${yOf(via)}: the map stands, and it says "${half}"`)
    await over(await spot(id, via))
    await page.mouse.down()
    await pull(home.slice(0, 3))
    await pull([...home.slice(0, 2)].reverse())
    await pull(home)
    await shot('pull-2-home')
    await page.mouse.up()
    await step(0.3)
    const laid = (await isle()).areas.find((x) => x.id === id)!.ride
    says(laid !== null && laid !== undefined && laid[0] === gates.out && laid.at(-1) === gates.home, `pulled on to the blue arch and let go: a trail of ${laid?.length ?? 0} squares; ${await words('.b-news p')}`)
    await shot('pull-3-laid')
  }
})
console.log(failed ? `${failed} FAILED` : 'all ok')
if (failed) process.exitCode = 1
