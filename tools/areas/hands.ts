/**
 * What the HAND on the page does, with the mouse and the keys, on an island of squares as a player has it. The scripted players lay by the rules alone and never through the page's hand: from 2026-12-27 to 28
 * no riding loop could be laid by hand, and no test and no table said so.
 *   OUT=shots node tools/areas/hands.ts [loop] [jeep] [--seed=1] [--days=14]      on a machine with a build (DRIVE_NO_BUILD=1)
 *   loop   his stables, the loop taken from its tray and drawn from his gate and home, and riders on it
 *   jeep   a safari's range fenced over the jeeps' gate, and a jeep of the yard that takes him round and home
 * A line for each: `ok` or `FAILS` with what the page said.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tryAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { atJeepGate } from '../../src/core/areas/range.ts'
import { rideGates, rideOn } from '../../src/core/areas/ride.ts'
import { groundOf } from '../../src/core/areas/site.ts'
import type { Area, Isle } from '../../src/core/areas/state.ts'
import { areaSpec, heartOf, kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { H, W, cellOf, xOf, yOf } from '../../src/core/frontback/park.ts'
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
  const step = (s: number): Promise<void> => page.evaluate((n) => { const g = (window as Hooked).__areas!; for (let left = n; left > 0.001;) { const d = Math.min(left, left > 1 ? 0.1 : 0.05); g.step(d); left -= d } }, s)
  const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.trim().replace(/\s*\n\s*/g, ' / ')).join(' || ').slice(0, 400), q)
  const shot = async (n: string): Promise<void> => { await page.screenshot({ path: join(out, `${n}.jpg`), type: 'jpeg', quality: 80 }); console.log(`      picture ${n}.jpg`) }
  const act = (a: AreaAct): Promise<boolean> => page.evaluate((x) => (window as Hooked).__areas!.act(x), a)
  const isle = async (): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify((window as Hooked).__areas!.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_, v) => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells as number[]) : v)) as Isle
  const area = async (id: HeartId): Promise<Area> => (await isle()).areas.find((a) => a.id === id)!
  /** The middle of a cell of a zone, on the page. */
  const spot = (id: HeartId, c: number): Promise<{ x: number; y: number }> => page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [areaSpec(id).x + (xOf(c) + 0.5) * M, areaSpec(id).z + (yOf(c) + 0.5) * M])
  const over = async (id: HeartId, c: number): Promise<void> => { const p = await spot(id, c); await page.mouse.move(p.x - 6, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.3) }
  const click = async (id: HeartId, c: number): Promise<void> => { await over(id, c); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) }
  /** The view on the middle of the squares that are his of its block, or on a cell of it; whoever is out is brought home first. */
  const look = async (id: HeartId, half: number, on?: readonly [number, number]): Promise<void> => {
    if (await page.evaluate(() => { const g = (window as Hooked).__areas!, out = g.run().escape !== null; if (out) g.answer(); return out })) await step(1)
    const his = (await area(id)).site.squares ?? [0, 1, 2, 3, 4, 5], mean = (of: (q: number) => number): number => his.reduce((n, q) => n + of(q), 0) / his.length
    const [x, y] = on ?? [mean((q) => q % 3) * 10 + 5, mean((q) => Math.floor(q / 3)) * 10 + 5]
    await page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [id, { x: areaSpec(id).x + x * M, z: areaSpec(id).z + y * M, half }] as const)
    await step(0.4)
  }
  /** Opens a list of the trays and says what lies in it. */
  const tray = async (list: Parameters<typeof openList>[1]): Promise<string> => { await openList(page, list, () => step(0.3)); return words('.ar .tools .tile') }
  const open = async (more = ''): Promise<Isle> => {
    await page.goto(url(`index.html?areas=1&headless=1&seed=${flag('seed', '1')}&days=${flag('days', '14')}${more}`))
    await page.waitForFunction(() => (window as Hooked).__areas !== undefined, undefined, { timeout: 300_000 })
    await step(0.8)
    await page.keyboard.press('Space')
    return isle()
  }
  let first = await open()

  if (wants('loop')) for (const { id } of first.areas.filter((a) => kindOf(a.id) === 'stables')) {
    if ((await area(id)).ride) await act({ do: 'ride', area: id, line: null })
    const now = await isle(), a = now.areas.find((x) => x.id === id)!, gates = rideGates(a)!, mid = Array.from({ length: W * H }, (_, c) => c).filter((c) => a.site.squares?.includes(Math.floor(yOf(c) / 10) * 3 + Math.floor(xOf(c) / 10)) !== false)
    // A place of his ground from which it can come home by the rules: he clicks there, and then on the arch home.
    const via = mid.map((_, k) => mid[(k * 137 + 61) % mid.length]!).find((c) => {
      const one = rideOn(a, [gates.out], c), line = one && [gates.out, ...one], two = line && rideOn(a, line, gates.home)
      return two !== null && two !== undefined && line!.length > 9 && tryAct(now, { do: 'ride', area: id, line: [...line!, ...two] }).ok
    })
    if (via === undefined) { console.log(`      ${id}: the rules know no loop here by one place`); continue }
    await look(id, 200)
    console.log(`      in the tray: ${await tray('loop')}`)
    console.log(`      ${id}: his gates ${xOf(gates.out)},${yOf(gates.out)} and ${xOf(gates.home)},${yOf(gates.home)}; by ${xOf(via)},${yOf(via)}. The hand: ${await words('.ar .tip')}`)
    await click(id, via)
    console.log(`      drawn so far: ${await words('.ar .tip')}`)
    await over(id, gates.home)
    console.log(`      at the arch home: ${await words('.ar .tip')}`)
    await shot('loop-in-hand')
    await click(id, gates.home)
    const laid = (await area(id)).ride
    says(!!laid && laid[0] === gates.out && laid.at(-1) === gates.home, `${id}: a riding loop laid with the mouse from his own gate and home, ${laid?.length ?? 0} squares`)
    if (!laid) continue
    await page.evaluate(() => (window as Hooked).__areas!.skip(700))
    const riders = (): Promise<number> => page.evaluate(() => (window as Hooked).__areas!.seat.riders().length)
    let most = 0
    for (let i = 0; i < 40 && most === 0; i++) { await step(1); most = Math.max(most, await riders()) }
    says(most > 0, `${id}: ${most} animals carry riders round it; ${await words('.b-news p')}`)
    const m = laid[Math.floor(laid.length / 2)]!
    await look(id, 130, [xOf(m), yOf(m)])
    await step(1)
    await shot('loop-ridden')
  }

  // He goes on foot on his island from the morning after its great night on.
  if (wants('jeep')) first = await open('&morning=nobody')
  if (wants('jeep')) for (const { id } of first.areas.filter((a) => kindOf(a.id) === 'safari')) {
    for (const r of (await area(id)).ranges) await act({ do: 'openUp', area: id, range: r.id })
    const now = await isle(), a = now.areas.find((x) => x.id === id)!, [gx, gy] = heartOf(a).jeepGate![0]!
    // From beside the gate to as far as it goes: the largest the rules and his purse allow.
    let best: { readonly from: number; readonly to: number; readonly n: number } | null = null
    for (let x0 = Math.max(0, gx - 7); x0 <= gx; x0++) for (let x1 = gx + 1; x1 < Math.min(W, gx + 9); x1++) for (let y1 = gy + 3; y1 < Math.min(H, gy + 9); y1++) {
      const n = (x1 - x0 + 1) * (y1 - gy + 1), rect = { from: cellOf(x0, gy), to: cellOf(x1, y1) }
      if (best !== null && n <= best.n) continue
      const t = tryAct(now, { do: 'range', area: id, range: null, ...rect })
      if (t.ok) { const after = t.isle.areas.find((x) => x.id === id)!; if (atJeepGate(after, groundOf(after, after.ranges.at(-1)!.id)!)) best = { ...rect, n } }
    }
    if (best === null) { console.log(`      ${id}: the rules know no range over the gate here`); continue }
    await look(id, 220)
    console.log(`      in the tray: ${await tray('range')}`)
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools .tile')].find((b) => (b.textContent ?? '').includes('Fence new range'))?.click())
    await step(0.3)
    const [p, q] = [await spot(id, best.from), await spot(id, best.to)]
    await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1)
    await page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2); await step(0.2); await page.mouse.move(q.x, q.y); await step(0.4)
    const said = await words('.ar .tip')
    await shot('range-in-hand')
    await page.mouse.up(); await step(0.4)
    const with_ = await area(id), range = with_.ranges.at(-1)
    says(range !== undefined && atJeepGate(with_, groundOf(with_, range.id)!) && !/gate/i.test(said), `${id}: a range fenced with the mouse over his jeeps' gate; the hand said: ${said}`)
    if (range === undefined) continue
    await page.keyboard.press('Escape')
    // On foot in the yard by the middle jeep, and E.
    const yard = heartOf(with_).pieces.find((x) => x.what === 'jeepYard')!, x = (yard.x + yard.w / 2) * M, z = (yard.y + yard.d / 2) * M + 6
    await page.evaluate(([a_, b_]) => (window as Hooked).__areas!.seat.stand(a_!, b_!, 0), [x - 2.4, z])
    await step(2)
    const at = (): Promise<{ readonly on: boolean; readonly rides: boolean; readonly x: number; readonly z: number }> => page.evaluate(() => { const g = (window as Hooked).__areas!, s = g.seat.where() as unknown as { x: number; z: number } | null, v = g.view() as unknown as { x: number; z: number }; return { on: g.seat.on(), rides: g.seat.rides(), x: s?.x ?? v.x, z: s?.z ?? v.z } })
    console.log(`      in the yard: ${JSON.stringify(await at())} ${await words('.b-news p')}`)
    await page.keyboard.press('KeyE'); await step(2.5)
    let was = await at(), far = 0, metres = 0
    const { rides } = was, from = was
    if (!rides) { await shot('jeep-round'); says(false, `${id}: E by a jeep of the yard does not let him in: ${JSON.stringify(was)}`); continue }
    for (let s = 0; s < 180; s++) {
      await step(1)
      const is = await at()
      metres += Math.hypot(is.x - was.x, is.z - was.z); far = Math.max(far, Math.hypot(is.x - from.x, is.z - from.z)); was = is
      if (s === 16) await shot('jeep-round')
      if (metres > 100 && Math.hypot(is.x - from.x, is.z - from.z) < 3) break
    }
    says(rides && metres > 100 && Math.hypot(was.x - from.x, was.z - from.z) < 3, `${id}: a jeep of the yard takes him round and home, ${Math.round(metres)} m, ${Math.round(far)} m from the yard at the farthest`)
    await page.keyboard.press('Escape'); await step(1)
  }
})
console.log(failed === 0 ? 'all of it can be done by hand' : `${failed} FAIL`)
process.exitCode = failed === 0 ? 0 : 1
