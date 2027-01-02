/**
 * What the HAND on the page does, with the mouse and the keys, on an island of squares as a player has it. The scripted players lay by the rules alone and never through the page's hand: from 2026-12-27 to 28
 * no riding loop could be laid by hand, and no test and no table said so.
 * Before a version that touches the trays, the cards or the hand:
 *   OUT=shots node tools/areas/hands.ts all [--at=3]      every part of it, each a process of its own and so many beside one another (2 GB each), its words in OUT/NAME.txt and its pictures in OUT/NAME/: a quarter of an hour on eight cores.
 *          It ends with every line that FAILS. --parts=over,cross: those alone
 *   OUT=shots node tools/areas/hands.ts tools stands --fresh --days=0 --seed=2 --kinds=stables      one part, two to four minutes. Both build the page first; with DRIVE_NO_BUILD=1 they take the dist/ that is there
 *          It ends with 1 if anything FAILS, if it breaks off or runs out of time (what it had not reached is then not asked, and no green). Every FAILS is to be looked at with its picture (OUT/fails-...jpg) before it is believed: the tool has been wrong
 *          more often than the game, and says so itself where it can (THE TOOL points at ...)
 *          (--tunnels: with tunnels offered, as `?tunnels=1` does)
 *   tools  every tool of every tray in one zone of each kind he has (--kinds=safari,aviary: of those alone, bought if he has none; --only=gondola,coaster: those tools), money in hand: pointed at where the rules would have it, clicked, and looked for in the zone
 *   stands what stands there: moved, taken back, sold or taken down by its card's own buttons, and whether what comes back is what the button said; every piece of the garden's shelf set down, moved and taken up
 *   over   every tool that two of his zones beside one another both have, out of the tray of the one and set down in the other, with the map as it lies: that it stands there and not here, was paid once, and goes back whole with Z; a pen and a bench moved over; and what does not go over says why. A run of its own as well (over --fresh --days=0 --seed=2), a zone of each kind that has another beside it, or --kinds
 *   answers every house and every pen clicked, with the view on its own zone and on the one beside it: each opens a window
 *   tower  a viewing tower set on a platform with three kinds of animal about it, in each zone that has the room
 *   --fresh is a new island with one zone of each use bought; without it the scripted player's as it stands after --days months, where much is full
 *   signs  each sign of the bar pressed from over the whole island: its tray is there at once, and stays as he goes out again; and an animal taken up from its card: Escape leads back to the card and the view, and
 *          "Move to another zone" goes out till the zones are lit and named, where a press on a name goes there with it in the hand (jobs-4, 2026-12-30)
 *   loop   his stables, the loop taken from its tray and drawn from his gate and home, and riders on it
 *   jeep   a safari's range fenced over the jeeps' gate, and a jeep of the yard that takes him round and home
 *   far    a gondola drawn with the mouse from one zone over land that is not his into another, two zoos bought for it (--at=3.2,4.2/7.2,8.2: their squares by column and row): moved, undone, opened from its other end, taken down
 *   cross  by day on his feet (only when it is named): down by the sign and a click, through an arch into the next zone, up again there; by E into a cabin of a gondola from zone to zone and off at its other end; and up by Escape in the middle of its way, over land that is nobody's
 * A line for each: `ok` or `FAILS` with what the page said.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { areaAct, tryAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { wishesMet } from '../../src/core/areas/day.ts'
import { standsOf } from '../../src/core/areas/night.ts'
import { nextLand, squareSets } from '../../src/core/areas/landPlayers.ts'
import { atJeepGate } from '../../src/core/areas/range.ts'
import type { SpeciesId } from '../../src/contract/park.ts'
import { rideGates, rideOn } from '../../src/core/areas/ride.ts'
import { groundOf, lent } from '../../src/core/areas/site.ts'
import { comesHome } from '../../src/core/frontback/coasterWay.ts'
import { stationSpots } from '../../src/core/frontback/lineAct.ts'
import { parted } from '../../src/core/areas/names.ts'
import { farBetween } from '../../src/core/areas/farPlayers.ts'
import { areaUnder, zonesOn, type Area, type FarLine, type FarPost, type Isle } from '../../src/core/areas/state.ts'
import { KINDS, NET, NURSERY, RESORT, areaSpec, heartOf, kindOf, type HeartId, type Kind } from '../../src/core/data/areas.ts'
import { SCENERY, type SceneryKind } from '../../src/core/data/scenery.ts'
import { TOWER } from '../../src/core/data/frontBack.ts'
import { USE, colOf, kindFor, rowOf, useOf } from '../../src/core/data/squares.ts'
import { H, KIND, TURNS, W, cellOf, endsOf, isPath, keepersAt, penEnds, sideOf, xOf, yOf, type Turn } from '../../src/core/frontback/park.ts'
import { isBelow } from '../../src/core/frontback/ways.ts'
import { SH, SW, middleOf, sxOf, syOf, type Placed } from '../../src/core/frontback/pieces.ts'
import { createRng } from '../../src/core/rng.ts'
import { MONTH_TICKS } from '../../src/core/running/clock.ts'
import { stationCells } from '../../src/core/frontback/coasterAct.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'
import { groundsOf } from '../../src/core/squares/ground.ts'
import { mostly } from '../../src/core/squares/zones.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import { archWays } from '../../src/core/testing/archWays.ts'
import { zonesRound } from '../../src/game/areas/nearby.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { Tool } from '../../src/game/areas/areasUi.ts'
import { SURE_MS } from '../../src/game/running/twice.ts'
import { STANDS } from '../../src/core/view/heldOver.ts'
import { build } from 'vite'
import { driveBuild, root, stillPage } from '../drive.ts'
import { openList, type List } from '../onBar.ts'

type Hooked = Window & { __areas?: AreasHooks; __still?: boolean }
const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const things = args.filter((a) => !a.startsWith('--')), wants = (t: string): boolean => things.length === 0 || things.includes(t), out = process.env.OUT ?? 'shots', M = 24
mkdirSync(out, { recursive: true })
if (things[0] === 'all') { await everyPart(); process.exit() }
let failed = 0, asked = 0
const says = (ok: boolean, what: string): void => { asked++; if (!ok) failed++; console.log(`${ok ? 'ok   ' : 'FAILS'} ${what}`) }

await driveBuild(6000, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  // Only what is looked at is drawn (drive.ts): the page works all of it out as ever, and nine tenths of a run had been pictures between two clicks.
  await page.addInitScript(stillPage, true)
  page.on('pageerror', (e) => says(false, `the page threw: ${e.message}`))
  const step = (s: number): Promise<void> => page.evaluate((n) => { const g = (window as Hooked).__areas!; for (let left = n; left > 0.001;) { const d = Math.min(left, left > 1 ? 0.1 : 0.05); g.step(d); left -= d } }, s)
  const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.trim().replace(/\s*\n\s*/g, ' / ')).join(' || ').slice(0, 400), q)
  const draws = (yes: boolean): Promise<void> => page.evaluate((y) => { (window as Hooked).__still = !y }, yes)
  const shot = async (n: string): Promise<void> => { await draws(true); await step(0.05); await page.screenshot({ path: join(out, `${n}.jpg`), type: 'jpeg', quality: 80 }); await draws(false); console.log(`      picture ${n}.jpg`) }
  /** Between the question of a button ("Sure?") and its answer: one that comes sooner is a double click to it, by the browser's clock (running/twice.ts), and a page that draws nothing is as fast as that. */
  const thinks = (): Promise<void> => page.waitForTimeout(SURE_MS * 2)
  const act = (a: AreaAct): Promise<boolean> => page.evaluate((x) => (window as Hooked).__areas!.act(x), a)
  const isle = async (): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify((window as Hooked).__areas!.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_, v) => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells as number[]) : v)) as Isle
  /** Money in hand: what is asked is whether it can be done, and not whether he can pay for it. */
  const rich = (): Promise<void> => page.evaluate(() => { const r = (window as Hooked).__areas!.run() as unknown as { isle: Isle }; r.isle = { ...r.isle, cashM: 900 } })
  const area = async (id: HeartId): Promise<Area> => (await isle()).areas.find((a) => a.id === id)!
  /** The middle of a cell of a zone, on the page. */
  const spot = (id: HeartId, c: number): Promise<{ x: number; y: number }> => page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [areaSpec(id).x + (xOf(c) + 0.5) * M, areaSpec(id).z + (yOf(c) + 0.5) * M])
  const over = async (id: HeartId, c: number): Promise<void> => {
    const p = await spot(id, c)
    // Nobody can point at the ground there, and what comes of it is no fault of the page's: the second station of a gondola lay at 1319 of 1280, and "nothing" was said of it.
    const lies = await page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return e === null ? 'nothing, outside the window' : e instanceof HTMLCanvasElement ? '' : e.closest('[class]')?.className ?? e.tagName }, p)
    if (lies !== '') console.log(`      THE TOOL points at ${lies}, and not at ${id} ${xOf(c)},${yOf(c)}: ${p.x.toFixed(0)},${p.y.toFixed(0)}`)
    await page.mouse.move(p.x - 6, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.3)
  }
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
  const tray = async (list: List): Promise<string> => { await openList(page, list, () => step(0.3)); return words('.ar .tools .tile') }
  /** The riding trail lies with the other rides, and is taken into the hand by its tile. */
  const takesTrail = async (): Promise<string> => { const all = await tray('rides'); await page.evaluate(() => document.querySelector<HTMLElement>(`.ar .tools [data-v='{"kind":"loop"}']`)?.click()); await step(0.3); return all }
  const open = async (more = ''): Promise<Isle> => {
    // `more` first: of a word that is there twice the page takes the first.
    await page.goto(url(`index.html?areas=1&headless=1${args.includes('--tunnels') ? '&tunnels=1' : ''}${more}&seed=${flag('seed', '1')}&days=${flag('days', '14')}`))
    await page.waitForFunction(() => (window as Hooked).__areas !== undefined, undefined, { timeout: 300_000 })
    await step(0.8)
    await page.keyboard.press('Space')
    return isle()
  }
  let first = await open()

  /** The island on which things are laid. `--fresh`: on a new island with one zone of each use bought and nothing on it yet; else on the scripted player's as it stands, where much is full. */
  const settles = async (): Promise<void> => {
    first = await open()
    if (args.includes('--fresh')) for (let n = 0; n < 7; n++) { await rich(); const next = nextLand(await isle(), 'squares'); if (next) await act(next.act) }
    // Of the kinds asked for, those he has none of are bought: a zoo on the high land, or on the town's road.
    for (const kind of flag('kinds', '').split(',').filter((k): k is Kind => k !== '' && k !== 'landing')) {
      const i = await isle(), use = useOf(kind)
      if (use === null || i.areas.some((a) => kindOf(a.id) === kind)) continue
      await rich()
      // For `over` one that touches another zone of his before any that lies alone.
      const taken = zonesOn(i).flatMap((z) => z.squares), touches = (set: readonly number[]): boolean => set.some((q) => taken.some((p) => Math.abs(colOf(p) - colOf(q)) + Math.abs(rowOf(p) - rowOf(q)) === 1)), beside = <T extends readonly number[]>(sets: readonly T[]): readonly T[] => (wants('over') && things.length > 0 ? [...sets.filter(touches), ...sets.filter((x) => !touches(x))] : sets)
      let has = false
      for (const n of [4, 3, USE[use].least]) for (const squares of has ? [] : beside([...squareSets(i, n)])) if (kindFor(use, mostly(groundsOf(i.seed, squares))) === kind && (await act({ do: 'zone', use, squares }))) { has = true; break }
      if (!has) console.log(`      no ground for ${kind} on this island: another seed`)
    }
    first = await isle()
    console.log(`      the zones: ${first.areas.map((a) => a.id).join(' ')}`)
  }

  if (wants('loop')) for (const { id } of first.areas.filter((a) => kindOf(a.id) === 'stables')) {
    if ((await area(id)).ride) await act({ do: 'ride', area: id, line: null })
    await rich()
    const now = await isle(), a = now.areas.find((x) => x.id === id)!, gates = rideGates(a)!, mid = Array.from({ length: W * H }, (_, c) => c).filter((c) => a.site.squares?.includes(Math.floor(yOf(c) / 10) * 3 + Math.floor(xOf(c) / 10)) !== false)
    // A place of his ground from which it can come home by the rules: he clicks there, and then on the arch home.
    const via = mid.map((_, k) => mid[(k * 137 + 61) % mid.length]!).find((c) => {
      const one = rideOn(a, [gates.out], c), line = one && [gates.out, ...one], two = line && rideOn(a, line, gates.home)
      return two !== null && two !== undefined && line!.length > 9 && tryAct(now, { do: 'ride', area: id, line: [...line!, ...two] }).ok
    })
    if (via === undefined) { says(false, `${id}: the rules know no loop here by one place: nothing was asked, another island`); continue }
    await look(id, 200)
    console.log(`      in the tray: ${await takesTrail()}`)
    console.log(`      ${id}: his gates ${xOf(gates.out)},${yOf(gates.out)} and ${xOf(gates.home)},${yOf(gates.home)}; by ${xOf(via)},${yOf(via)}. The hand: ${await words('.ar .tip')}`)
    await click(id, via)
    console.log(`      drawn so far: ${await words('.ar .tip')}`)
    await over(id, gates.home)
    console.log(`      at the arch home: ${await words('.ar .tip')}`)
    await shot('loop-in-hand')
    await click(id, gates.home)
    // Where its price has stood beside the hand too short a time to be read, the press that brings it home only draws it, and the next one pays.
    if (!(await area(id)).ride) await click(id, gates.home)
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
    await rich()
    const now = await isle(), a = now.areas.find((x) => x.id === id)!, [gx, gy] = heartOf(a).jeepGate![0]!
    // From beside the gate to as far as it goes: the largest the rules and his purse allow.
    let best: { readonly from: number; readonly to: number; readonly n: number } | null = null
    for (let x0 = Math.max(0, gx - 7); x0 <= gx; x0++) for (let x1 = gx + 1; x1 < Math.min(W, gx + 9); x1++) for (let y1 = gy + 3; y1 < Math.min(H, gy + 9); y1++) {
      const n = (x1 - x0 + 1) * (y1 - gy + 1), rect = { from: cellOf(x0, gy), to: cellOf(x1, y1) }
      if (best !== null && n <= best.n) continue
      const t = tryAct(now, { do: 'range', area: id, range: null, ...rect })
      if (t.ok) { const after = t.isle.areas.find((x) => x.id === id)!; if (atJeepGate(after, groundOf(after, after.ranges.at(-1)!.id)!)) best = { ...rect, n } }
    }
    if (best === null) { says(false, `${id}: the rules know no range over the gate here: nothing was asked, another island`); continue }
    await look(id, 220)
    console.log(`      in the tray: ${await tray('range')}`)
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools .tile')].find((b) => (b.textContent ?? '').includes('New field'))?.click())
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

  // Whatever is drawn on his land answers a click: every house and every animal, with the view on its own zone and on the one beside it (2026-12-29: a stable, a hall and an animal next door did not).
  if (things.includes('cross')) {
    first = await open('&morning=nobody')
    const calm = async (): Promise<void> => { while (await page.evaluate(() => { const g = (window as Hooked).__areas!, is = g.run().escape !== null; if (is) g.answer(); return is })) await step(3) }
    const from = first, ids = from.areas.map((a) => a.id), long = (posts: readonly FarPost[]): { readonly all: number; readonly wild: number } => {
      const at = posts.map((p) => { const s = areaSpec(p.zone), q = postAt(p.post); return { x: s.x + q.x * M, z: s.z + q.y * M } })
      let all = 0, wild = 0
      for (let i = 1; i < at.length; i++) { const [p, q] = [at[i - 1]!, at[i]!], d = Math.hypot(p.x - q.x, p.z - q.z), n = Math.ceil(d / 6); all += d; for (let k = 0; k < n; k++) if (!areaUnder(from, { x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n })) wild += d / n }
      return { all, wild }
    }
    // The shortest line there is over land that is not his, laid by the page's own act: drawing one is asked by `far`.
    const line = ids.flatMap((a, i) => ids.slice(i + 1).flatMap((b) => { const posts = farBetween({ ...from, cashM: 1e4 }, a, b); return posts ? [{ posts, ...long(posts) }] : [] })).sort((p, q) => Number(q.wild > 40) - Number(p.wild > 40) || p.all - q.all)[0]
    /** What stands on the page for him who is down there. */
    const told = (): Promise<string> => words('.seat-says b.on'), tray = (): Promise<string> => page.evaluate(() => (window as Hooked).__areas!.zones().tray), on = (): Promise<boolean> => page.evaluate(() => (window as Hooked).__areas!.seat.on())
    const where = async (): Promise<{ x: number; z: number; feet: number }> => { const [id, s] = await page.evaluate(() => { const g = (window as Hooked).__areas!; return [g.zones().tray, g.seat.where()] as const }), o = areaSpec(id); return { x: s!.x + o.x, z: s!.z + o.z, feet: s!.feet } }
    const viewed = (): Promise<{ x: number; z: number }> => page.evaluate(() => { const { x, z } = (window as Hooked).__areas!.view(); return { x, z } })
    /** By the sign on the bar and a click on the land. */
    const down = async (p: { readonly x: number; readonly z: number }): Promise<boolean> => {
      await calm()
      await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), { ...p, half: 90 })
      await step(0.5)
      await page.click('[data-sign="walk"]')
      await step(0.5)
      const s = await page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [p.x, p.z])
      await page.mouse.move(s.x - 6, s.y - 3); await page.mouse.move(s.x, s.y); await step(0.3); await page.mouse.down(); await step(0.05); await page.mouse.up()
      await step(2.2)
      return on()
    }
    /** To a place, by W and his head turned as the mouse turns it; false if he does not come there. */
    const walks = async (p: { readonly x: number; readonly z: number }, near = 1.6): Promise<boolean> => {
      let yaw: number | null = null, had = await where()
      await page.keyboard.down('KeyW')
      for (let i = 0; i < 90; i++) {
        const at = await where()
        if (Math.hypot(p.x - at.x, p.z - at.z) < near) { await page.keyboard.up('KeyW'); return true }
        // Which way he faces is seen by where he gets to.
        if (Math.hypot(at.x - had.x, at.z - had.z) > 0.2) yaw = Math.atan2(at.x - had.x, at.z - had.z)
        had = at
        if (yaw !== null) { const by = Math.atan2(p.x - at.x, p.z - at.z) - yaw, turn = Math.atan2(Math.sin(by), Math.cos(by)); await page.evaluate((dx) => (window as Hooked).__areas!.seat.look(dx, 0), -turn / 0.0025) }
        await step(0.3)
      }
      await page.keyboard.up('KeyW')
      return false
    }
    let through = 0
    const arches = archWays(from, 1)
    for (const { arch, way } of arches) {
      if (through === 2) break
      if (!(await down(way[0]!))) { says(false, `${arch.a.id}: the sign and a click on the walk do not bring him down`); continue }
      const began = await tray(), said = new Set<string>()
      let came = true
      for (const p of way.slice(1)) { came = came && (await walks(p)); said.add(await told()) }
      const ends = await tray(), at = await where()
      await page.keyboard.press('Escape'); await step(1.6)
      const up = await viewed(), zone = await tray(), what = `on foot from ${arch.a.id} through the arch at ${arch.at.x},${arch.at.z}`
      // Something of the zone's own may stand in the straight way: that is asked on twenty islands by throughArches.test.ts.
      if (!came) { console.log(`      ${what}: held on the way at ${at.x.toFixed(0)},${at.z.toFixed(0)}`); continue }
      through++
      const ok = began === arch.a.id && ends === arch.b.id && [...said].join('') === '' && !(await on()) && zone === arch.b.id && Math.hypot(up.x - at.x, up.z - at.z) < 3
      if (!ok) await shot(`fails-cross-${through}`)
      says(ok, `${what} into ${ends}, told "${[...said].join('')}"; Escape brings him up ${Math.hypot(up.x - at.x, up.z - at.z).toFixed(1)} m from there, in ${zone}`)
    }
    says(through > 0, `${through} of ${arches.length} arches walked through`)
    if (!line) says(false, 'the rules know no line between two of his zones here')
    else {
      const ends = [line.posts[0]!, line.posts.at(-1)!] as const, foot = (p: FarPost, m: number): { x: number; z: number } => { const s = areaSpec(p.zone), q = postAt(p.post), t = p.post.what === 'station' ? { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[p.post.turn] : 0; return { x: s.x + q.x * M + Math.sin(t) * m, z: s.z + q.y * M + Math.cos(t) * m } }
      await rich()
      const laid = await act({ do: 'far', what: 'lay', id: null, posts: line.posts, ring: false, set: { open: true } }), what = `a gondola of ${line.all.toFixed(0)} m from ${ends[0].zone} to ${ends[1].zone}, ${line.wild.toFixed(0)} m of it over nobody's land`
      /** Till those words stand there, or do not. */
      const till = (w: string, stands: boolean): Promise<void> => page.evaluate(({ w, stands }) => {
        const g = (window as Hooked).__areas!, says = (): boolean => [...document.querySelectorAll('.seat-says b.on')].some((e) => (e.textContent ?? '').includes(w))
        for (let i = 0; i < 6000 && says() !== stands; i++) g.step(0.1)
      }, { w, stands })
      /** Down before a station, up its stairs, and into a cabin that has just come in; which of these did not go, null: he sits in it. */
      const boards = async (p: FarPost): Promise<string | null> => {
        const at = async (): Promise<string> => { const { x, z } = await where(), to = foot(p, 0); return `${Math.hypot(x - to.x, z - to.z).toFixed(1)} m from the station's middle` }
        if (!(await down(foot(p, 25)))) return 'the sign and a click before its station do not bring him down'
        if (!(await walks(foot(p, 9.5)))) return `he does not come up its stairs: he stands ${await at()}`
        await till('get on', false)
        await till('get on', true)
        const offered = await told()
        if (!offered.includes('get on')) return `no cabin offers itself in ten minutes: he stands ${await at()}, told "${offered}"`
        await page.keyboard.press('KeyE')
        // "Get off" is said some 1.75 s after it, for as long as the cabin stands there; it was looked for once, at 2 s. And where the cabin has gone off with him he moves with no key down.
        let was = await where()
        for (let k = 0; k < 40; k++) {
          await step(0.25)
          const is = await where()
          if ((await told()).includes('get off') || (k > 8 && Math.hypot(is.x - was.x, is.z - was.z) > 6)) return null
          if (k === 8) was = is
        }
        return `told "${offered}", and E leaves him ${await at()}, told "${await told()}"`
      }
      const no = laid ? await boards(ends[0]) : 'it cannot be laid'
      if (no !== null) { await shot('fails-cross-boards'); says(false, `${what}: ${no}`) }
      else {
        await till('get off', false)
        await till('get off', true)
        await page.keyboard.press('KeyE'); await step(1.6)
        const zone = await tray(), at = await where(), stands = foot(ends[1], 0), off = Math.hypot(at.x - stands.x, at.z - stands.z), down_ = await walks(foot(ends[1], 25)), low = (await where()).feet
        await page.keyboard.press('Escape'); await step(1.6)
        says(zone === ends[1].zone && off < 21 && down_ && low < 2, `${what}: on by E, off by E in ${zone}, ${off.toFixed(0)} m from the middle of its station, ${down_ ? 'and down its stairs' : 'and NOT down its stairs'}`)
        // Up in the middle of the way.
        const back = await boards(ends[1])
        if (back !== null) { await shot('fails-cross-back'); says(false, `${what}: on the way back ${back}`) }
        else {
          let p = await where()
          const lies = await isle()
          await till('get off', false)
          for (let i = 0; i < 1200 && areaUnder(lies, p); i++) { await step(0.5); p = await where(); if (line.wild < 1 && i > 60) break }
          p = await where()
          const nearest = zonesRound(lies, p)[0]!
          await page.keyboard.press('Escape'); await step(1.6)
          const up = await viewed(), over = await tray()
          says(!(await on()) && Math.hypot(up.x - p.x, up.z - p.z) < 12 && over === nearest.id, `${what}: Escape at ${p.x.toFixed(0)},${p.z.toFixed(0)}, ${nearest.metres.toFixed(0)} m from any land of his, brings him up over that place, ${Math.hypot(up.x - p.x, up.z - p.z).toFixed(0)} m off, and the zone in view is ${over}, the nearest is ${nearest.id}`)
          await shot('cross-up')
        }
      }
    }
  }

  if (wants('signs')) {
    const view = (): Promise<{ x: number; z: number; half: number }> => page.evaluate(() => ({ ...(window as Hooked).__areas!.view() })), TOOLS = '.ar .tools', FAR = 760
    const out_ = async (): Promise<void> => { const v = await view(); await page.evaluate((x) => (window as Hooked).__areas!.look(x as never), { ...v, half: FAR }); await step(0.2) }
    for (const list of ['animals', 'build', 'rides', 'garden'] as const) {
      await page.keyboard.press('Escape')
      await out_()
      // One picture after the press, the view still far out; and again when he has gone out with the wheel.
      await openList(page, list, () => step(0.05))
      const first_ = (await words(TOOLS)).length, high = (await view()).half
      await step(1.5)
      await out_()
      says(first_ > 0 && high > 470 && (await words(TOOLS)).length > 0, `the tray of "${list}" from ${Math.round(high)} m: there at once, and there still when he goes out again`)
      await page.evaluate(() => document.querySelector<HTMLElement>('.b-sign.on[data-b^="sign:"]')?.click())
      await step(0.1)
    }
    // "Show names" (R469): every zone's name from over the whole island, and none but the one under the mouse without it; by its button, and by its key.
    {
      await page.keyboard.press('Escape')
      await out_()
      await page.mouse.move(8, 300)
      await step(0.3)
      const named = (): Promise<number> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .area .nm')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) }).length), all = first.areas.length, KEY_ = '.b-key[data-b="names"]', on = await named()
      await shot('names-on')
      await page.locator(KEY_).click()
      await page.mouse.move(8, 300)
      await step(0.3)
      const off = await named()
      await shot('names-off')
      await page.keyboard.press('n')
      await step(0.3)
      const again = await named()
      await look(first.areas[0]!.id, 200)
      await step(0.3)
      const near = await page.locator(KEY_).isVisible()
      says(all > 1 && on === all && off === 0 && again === all && !near, `"Show names": ${on} of ${all} zones named from over the island, ${off} with the button off, ${again} by its key again; nearer the button is ${near ? 'there' : 'not there'}`)
    }
    const CARD = '.run-animal', takes = async (what: string): Promise<boolean> => { const there = await page.evaluate((w) => { const b = document.querySelector<HTMLElement>(`.run-animal [data-action="${w}"]`); b?.scrollIntoView({ block: 'nearest' }); return b !== null }, what); await step(0.1); const b = there ? await page.locator(`${CARD} [data-action="${what}"]`).boundingBox() : null; if (b) { await page.mouse.move(b.x + b.width / 2 - 5, b.y + b.height / 2); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2) } await step(0.4); return b !== null }
    /** Whose card is open: his name is a field to write in, and no part of its words. */
    const whose = (): Promise<string> => page.evaluate((q) => { const card = [...document.querySelectorAll<HTMLElement>(q)].find((e) => e.getBoundingClientRect().width > 0); return card ? [...card.querySelectorAll('input')].map((e) => e.value).join('|') || card.innerText : '' }, CARD)
    let back = 0, away = 0
    for (const a of first.areas) for (const p of a.site.pens.slice(0, 2)) {
      if (back >= 2 && away >= 1) break
      const middle = p.corner + (sideOf(p) >> 1) * (W + 1)
      const opens = async (): Promise<boolean> => { await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await look(a.id, 170, [xOf(middle), yOf(middle)]); await click(a.id, middle); await step(1); return (await whose()).includes(p.name) }
      if (back < 2 && (await opens())) {
        const was = await view()
        if (await takes('move')) {
          await step(2)
          // Only the button that leads the view to a place: "Build here" beside it sets the animal down (2026-12-31).
          await page.evaluate(() => document.querySelector<HTMLElement>('.ar .room button[data-a="showRoom"]')?.click())
          await step(2)
          const there = await view()
          await page.keyboard.press('Escape')
          await step(2)
          const now = await view()
          back++
          says((await whose()).includes(p.name) && Math.hypot(now.x - was.x, now.z - was.z) < 3, `${p.name} taken up from its card, looked at ${Math.round(Math.hypot(there.x - was.x, there.z - was.z))} m from there, and Escape: its card and the view he had`)
        }
      }
      if (away < 1 && (await opens()) && (await takes('crate'))) {
        await step(3)
        const names = await words('.chip.here.far'), zones = (await view()).half > 470
        if (!names) continue
        away++
        const chip = await page.locator('.chip.here.far.does').first().boundingBox()
        if (chip) await page.mouse.click(chip.x + chip.width / 2, chip.y + chip.height / 2)
        await step(2)
        const on = await page.evaluate(() => (window as Hooked).__areas!.zones().tray)
        says(zones && on !== a.id && (await view()).half < 470, `${p.name} to another zone: ${names} are lit; the first name pressed leads to ${on}`)
        const had = await isle()
        await page.keyboard.press('Escape')
        await step(2)
        const now = await isle()
        says(now.cashM === had.cashM && now.crates.length === had.crates.length && now.areas.find((x) => x.id === a.id)!.site.pens.some((x) => x.id === p.id) && (await whose()).includes(p.name), `${p.name} held over ${on}, and Escape: in its pen, nothing paid, its card open`)
      }
    }
    if (!back) says(false, 'no animal could be taken up from its card')
    await shot('signs')
    first = await open()
  }

  if (wants('answers')) {
    const CARD = '.ar .card, .run-animal, .run-ride, .run-piece, .brood-page', zones = zonesOn(first)
    const opened = async (at: { readonly x: number; readonly z: number }, high: number): Promise<string> => {
      const p = await page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [at.x - 1.2247 * high, at.z - 1.2247 * high])
      if (p.x < 8 || p.y < 8 || p.x > 1272 || p.y > 730) return 'off the window'
      await page.mouse.move(p.x - 6, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.3); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.4)
      return (await words(CARD)) || (await words('.run-say')) || ''
    }
    for (const { id, squares } of zones) {
      const a = await area(id), o = areaSpec(id), beside = zones.find((z) => z.id !== id && z.squares.some((q) => squares.some((p) => Math.abs(colOf(p) - colOf(q)) + Math.abs(rowOf(p) - rowOf(q)) === 1)))
      const things = [
        ...standsOf(a).filter((s) => s.highM > 0 && !['net', 'crag'].includes(s.what)).map((s) => ({ what: s.what, x: o.x + (s.x + s.w / 2) * M, z: o.z + (s.y + s.d / 2) * M, high: s.highM * 0.5 })),
        ...a.site.pens.map((p) => ({ what: `${p.name}'s pen`, x: o.x + (xOf(p.corner) + sideOf(p) / 2) * M, z: o.z + (yOf(p.corner) + sideOf(p) / 2) * M, high: 0 })),
      ]
      if (things.length === 0) { console.log(`      ${id}: nothing stands there yet`); continue }
      const dumb: string[] = []
      let asked = 0
      for (const t of things) for (const from of beside ? [id, beside.id] : [id]) {
        await page.keyboard.press('Escape')
        await look(from, 230)
        // In the middle of the window; or, seen from the zone next door, that one's nearest ground, for the middle of the view says which zone is his.
        const into = (q: number, v: number): number => Math.min(q * 240 + 220, Math.max(q * 240 + 20, v))
        const mid = from === id ? t : beside!.squares.map((q) => ({ x: into(colOf(q), t.x), z: into(rowOf(q), t.z) })).sort((p, q) => Math.hypot(p.x - t.x, p.z - t.z) - Math.hypot(q.x - t.x, q.z - t.z))[0]!
        await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), { x: mid.x, z: mid.z, half: 200 })
        await step(0.1)
        const said = await opened(t, t.high)
        if (said === 'off the window') continue
        asked++
        if (said === '') { dumb.push(`${t.what}${from === id ? '' : ` from ${from}`}`); if (dumb.length === 1) await shot(`dumb-${id.replace(/\W+/g, '-')}`) }
      }
      says(dumb.length === 0 && asked > 0, `${id}: ${asked} clicks on what stands there${dumb.length ? `; no answer from ${dumb.join(', ')}` : ', each with a window'}`)
    }
  }

  // A tower wants three kinds of animal with their platforms by its own, which neither a new zone of `tools` nor any scripted player has: "the rules know no place for it" in every zone of every run, and nobody had set one by hand
  // (until 2026-12-31). So the three are laid by the rules, close together, in every zone that has the room.
  if (wants('tower')) await settles()
  if (wants('tower')) for (const { id } of first.areas) {
    await rich()
    const plots = (await area(id)).site.squares ?? [0, 1, 2, 3, 4, 5], cells = Array.from({ length: W * H }, (_, k) => (k * 151 + 47) % (W * H)).filter((c) => plots.includes(Math.floor(yOf(c) / 10) * 3 + Math.floor(xOf(c) / 10)))
    /** The next of the three by the platform of the first, and so on, till a tower may stand there. */
    const three = (at: Isle, kinds: readonly SpeciesId[], by: number | null, laid: readonly AreaAct[]): { readonly laid: readonly AreaAct[]; readonly pen: number } | null => {
      const [species, ...left] = kinds, pens = at.areas.find((x) => x.id === id)!.site.pens
      if (!species) { const pen = pens.slice(-3).find((q) => tryAct(at, { do: 'site', area: id, action: { type: 'tower', id: q.id } }).ok); return pen ? { laid, pen: pen.id } : null }
      let tried = 0
      for (const corner of cells) for (const turn of TURNS) {
        const { front } = endsOf(corner, sideOf({ species }), turn), a: AreaAct = { do: 'site', area: id, action: { type: 'pen', species, corner, turn, fence: 'wire' } }
        if (front < 0 || (by !== null && Math.max(Math.abs(xOf(front) - xOf(by)), Math.abs(yOf(front) - yOf(by))) > TOWER.view[0]) || tried > 6) continue
        const out = areaAct(at, a)
        if (!out.ok) continue
        tried++
        const all = three({ ...out.isle, cashM: 900 }, left, by ?? front, [...laid, a])
        if (all) return all
      }
      return null
    }
    const found = three(await isle(), ['gallimimus', 'stegosaurus', 'triceratops'], null, [])
    if (!found) { console.log(`      ${id}: a viewing tower: no place found for three kinds together`); continue }
    for (const a of found.laid) { await rich(); await act(a) }
    await rich()
    const pen = (await area(id)).site.pens.find((q) => q.id === found.pen)!, c = penEnds(pen).front, had = (await isle()).cashM, high = async (): Promise<number> => (await area(id)).site.pens.find((q) => q.id === pen.id)!.tower ?? 0
    await look(id, 170, [xOf(c), yOf(c)])
    await tray('build')
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools [data-a="hold"]')].find((b) => b.dataset.v === '{"kind":"tower"}')?.click()); await step(0.3)
    await over(id, c)
    const said = await words('.ar .tip'), sum = Number(/\$([\d.]+)M/.exec(said)?.[1])
    await click(id, c)
    const paid = had - (await isle()).cashM, ok = (await high()) > 0 && Math.abs(paid - sum) < 0.06
    if (!ok) await shot(`fails-tower-${kindOf(id)}`)
    says(ok, `${id}: a viewing tower on ${pen.name}'s platform, ${await high()} in view, $${paid.toFixed(2)}M; the hand said: ${said || 'nothing'}`)
    await page.keyboard.press('Escape')
  }

  // A gondola drawn with the mouse out of one zone, over land that is nobody's, into another; a tower of it moved, that taken back; opened from its other end; taken down.
  if (wants('far')) {
    first = await open('&days=0')
    const cash = async (): Promise<number> => (await isle()).cashM, press = (sel: string): Promise<boolean> => page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); if (b) { b.scrollIntoView({ block: 'nearest' }); b.click() } return b !== null }, sel)
    const at = flag('at', '3.2,4.2/7.2,8.2').split('/').map((z) => z.split(',').map((q) => { const [x, y] = q.split('.').map(Number) as [number, number]; return y * 12 + x }))
    const ids: HeartId[] = []
    for (const squares of at) {
      await rich()
      if (!(await act({ do: 'zone', use: 'zoo', squares }))) { says(false, `no zone on ${squares.join()}`); continue }
      const id = (await isle()).areas.at(-1)!.id
      ids.push(id)
      for (const species of ['gallimimus', 'stegosaurus', 'dilophosaurus'] as const) {
        await rich()
        const now = await isle(), spots = Array.from({ length: W * H * 4 }, (_, k): AreaAct => ({ do: 'site', area: id, action: { type: 'pen', species, corner: Math.floor(((k * 397) % (W * H * 4)) / 4), turn: TURNS[k % 4]!, fence: 'wire' } })), good = spots.find((s) => { const t = tryAct(now, s); return t.ok && t.after.areas.find((x) => x.area.id === id)!.site.pens.at(-1)!.stars === 3 }) ?? spots.find((s) => tryAct(now, s).ok)
        if (good) await act(good)
      }
    }
    const [a, b] = ids as [HeartId, HeartId], posts = farBetween(await isle(), a, b)
    if (!posts) says(false, `the rules know no line from ${a} to ${b}`)
    else {
      const cellIn = (p: FarPost): number => (p.post.what === 'station' ? p.post.corner : p.post.cell), place = (p: FarPost): { x: number; z: number } => ({ x: areaSpec(p.zone).x + (xOf(cellIn(p)) + 0.5) * M, z: areaSpec(p.zone).z + (yOf(cellIn(p)) + 0.5) * M })
      const all = posts.map(place), mid = { x: (Math.min(...all.map((p) => p.x)) + Math.max(...all.map((p) => p.x))) / 2, z: (Math.min(...all.map((p) => p.z)) + Math.max(...all.map((p) => p.z))) / 2, half: Number(flag('half', '330')) }
      const see = async (v: typeof mid = mid): Promise<void> => { await page.evaluate((w) => (window as Hooked).__areas!.look(w as never), v); await step(0.4) }
      const pointAt = async (p: { readonly x: number; readonly z: number }): Promise<void> => { const s = await page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [p.x, p.z]); await page.mouse.move(s.x - 6, s.y - 3); await page.mouse.move(s.x, s.y); await step(0.35) }
      const clicks = async (p: { readonly x: number; readonly z: number }): Promise<void> => { await pointAt(p); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) }
      const lines = async (): Promise<readonly FarLine[]> => (await isle()).far ?? [], hand = (): Promise<string> => words('.run-hand, .ar .tip')
      await rich()
      await look(a, 230)
      await tray('rides')
      await press('.ar .tools [data-action="shelf"][data-id="lay"]')
      await see()
      for (const [k, p] of posts.entries()) {
        if (k > 0) { await press(`.ar [data-action="next"][data-next="${p.post.what === 'station' ? 'station' : p.post.high ? 'high' : 'low'}"]`); await step(0.2) }
        const was = posts[k - 1], q = place(p)
        if (was && was.zone !== p.zone) {
          // On the way over: beyond the line, on land that is not his.
          const from = place(was)
          await pointAt({ x: (from.x + q.x) / 2, z: (from.z + q.z) / 2 })
          says((await hand()) === 'Next pylon on your own land.', `over land that is not his the hand says: ${await hand()}`)
          await shot('far-between')
          await pointAt(q)
          says(!/your own land|Finish the ride|Too far/.test(await hand()), `over the next zone it goes on: ${await hand()}`)
          await shot('far-over')
        } else await pointAt(q)
        if (k === posts.length - 1) { console.log(`      the hint at its last station: ${await hand()}`); await shot('far-last') }
        await clicks(q)
        if (args.includes('--tell')) console.log(`        post ${k + 1}, ${p.post.what} in ${p.zone} on ${cellIn(p)}: ${await hand()}`)
      }
      await step(0.6)
      const plan = await words('.run-ride')
      await shot('far-plan')
      const before = await cash(), button = /Build[^$]*\$([\d.]+)M/.exec(plan)?.[1]
      await press('.run-ride [data-action="build"]')
      await step(0.5)
      const [line] = await lines(), paid = before - (await cash())
      says(line !== undefined, `drawn with the mouse from ${a} to ${b} and built: ${line?.posts.length ?? 0} posts, $${paid.toFixed(1)}M, the button said ${button ?? '?'}: ${plan.slice(0, 160)}`)
      if (line) {
        says(Math.abs(paid - Number(button)) < 0.06, `paid what the button said, ${paid.toFixed(2)} and ${button}`)
        await step(1)
        // Of a window that is open: one put away keeps its words.
        const name = (): Promise<string> => page.evaluate(() => { const card = [...document.querySelectorAll<HTMLElement>('.run-ride')].find((e) => e.checkVisibility({ visibilityProperty: true })); return !card ? 'no window' :[...card.querySelectorAll('input')].map((e) => e.value).join('|') || card.innerText.slice(0, 60) })
        says(/ to /.test(await name()), `its window says where it goes: ${await name()}`)
        for (let i = 0; i < 30 && (await words('.run-ride [data-action="skip"]')) !== ''; i++) await step(1)
        await shot('far-window')
        // A tower in the zone in view taken a square aside with the mouse, and that taken back by the card's own button.
        const stood = JSON.stringify(line.posts), own = line.posts.filter((p) => p.zone === b && p.post.what === 'mast')[0]
        // Beside the window, which lies over the middle.
        const beside = (p: FarPost, half: number): typeof mid => ({ x: place(p).x + half * 0.9, z: place(p).z, half })
        await see(beside(own ?? line.posts.at(-1)!, 120))
        if (own) {
          const site = (await area(b)).site, c = cellIn(own), to = [c + 1, c - 1, c + W, c - W, c + 2, c - 2].find((n) => site.kind[n] === KIND.free && site.terrain[n] === 'open')
          if (to !== undefined) {
            await pointAt(place(own)); await page.mouse.down(); await step(0.1)
            const s = await spot(b, to); await page.mouse.move(s.x - 4, s.y - 2); await step(0.2); await page.mouse.move(s.x, s.y); await step(0.3)
            await shot('far-moved'); await page.mouse.up(); await step(0.4)
            const moved = JSON.stringify((await lines())[0]?.posts)
            says(moved !== stood, `a tower of it moved with the mouse${moved === stood ? `: ${await hand()} ${await words('.b-news p')}` : ''}`)
            if (moved !== stood) { await press('.run-ride [data-action="back"]'); await step(0.4); says(JSON.stringify((await lines())[0]?.posts) === stood, 'and that undone') }
          } else says(false, 'no free square beside its tower')
        } else says(false, 'no tower of it in the zone in view')
        // From its other end: a click on its station there opens the same window.
        await page.keyboard.press('Escape'); await step(0.3)
        await look(a, 160)
        const [station] = line.posts
        await see({ ...place(station!), half: 160 })
        await page.keyboard.press('KeyD'); await step(0.6)
        await clicks({ x: place(station!).x + M / 2, z: place(station!).z + M / 2 })
        says(/ to /.test(await name()), `opened from its other station: ${await name()}`)
        await shot('far-other-end')
        const had = await cash(), sells = await words('.run-ride [data-action="sell"]')
        const stood_ = (await lines()).length
        await press('.run-ride [data-action="sell"]'); await step(0.3)
        if ((await lines()).length) { await thinks(); await press('.run-ride [data-action="sell"]'); await step(0.4) }
        const got = (await cash()) - had
        says(stood_ === 1 && (await lines()).length === 0 && Math.abs(got - paid / 2) < 0.06, `taken down for $${got.toFixed(2)}M, half of what it cost; the button said: ${sells}`)
        await shot('far-gone')
      }
    }
  }

  if (wants('tools') || wants('stands') || wants('over')) {
    await settles()
    /** How much of everything a zone has: what a click has set down shows in it. */
    const holds = (a: Area): Record<string, number> => ({
      pens: a.site.pens.length, towers: a.site.pens.reduce((n, p) => n + (p.tower ?? 0), 0), houses: a.site.buildings.length, resorts: a.resorts.length, nursery: a.nursery ? 1 : 0, garden: a.site.decor?.length ?? 0, lines: a.site.lines?.length ?? 0, coasters: a.site.coasters?.length ?? 0,
      walk: a.site.byHand?.walk.length ?? 0, dug: a.site.byHand?.tunnel.length ?? 0, below: a.site.pens.filter((p) => p.tunnel).length, ranges: a.ranges.length, fenced: a.ranges.reduce((n, r) => n + groundOf(a, r.id)!.cells.length, 0), heads: a.ranges.reduce((n, r) => n + (r.prey?.n ?? 0) + (r.pack?.n ?? 0), 0), masts: a.sky?.masts.length ?? 0, lookouts: a.sky?.lookouts.length ?? 0, flyers: a.sky?.flyers.length ?? 0,
    })
    const press = (sel: string): Promise<boolean> => page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); if (b) { b.scrollIntoView({ block: 'nearest' }); b.click() } return b !== null }, sel)
    const hold = (t: Tool): Promise<boolean> => page.evaluate((v) => { const b = [...document.querySelectorAll<HTMLElement>('.ar .tools [data-a="hold"]')].find((x) => x.dataset.v === v); b?.click(); return b !== undefined }, JSON.stringify(t))
    const hand = (): Promise<string> => words('.ar .tip, .run-hand')
    /** What is in the hand put down; with nothing in it Escape would shut the tray, or open the menu over everything. (The hint is no sign of it: since 326 it names a staff path under an empty hand as well.) */
    const drop = async (): Promise<void> => { for (let i = 0; i < 4 && (await page.evaluate(() => (window as Hooked).__areas!.zones().full)); i++) { await page.keyboard.press('Escape'); await step(0.3) } }
    /** The zone beside this one that he comes from with something in his hand: the most of its squares touch it. */
    const besides = (id: HeartId): HeartId | null => {
      const all = zonesOn(first), its = all.find((z) => z.id === id)!.squares, n = (o: readonly number[]): number => o.reduce((k, q) => k + its.filter((p) => Math.abs(colOf(p) - colOf(q)) + Math.abs(rowOf(p) - rowOf(q)) === 1).length, 0)
      const best = all.filter((z) => z.id !== id).sort((a, b) => n(b.squares) - n(a.squares))[0]
      return best && n(best.squares) > 0 ? best.id : null
    }
    const rounds: readonly { readonly id: HeartId; readonly from: HeartId | null }[] = [...(wants('tools') || wants('stands') ? first.areas.map((a) => ({ id: a.id, from: null })) : []), ...(wants('over') ? first.areas.flatMap((a) => { const from = besides(a.id); return from ? [{ id: a.id, from }] : [] }) : [])]
    if (wants('over') && !rounds.some((x) => x.from)) says(false, 'over the line: no two of his zones lie beside one another here')
    const seen = new Set<string>(), some = flag('only', '')
    for (const { id, from } of rounds) {
      const kind = kindOf(id), asked = flag('kinds', ''), only = (what: string): boolean => (from !== null || wants('tools')) && (some === '' || some.split(',').some((w) => what.includes(w)))
      if (seen.has(`${from !== null}${kind}`) || (asked !== '' && !asked.split(',').includes(kind))) continue
      seen.add(`${from !== null}${kind}`)
      let stood: Isle = first, acts = 0
      const did = (): Promise<readonly AreaAct[]> => page.evaluate(() => (window as Hooked).__areas!.acts())
      /** The zone, its island with money in hand, and his cells of it in an order without a pattern. */
      const now = async (): Promise<{ readonly i: Isle; readonly a: Area; readonly cells: readonly number[] }> => {
        await rich()
        const i = await isle(), a = i.areas.find((x) => x.id === id)!
        stood = i; acts = (await did()).length
        const his = Array.from({ length: W * H }, (_, c) => c).filter((c) => (a.site.squares ?? [0, 1, 2, 3, 4, 5]).includes(Math.floor(yOf(c) / 10) * 3 + Math.floor(xOf(c) / 10)))
        // Over the line he points at what is nearest to it first.
        return { i, a, cells: from ? [...his].sort((p, q) => off(p) - off(q)) : his.map((_, k) => his[(k * 151 + 47) % his.length]!) }
      }
      /** The place of the zone he comes from that is nearest to a cell of this one, a few metres in: there the middle of his view is. */
      const near = (c: number): { readonly x: number; readonly z: number } => {
        const x = areaSpec(id).x + (xOf(c) + 0.5) * M, z = areaSpec(id).z + (yOf(c) + 0.5) * M
        return zonesOn(first).find((o) => o.id === from)!.squares.map((q) => ({ x: Math.min(colOf(q) * 240 + 226, Math.max(colOf(q) * 240 + 14, x)), z: Math.min(rowOf(q) * 240 + 226, Math.max(rowOf(q) * 240 + 14, z)) })).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0]!
      }
      const off = (c: number): number => { const n = near(c); return Math.hypot(n.x - areaSpec(id).x - (xOf(c) + 0.5) * M, n.z - areaSpec(id).z - (yOf(c) + 0.5) * M) }
      /** A cell brought into the middle of the window, whatever is in the hand: at the window's foot it may lie under an open tray, and the click takes another tile. */
      const pan = async (c: number, half = 200): Promise<void> => { await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), { ...(from ? near(c) : { x: areaSpec(id).x + (xOf(c) + 0.5) * M, z: areaSpec(id).z + (yOf(c) + 0.5) * M }), half }); await step(0.3) }
      /** His own zone's tray, or that of the one he comes from. */
      const home = (): Promise<void> => look(from ?? id, 230)
      /** Set down over the line: the tray is still the one he took it from, nothing else came of the click, it was paid once and goes back whole. */
      const wasOver = async (what: string, back = true): Promise<void> => {
        const is = await isle(), mine = (i: Isle): string => JSON.stringify(holds(i.areas.find((x) => x.id === from)!)), here = (i: Isle): string => JSON.stringify(holds(i.areas.find((x) => x.id === id)!)), done = (await did()).slice(acts), out = done.length === 1 ? areaAct(stood, done[0]!) : null, tick = await page.evaluate(() => (window as Hooked).__areas!.run().tick)
        const owes = out?.ok ? wishesMet(parted(stood, out.isle), tick).isle.cashM : NaN, { tray: open_ } = await page.evaluate(() => (window as Hooked).__areas!.zones())
        says(mine(is) === mine(stood) && Math.abs(is.cashM - owes) < 0.01 && open_ === from, `${id}: ${what} out of the tray of ${from}: ${done.length} act${done.length === 1 ? '' : `s (${JSON.stringify(done).slice(0, 400)})`}, $${(stood.cashM - is.cashM).toFixed(2)}M paid where the rules have $${(stood.cashM - owes).toFixed(2)}M, ${mine(is) === mine(stood) ? 'nothing more there' : 'and something THERE'}, the tray is of ${open_}`)
        if (!back) return
        await drop(); await page.keyboard.press('KeyZ'); await step(0.4)
        const again = await isle(), gone = here(again) === here(stood) && Math.abs(again.cashM - stood.cashM) < 0.01
        if (!gone) await shot(`fails-back-${kind}-${what.replace(/\W+/g, '-')}`)
        says(gone, `${id}: ${what} taken back with Z${gone ? '' : `: $${(again.cashM - stood.cashM).toFixed(2)}M off; the page says: ${await words('.b-news p')}`}`)
      }
      /** The map moved to a cell of this zone by hand, whatever is in it. */
      const see = async (c: number): Promise<void> => { await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), { x: areaSpec(id).x + (xOf(c) + 0.5) * M, z: areaSpec(id).z + (yOf(c) + 0.5) * M, half: 230 }); await page.keyboard.press('KeyD'); await step(0.3) }
      /** Its first station stands: from now on it is this zone's ride, and in his hand still. */
      const isNext = async (what: string): Promise<void> => {
        const { tray: open_, hand: on } = await page.evaluate(() => (window as Hooked).__areas!.zones()), said = await hand()
        await shot(`over-${kind}-${what.replace(/\W+/g, '-')}`)
        says(open_ === id && on === id && said !== '', `${id}: ${what} out of the tray of ${from}, its first station: the tray is of ${open_}, the hand is for ${on} and says: ${said || 'nothing'}`)
      }
      const lays = async (on: HeartId, make: (corner: number, turn: Turn) => AreaAct, order: (c: number) => number = () => 0): Promise<boolean> => {
        await rich()
        const i = await isle(), plots = i.areas.find((x) => x.id === on)!.site.squares ?? [0, 1, 2, 3, 4, 5]
        for (const c of Array.from({ length: W * H }, (_, k) => k).filter((k) => plots.includes(Math.floor(yOf(k) / 10) * 3 + Math.floor(xOf(k) / 10))).sort((p, q) => order(p) - order(q))) for (const turn of TURNS) if (tryAct(i, make(c, turn)).ok) return act(make(c, turn))
        return false
      }
      const pensOn = async (on: HeartId, order?: (c: number) => number): Promise<void> => { while ((await area(on)).site.pens.length < 3 && (await lays(on, (corner, turn) => ({ do: 'site', area: on, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } }), order)));  }
      /** What he holds is not for the zone he points at: one sentence says why, and a click does nothing. */
      const refuses = async (what: string, why: RegExp, c: number): Promise<void> => {
        const { a } = await now()
        await pan(c); await over(id, c)
        const said = await hand()
        await shot(`over-not-${kind}-${what.replace(/\W+/g, '-')}`)
        await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3)
        says(why.test(said) && !said.includes('/') && JSON.stringify(holds(await area(id))) === JSON.stringify(holds(a)), `${id}: ${what} out of ${from}, where it cannot go: the hand says "${said}"`)
        await drop()
      }
      /** Both have three animals. A net and a trail want a house of their own, and over a zone without it he is told so. */
      const readyOver = async (): Promise<void> => {
        await pensOn(from!)
        const c = (await now()).cells[0]!, has = async (tab: 'net' | 'loop'): Promise<boolean> => { const its = (a: Area): boolean => (tab === 'net' ? !!a.sky : !!heartOf(a).ride); return its(await area(from!)) && !its(await area(id)) }
        if (some === '' && (await has('net'))) { await home(); await tray('net'); await hold({ kind: 'mast' }); await step(0.3); await refuses('a mast', /^No net in .*\.$/, c) }
        if (some === '' && (await has('loop'))) { await home(); await takesTrail(); await refuses('a trail', /^No trail in .*\.$/, c) }
        await pensOn(id, (k) => -off(k))
        if (only('at the line')) await atLine()
        if (some === '') await finger()
      }
      /**
       * The pointer led over the line a metre at a time, with a pen of three squares by three and a yard of two by two in the hand, each of the four ways round: the zone changes with the pointer's own square, and what is drawn, what
       * is said, its price and the click are all of that one zone, wherever the thing itself reaches.
       */
      const atLine = async (): Promise<void> => {
        // New animals are for sale from when one of his own has a place, and some seconds after.
        const crate = (await isle()).crates[0]
        if (crate) { await lays(from!, (corner, turn) => ({ do: 'uncrate', area: from!, crate: crate.key, corner, turn }), (c) => off(c)); await step(20) }
        const zones = zonesOn(await isle()), mine = zones.find((z) => z.id === id)!.squares, his = zones.find((z) => z.id === from)!.squares, i = (await now()).i
        const cellIn = (z: HeartId, x: number, y: number): number => cellOf(Math.floor((x - areaSpec(z).x) / M), Math.floor((y - areaSpec(z).z) / M))
        for (const [what, t, side, list] of [['a pen of three by three', { kind: 'pen', species: 'gallimimus' }, sideOf({ species: 'gallimimus' }), 'animals'], ['a yard', { kind: 'building', what: 'yard' }, 2, 'build']] as const) {
          const make = (z: HeartId, corner: number, turn: Turn): AreaAct => (t.kind === 'pen' ? { do: 'site', area: z, action: { type: 'pen', species: t.species, corner, turn, fence: 'wire' } } : { do: 'site', area: z, action: { type: 'building', kind: t.what, corner, turn } })
          /** Where along the line it would stand on both sides of it, by most of the ways round. */
          const places = his.flatMap((p) => mine.filter((q) => Math.abs(colOf(p) - colOf(q)) + Math.abs(rowOf(p) - rowOf(q)) === 1).flatMap((q) => Array.from({ length: 10 }, (_, k) => {
            const ux = colOf(q) - colOf(p), uz = rowOf(q) - rowOf(p), x = ((colOf(p) + colOf(q)) / 2 + 0.5) * 240 + uz * (k * M - 108), z = ((rowOf(p) + rowOf(q)) / 2 + 0.5) * 240 + ux * (k * M - 108)
            const fits = ([[id, 1], [from!, -1]] as const).map(([zone, s]) => { const d = s * (side / 2) * M, c = cellIn(zone, x + ux * d - ((side - 1) / 2) * M, z + uz * d - ((side - 1) / 2) * M); return c < 0 ? 0 : TURNS.filter((turn) => tryAct(i, make(zone, c, turn)).ok).length })
            return { x, z, ux, uz, n: Math.min(fits[0]!, 1) * 100 + Math.min(fits[1]!, 1) * 10 + fits[0]! + fits[1]! }
          }))).sort((a, b) => b.n - a.n), at = places[0]
          if (!at) continue
          await home(); await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), { x: at.x - at.ux * 14, z: at.z - at.uz * 14, half: 150 }); await step(0.3)
          await tray(list)
          const tile = await page.evaluate((v) => [...document.querySelectorAll<HTMLElement>('.ar .tools [data-a="hold"]')].find((x) => x.dataset.v === v)?.innerText.replace(/\s+/g, ' ') ?? '', JSON.stringify(t))
          if (!(await hold(t))) { says(false, `${id}: ${what} at the line: no such tile in the tray of ${from}`); continue }
          await step(0.3)
          // A zone that is full says so on the tile, and pressed it goes with him to one that has room (309, the safari of seed 5 after its third pen: 32 of 32 "wrong").
          const { tray: went } = await page.evaluate(() => (window as Hooked).__areas!.zones())
          if (went !== from && /No room here/.test(tile)) { console.log(`      ${from}: ${what} at the line: "${tile}", and it went to ${went}`); await drop(); continue }
          let wrong = 0, seen = 0, clicked = 0, last = ''
          for (let r = 0; r < 4; r++) {
            for (const m of [-60, -24, -7, -1, 1, 7, 24, 60]) {
              const p = await page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [at.x + at.ux * m, at.z + at.uz * m])
              // Before a click till the best place is found, onto which the plan jumps: it is looked for a few thousandths of a second a picture (placeSeek.ts), and on a busy machine it came between the price read and the press ($21.8M said, $21.7M paid).
              // And as long as he stands who means that ground, also where it lies towards the card: what he only crosses on the way there is not asked (core/view/heldOver.ts, 2027-01-02).
              await page.mouse.move(p.x, p.y); await step(Math.abs(m) === 1 ? 1.5 : STANDS + 0.2)
              const { tray: open_, hand: on, does, priceM, drawn } = await page.evaluate(() => (window as Hooked).__areas!.zones()), said = await hand(), want = m < 0 ? from! : id, corner = does?.do === 'site' && 'corner' in does.action ? does.action.corner : null
              // What it says costs is what the click takes: the price stands in the first of its lines, behind the thing's name.
              const says_ = /\$([\d.]+)M/.exec(said.split(' / ')[0]!), right = on === want && open_ === from && (does === null || ('area' in does && does.area === want)) && (corner === null || drawn?.[0] === corner) && (priceM === null ? says_ === null : says_ !== null && Math.abs(Number(says_[1]) - priceM) < 0.051)
              seen++
              if (!right) { wrong++; last = `${m} m: the tray is of ${open_}, the hand is for ${on}, the click for ${does && 'area' in does ? does.area : 'nothing'}, drawn on ${drawn}, corner ${corner}, $${priceM}M, it says "${said}"` }
              if (args.includes('--tell') && priceM !== null) console.log(`        ${m} m, ${on}: the tile "${await words('.ar .tools .tile.on')}", the hand $${priceM.toFixed(1)}M`)
              if (Math.abs(m) !== 1 || priceM === null) continue
              const was = await isle(), many = (z: HeartId, of: Isle): number => { const a = of.areas.find((x) => x.id === z)!; return a.site.pens.length + a.site.buildings.length }
              await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3)
              const is = await isle(), other = want === id ? from! : id
              clicked++
              if (many(want, is) !== many(want, was) + 1 || many(other, is) !== many(other, was) || is.cashM > was.cashM - priceM + 0.01 + (wishes(is) > wishes(was) ? 1e3 : 0) || (wishes(is) === wishes(was) && Math.abs(was.cashM - is.cashM - priceM) > 0.01)) { wrong++; last = `${m} m: clicked, ${want} has ${many(want, was)} -> ${many(want, is)}, ${other} ${many(other, was)} -> ${many(other, is)}, $${(was.cashM - is.cashM).toFixed(2)}M paid of $${priceM.toFixed(2)}M` }
              await page.keyboard.press('KeyZ'); await step(0.3)
              await hold(t); await step(0.2)
              for (let k = 0; k < r; k++) { await page.keyboard.press('KeyR'); await step(0.1) }
            }
            await page.keyboard.press('KeyR'); await step(0.2)
          }
          if (wrong) await shot(`fails-line-${kind}-${t.kind}`)
          says(wrong === 0, `${id}: ${what} led over the line from ${from}, each way round: at ${seen} places the zone under the pointer has the drawing, the words and the price, and at ${clicked} clicks a metre before and a metre behind it the thing${wrong ? `; ${wrong} WRONG, the last at ${last}` : ''}`)
          await drop()
        }
        await home()
      }
      const wishes = (i: Isle): number => Object.values(i.wishes).reduce<number>((n, w) => n + (w ?? 0), 0)
      /** With a finger there is no pointer before the touch, and none after it. */
      const finger = async (): Promise<void> => {
        const { i, a, cells } = await now(), c = cells.find((k) => tryAct(i, { do: 'site', area: id, action: { type: 'building', kind: 'yard', corner: k, turn: 'south' } }).ok)
        if (c === undefined) return console.log(`      ${id}: a yard by a finger: the rules know no place for it here`)
        await home(); await tray('build'); await hold({ kind: 'building', what: 'yard' }); await step(0.3); await pan(c)
        const { x, y } = await spot(id, cellOf(xOf(c) + 1, yOf(c) + 1)), touch = await page.context().newCDPSession(page)
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await step(0.05)
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await step(0.3)
        await touch.detach()
        if ((await tells('a yard set down with a finger', a, '', await hand()))) await wasOver('a yard set down with a finger')
      }
      /** What stands there already, taken up by its card and set down here: an animal goes by road, a bench as it is, and a yard not at all. */
      const movesOver = async (): Promise<void> => {
        const there = from!, takes = async (x: number, z: number, sel: string): Promise<boolean> => {
          await drop(); await home()
          await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), { x: areaSpec(there).x + x, z: areaSpec(there).z + z, half: 90 }); await step(0.4)
          const shown = (): Promise<{ readonly x: number; readonly y: number } | null> => page.evaluate((q) => { const b = [...document.querySelectorAll<HTMLElement>(q)].find((e) => e.getBoundingClientRect().width > 0); b?.scrollIntoView({ block: 'nearest' }); const r = b?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null }, sel)
          // The middle of it, or beside that: a sign or a guest may stand before it.
          for (const [dx, dz] of [[0, 0], [16, 16], [-16, 16], [16, -16], [-16, -16]] as const) {
            const p = await page.evaluate(([a, b]) => (window as Hooked).__areas!.pageOf(a!, b!), [areaSpec(there).x + x + dx, areaSpec(there).z + z + dz])
            await page.mouse.move(p.x - 6, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.3); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.5)
            if (await shown()) break
          }
          const b = await shown()
          if (!b) return false
          await page.mouse.move(b.x - 9, b.y - 9); await page.mouse.move(b.x, b.y); await step(0.2); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3)
          return true
        }
        const mid = (corner: number, side: number): readonly [number, number] => [(xOf(corner) + side / 2) * M, (yOf(corner) + side / 2) * M]
        const goes_ = async (what: string, up: () => Promise<boolean>, make: (corner: number, turn: Turn) => AreaAct, side: number): Promise<void> => {
          if (!only(what)) return
          const { i, a, cells } = await now(), c = cells.find((k) => TURNS.some((turn) => tryAct(i, make(k, turn)).ok))
          if (c === undefined) return console.log(`      ${id}: ${what}: the rules know no place for it here`)
          if (!(await up())) { await shot(`fails-${kind}-${what.replace(/\W+/g, '-')}`); return says(false, `${id}: ${what}: no card with a button to move it`) }
          await rich(); stood = await isle(); acts = (await did()).length
          await pan(c)
          for (let r = 0; r < 4 && JSON.stringify(holds(await area(id))) === JSON.stringify(holds(a)); r++) { if (r > 0) { await page.keyboard.press('KeyR'); await step(0.2) } await click(id, cellOf(xOf(c) + (side >> 1), yOf(c) + (side >> 1))) }
          await shot(`over-${kind}-${what.replace(/\W+/g, '-')}`)
          const is = await isle(), out = areaAct(stood, (await did()).at(-1) ?? make(c, 'south')), gone = JSON.stringify(holds(is.areas.find((x) => x.id === there)!)) !== JSON.stringify(holds(stood.areas.find((x) => x.id === there)!))
          says(gone && out.ok && JSON.stringify(holds(is.areas.find((x) => x.id === id)!)) !== JSON.stringify(holds(a)), `${id}: ${what} from ${there}, $${(stood.cashM - is.cashM).toFixed(2)}M: ${gone ? 'it stands there no longer' : `it stands THERE still; the hand says: ${await hand()}`}`)
          await drop(); await page.keyboard.press('KeyZ'); await step(0.4)
          const again = await isle(), both = (i_: Isle): string => [there, id].map((z) => JSON.stringify(holds(i_.areas.find((x) => x.id === z)!))).join()
          says(both(again) === both(stood) && Math.abs(again.cashM - stood.cashM) < 0.01, `${id}: ${what} taken back with one Z, $${(again.cashM - is.cashM).toFixed(2)}M`)
        }
        const yard_ = some === '' && (await lays(there, (corner, turn) => ({ do: 'site', area: there, action: { type: 'building', kind: 'yard', corner, turn } })))
        await drop(); await page.evaluate((n) => (window as Hooked).__areas!.skip(n), MONTH_TICKS + 5); await step(0.5)
        const pen = (await area(there)).site.pens.at(-1)!
        await goes_('a pen moved over', () => takes(...mid(pen.corner, sideOf(pen)), '.run-animal [data-action="move"]'), (corner, turn) => ({ do: 'rehouse', area: id, from: there, pen: pen.id, corner, turn }), sideOf(pen))
        await lays(there, (corner) => ({ do: 'site', area: there, action: { type: 'decor', take: [], put: [{ kind: 'bench', spot: (yOf(corner) * 4 + 1) * SW + xOf(corner) * 4 + 1, turn: 'south', look: 0, ink: 0 }] } }))
        const bench = (await area(there)).site.decor?.findLast((p) => p.kind === 'bench')
        if (bench) { const m = middleOf(bench); await goes_('a bench moved over', () => takes(m.x, m.z, '.run-piece [data-action="move"]'), (corner, turn) => ({ do: 'replant', area: id, from: there, piece: bench.id, put: { kind: 'bench', spot: (yOf(corner) * 4 + 1) * SW + xOf(corner) * 4 + 1, turn, look: 0, ink: 0 } }), 1) }
        if (yard_) {
          const yard = (await area(there)).site.buildings.at(-1)!
          if (await takes(...mid(yard.corner, 2), '.ar [data-a="move"]')) await refuses('a yard that is moved', /^Must be inside .*\.$/, (await now()).cells[0]!)
          else says(false, `${id}: a yard moved over: no card with a button to move it`)
        }
      }
      const tells = async (what: string, was: Area, done: string, heard: string): Promise<boolean> => {
        const a = holds(await area(id)), b = holds(was), more = Object.keys(a).filter((k) => a[k]! > b[k]!)
        says(more.length > 0, `${id}: ${what}${more.length > 0 ? `, ${more.map((k) => `${k} ${b[k]} -> ${a[k]}`).join(', ')}${done}` : `; the hand said: ${heard || 'nothing'}`}`)
        return more.length > 0
      }
      /** One with a corner: pointed at where the rules would have it, up to three places, and clicked. */
      const sets = async (list: List, what: string, t: Tool, side: number, make: (corner: number, turn: Turn) => AreaAct): Promise<void> => {
        if (!only(what)) return
        await drop()
        const { i, a, cells } = await now(), at = cells.filter((c) => TURNS.some((turn) => tryAct(i, make(c, turn)).ok)).slice(0, 3)
        if (at.length === 0) return console.log(`      ${id}: ${what}: the rules know no place for it here`)
        await home(); await tray(list)
        if (!(await hold(t))) return says(false, `${id}: ${what}: no such tile in the tray (${(await words('.ar .tools .tile')).slice(0, 120)})`)
        let heard = ''
        for (const c of at) {
          if (args.includes('--tell')) { await over(id, cellOf(xOf(c) + (side >> 1), yOf(c) + (side >> 1))); console.log(`        ${what} over ${xOf(c)},${yOf(c)}: in the hand ${await words('.ar .tools .tile.on') || 'nothing'}, it says "${await hand()}", the page "${await words('.b-news p')}"`); await shot(`sets-${kind}-${what.replace(/\W+/g, '-')}-${c}`) }
          await pan(c)
          // As it lies in the hand, and turned with R where it does not go that way.
          const goes_ = async (): Promise<boolean> => { for (let r = 0; r < 4; r++) { await click(id, cellOf(xOf(c) + (side >> 1), yOf(c) + (side >> 1))); if (JSON.stringify(holds(await area(id))) !== JSON.stringify(holds(a))) return true; await page.keyboard.press('KeyR'); await step(0.2) } return false }
          if (await goes_()) break
          heard = await hand()
          if (c === at.at(-1)) { await shot(`fails-${kind}-${what.replace(/\W+/g, '-')}`); console.log(`      in the hand: ${await page.evaluate(() => document.querySelector<HTMLElement>('.ar .tools .tile.on')?.innerText ?? 'nothing')}; the page says: ${await words('.b-news p')}`) }
        }
        const after = await area(id), pen = after.site.pens.at(-1), reaches = pen && after.site.pens.length > a.site.pens.length ? `; a walk to it ${after.site.pathParent[penEnds(pen).front] === -2 ? 'NO' : 'yes'}, ${pen.tunnel ? `a tunnel ${isBelow(after.site, keepersAt(pen)) ? 'yes' : 'NO'}` : `a lane ${after.site.laneParent[penEnds(pen).back] === -2 ? 'no' : 'yes'}`}` : ''
        if (from) await shot(`over-${kind}-${what.replace(/\W+/g, '-')}`)
        if ((await tells(what, a, reaches, heard)) && from) await wasOver(what)
        // The whole zone again: what is drawn over it next would begin outside the window.
        await home()
      }
      if (from) await readyOver()
      await home()
      // One off the plane first: some seconds after one of his own has a place others are for sale (R421).
      const crate = (await isle()).crates[0]
      if (crate) { await sets('animals', `${crate.species} out of its crate`, { kind: 'crate', key: crate.key }, sideOf(crate), (corner, turn) => ({ do: 'uncrate', area: id, crate: crate.key, corner, turn })); await drop(); await step(20) }
      const pen = (species: SpeciesId): Promise<void> => sets('animals', `a pen for a ${species}`, { kind: 'pen', species }, sideOf({ species }), (corner, turn) => ({ do: 'site', area: id, action: { type: 'pen', species, corner, turn, fence: 'wire' } }))
      await sets('build', "a keepers' yard", { kind: 'building', what: 'yard' }, 2, (corner, turn) => ({ do: 'site', area: id, action: { type: 'building', kind: 'yard', corner, turn } }))
      await pen('gallimimus')
      await pen('triceratops')
      await sets('build', 'a viewing tower', { kind: 'tower' }, 1, (cell) => ({ do: 'site', area: id, action: { type: 'tower', id: stood.areas.find((x) => x.id === id)!.site.pens.find((p) => penEnds(p).front === cell)?.id ?? -1 } }))
      await sets('build', 'a station', { kind: 'building', what: 'station' }, 2, (corner, turn) => ({ do: 'site', area: id, action: { type: 'building', kind: 'station', corner, turn } }))
      await sets('build', 'a resort', { kind: 'resort' }, RESORT.side, (corner, turn) => ({ do: 'resort', area: id, corner, turn }))
      if (!(await area(id)).brood && !(from && (await area(from)).brood)) await sets('build', 'a nursery', { kind: 'nursery' }, NURSERY.side, (corner, turn) => ({ do: 'nursery', area: id, corner, turn }))
      if ((await area(id)).sky && (!from || (await area(from)).sky)) {
        await sets('net', 'a mast', { kind: 'mast' }, 1, (cell) => ({ do: 'mast', area: id, cell }))
        await sets('net', 'a lookout', { kind: 'lookout' }, NET.lookoutSide, (corner, turn) => ({ do: 'lookout', area: id, corner, turn }))
        if (!from && only('a pteranodon')) {
          await drop()
          const { a } = await now()
          await tray('net'); await press('.ar .tools [data-a="flyer"]'); await step(0.3); await thinks(); await press('.ar .tools [data-a="flyer"]'); await step(0.3)
          await tells('a pteranodon', a, '', await words('.ar .tools [data-a="flyer"]'))
        }
      }
      // A range drawn with the button down, one more piece to it, and a herd on it.
      const drags = async (what: string, t: Tool, make: (from: number, to: number) => AreaAct, more: (a: Area) => boolean, ends: (to: number) => boolean = () => true): Promise<void> => {
        if (!only(what)) return
        await drop()
        const { i, a, cells } = await now()
        let at: readonly [number, number] | null = null
        for (const [w, d] of [[7, 6], [5, 5], [4, 4], [3, 3]] as const) for (const c of cells) {
          if (at !== null || xOf(c) + w >= W || yOf(c) + d >= H) continue
          const to = cellOf(xOf(c) + w, yOf(c) + d), out_ = tryAct(i, make(c, to))
          if (out_.ok && ends(to) && more(out_.isle.areas.find((x) => x.id === id)!)) at = [c, to]
        }
        if (at === null) return console.log(`      ${id}: ${what}: the rules know no place for it here`)
        await tray('range')
        if (!(await hold(t))) return says(false, `${id}: ${what}: no such tile in the tray`)
        await pan(at[0], 230)
        const [p, q] = [await spot(id, at[0]), await spot(id, at[1])]
        await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2); await step(0.2); await page.mouse.move(q.x, q.y); await step(0.3)
        const heard = await hand()
        await page.mouse.up(); await step(0.3)
        if ((await tells(what, a, '', heard)) && from) await wasOver(what)
      }
      await drags('a range', { kind: 'range', id: null, give: false }, (from, to) => ({ do: 'range', area: id, range: null, from, to }), () => true)
      // Its far corner over the land of the zone beside it: what is not this one's is gone round (2026-12-29: it was refused whole).
      if (from) await drags('a range drawn out over the line', { kind: 'range', id: null, give: false }, (a, to) => ({ do: 'range', area: id, range: null, from: a, to }), () => true, (to) => { const its = areaUnder(first, { x: areaSpec(id).x + (xOf(to) + 0.5) * M, z: areaSpec(id).z + (yOf(to) + 0.5) * M })?.id; return its !== undefined && its !== id })
      const own = from ? undefined : (await area(id)).ranges.at(-1)
      if (own && only('a herd on it')) {
        const had = groundOf(await area(id), own.id)!.cells.length
        await drags('more of that range', { kind: 'range', id: own.id, give: false }, (from, to) => ({ do: 'range', area: id, range: own.id, from, to }), (a) => groundOf(a, own.id)!.cells.length > had)
        await drop()
        const { a } = await now(), lot = `.ar .tools [data-a="lot"][data-range="${own.id}"][data-kind="gallimimus"]`
        await tray('range'); await press(lot); await step(0.3)
        if (JSON.stringify(holds(await area(id))) === JSON.stringify(holds(a))) { await press(lot); await step(0.3) }
        await tells('a herd on it', a, '', await words(lot))
      }
      /** The card of a ride he has built, put away: from then on it is open for guests, which is an act of its own and none of what he does next. */
      const shutsRide = async (): Promise<void> => { await step(1.2); await page.evaluate(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-ride [data-action="x"]')) if (b.getBoundingClientRect().width > 0) b.click() }); await step(0.6) }
      /** With a ride begun he moves the map by its keys till the next zone lies in the middle, and back: it is in his hand still. */
      const looksOver = async (what: string, by: number): Promise<void> => {
        const at = (): Promise<{ readonly x: number; readonly z: number; readonly half: number }> => page.evaluate(() => (window as Hooked).__areas!.view()), from = await at(), i = await isle(), mine = cellOf(Math.min(W - 1, xOf(by) + 4), Math.min(H - 1, yOf(by) + 1))
        // What is in the hand says so only where the pointer is over his ground.
        const holds_ = async (when: string): Promise<string> => {
          await over(id, mine)
          const said = await hand()
          if (args.includes('--tell')) { console.log(`        ${when}: the hand says "${said}", on the shelf ${await words('.ar .tools [data-action="shelf"]')}, his tray is of ${await words('.ar .tools .tabs, .ar .head')}`); await shot(`over-${kind}-${what.replace(/\W+/g, '-')}-${when}`) }
          return said
        }, was = await holds_('begun')
        const far = (a: Area): number => { const s = areaSpec(a.id), q = a.site.squares ?? [0, 1, 2, 3, 4, 5]; return Math.min(...q.map((k) => Math.hypot(s.x + ((k % 3) + 0.5) * 240 - from.x, s.z + (Math.floor(k / 3) + 0.5) * 240 - from.z))) }
        const next = i.areas.filter((a) => a.id !== id).sort((a, b) => far(a) - far(b))[0]!, s = areaSpec(next.id), q = (next.site.squares ?? [0, 1, 2, 3, 4, 5]).map((k) => ({ x: s.x + ((k % 3) + 0.5) * 240, z: s.z + (Math.floor(k / 3) + 0.5) * 240 })).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0]!
        await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), { ...from, x: q.x, z: q.z }); await page.keyboard.press('KeyD'); await step(0.4)
        if (args.includes('--tell')) { console.log(`        there: on the shelf ${await words('.ar .tools [data-action="shelf"]')}`); await shot(`over-${kind}-${what.replace(/\W+/g, '-')}-there`) }
        await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), from); await step(0.4)
        const still = await holds_('back')
        says(was !== '' && still !== '', `${id}: ${what} begun, a look over at ${next.id} and back: ${was === '' ? 'nothing was in his hand before it' : still === '' ? 'out of his hand' : 'in his hand still'}`)
        if (still === '') { await tray('rides'); await press(`.ar .tools [data-action="shelf"][data-id="${what === 'a coaster' ? 'coaster:lay' : 'lay'}"]`); await step(0.4) }
      }
      // A gondola as a good scripted builder would hang it, post by post.
      if (only('a gondola')) {
        await drop()
        const { a } = await now(), park = { ...lent(a), cashM: 900 }
        const line = [1, 2, 3, 4, 5, 6].map((k) => goodLine(park, createRng(k), 60, 0)).find((l) => l !== null && l.type === 'line' && l.do === 'lay' && !l.ring && l.posts.every((p) => p.what !== 'mouth'))
        if (line?.type !== 'line' || line.do !== 'lay') console.log(`      ${id}: a gondola: a scripted builder hangs none here`)
        else {
          await home(); await tray('rides'); await press('.ar .tools [data-action="shelf"][data-id="lay"]'); await step(0.3)
          // He moves the map with it in his hand: it is there still.
          if (from) await see(line.posts[0]!.what === 'station' ? line.posts[0]!.corner : 0)
          for (const [k, p] of line.posts.entries()) {
            if (k > 0) { await press(`.ar [data-action="next"][data-next="${p.what === 'station' ? 'station' : p.what === 'mast' && p.high ? 'high' : 'low'}"]`); await step(0.2) }
            if (!from) await pan(p.what === 'station' ? p.corner : p.cell)
            await click(id, p.what === 'station' ? p.corner : p.cell)
            if (args.includes('--tell')) { console.log(`        post ${k + 1}, a ${p.what} on ${p.what === 'station' ? p.corner : p.cell}: ${await hand()}; ${JSON.stringify(await page.evaluate(() => (window as Hooked).__areas!.zones()))} ${JSON.stringify(await spot(id, p.what === 'station' ? p.corner : p.cell))}`); await shot(`post-${kind}-${k + 1}`) }
            if (from && k === 0) await isNext('a gondola')
            const then = line.posts[k + 1]
            if (from && then) await see(then.what === 'station' ? then.corner : then.cell)
            if (!from && k === 0 && p.what === 'station') await looksOver('a gondola', p.corner)
          }
          const heard = await hand()
          // With its last station the plan's card opens by itself: a click on its tile would put it away again. Its button is asked for by what it does, for "Buildings" begins with the same word.
          await step(0.8)
          const seen = await page.evaluate(() => { const b = document.querySelector<HTMLElement>('.run-ride [data-action="build"]'); return b !== null && b.getBoundingClientRect().width > 0 })
          await shot(`gondola-${kind}`)
          if (seen) await press('.run-ride [data-action="build"]'); else says(false, `${id}: a gondola's plan is whole and its card does not show`)
          await step(0.5)
          await tells(`a gondola of ${line.posts.length} posts`, a, '', heard)
          await shutsRide()
        }
      }
      // A coaster: its station, some track with the pointer led round before it, and home by itself.
      if (only('a coaster')) {
        await drop()
        const { i, a, cells } = await now()
        // Where a scripted builder would, a few times over, the station with the most open ground about it first: in the stables of seed 2 the first he thought of lay in a corner from which no track came home (far-faults 702).
        // He knows a zoo's rules alone: where the island says no (a hotel stands there, or it is a resort of one plot), a player is told so as well.
        const room = (corner: number): number => cells.filter((c) => a.site.kind[c] === KIND.free && Math.hypot(xOf(c) - xOf(corner), yOf(c) - yOf(corner)) < 9).length
        const builds = [5, 6, 7].flatMap((n) => { const laid = goodCoaster({ ...lent(a), cashM: 900 }, createRng(n), 90, 60); return laid?.type === 'coaster' && laid.do === 'lay' && tryAct(i, { do: 'site', area: id, action: laid }).ok ? [laid.station.corner] : [] }).filter((c, k, all) => all.indexOf(c) === k).sort((p, q) => room(q) - room(p))
        // And after them up to five of the hand's own (of two in the stables of seed 2 it took neither, 2026-12-31), as somebody finds one who tries here and there: of the builder's it takes one in twenty for a dead end, for it looks a short while only (coasterWay.ts comesHome; the stables of seed 2 on 330, the only one he thought of).
        const own_: number[] = [], rules = { ...lent(a), cashM: 900 }
        for (const { post } of builds.length ? [...stationSpots(rules)].sort((p, q) => room(q.post.corner) - room(p.post.corner)) : []) if (own_.length < 5 && !builds.includes(post.corner) && !own_.includes(post.corner) && comesHome(rules, { corner: post.corner, turn: post.turn, door: post.door, flip: false })) own_.push(post.corner)
        const places = [...builds, ...own_]
        if (!places.length) console.log(`      ${id}: a coaster: the rules know no place for one of a scripted builder's here`)
        // The island as it lies here, to be looked at afterwards.
        writeFileSync(join(out, `isle-${kind}.json`), JSON.stringify(i, (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v)))
        let heard = ''
        for (const corner of places) {
          await home(); await tray('rides'); await press('.ar .tools [data-action="shelf"][data-id="coaster:lay"]'); await step(0.3)
          if (from) await see(corner); else await pan(corner)
          // As one looks for a place: about there, and turned with R, till the hand no longer says that it does not go.
          let on = corner
          const refuses = async (): Promise<boolean> => { const said = await hand(); return said === '' || /no room|not ours|no train|does not go|cannot|in the way|needs flat|not your land|must be /i.test(said) }
          // Of this zone's own ground alone: two squares on lay the woods next door, and the coaster was built there, as it should be (2026-12-31).
          // Up to three squares about it: the hand takes the nearest place for a station and its side by itself, and R turns only its train (310: in the resort of seed 2, with a pen, a yard and guards, eight places of a hundred squares).
          const about = [-3, -2, -1, 0, 1, 2, 3].flatMap((dx) => [-3, -2, -1, 0, 1, 2, 3].map((dy) => [dx, dy] as const)).filter(([dx, dy]) => xOf(corner) + dx >= 0 && xOf(corner) + dx < W && yOf(corner) + dy >= 0 && yOf(corner) + dy < H && areaUnder(i, { x: areaSpec(id).x + (xOf(corner) + dx + 0.5) * M, z: areaSpec(id).z + (yOf(corner) + dy + 0.5) * M })?.id === id).sort(([a, b], [c, d]) => Math.hypot(a - 0.5, b - 0.5) - Math.hypot(c - 0.5, d - 0.5))
          look: for (const [dx, dy] of about) for (let r = 0; r < 2; r++) {
            on = cellOf(xOf(corner) + dx, yOf(corner) + dy)
            if (r > 0) { await page.keyboard.press('KeyR'); await step(0.2) } else await over(id, on)
            if (!(await refuses())) break look
          }
          const said = await hand()
          await click(id, on)
          console.log(`      its station, ${xOf(on) - xOf(corner)},${yOf(on) - yOf(corner)} from the builder's: "${said}", then "${await hand()}"`)
          if (!(await page.$('.ar .tools [data-action="co-up"]'))) { console.log('      no station was set there: another place'); await drop(); continue }
          if (from) { await isNext('a coaster'); await look(id, 230) }
          else if (/Finished|From \$/.test(await hand())) await looksOver('a coaster', on)
          // Led round over his own ground, where the hand takes a piece.
          const homes = '.ar [data-action="co-home"]', round = cells.map((c) => ({ c, d: Math.hypot(xOf(c) - xOf(on), yOf(c) - yOf(on)) })).filter(({ d }) => d > 3 && d < 9).slice(0, 40)
          for (const { c } of round) { if (await page.$(homes)) break; await over(id, c); if (/Finished|From \$/.test(await hand())) { await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) } }
          await press(homes); await step(0.6)
          // Boxed in, as in a small zone full of things: piece by piece back, as the hand says, till the track finds home (301, stables of seed 2).
          for (let back = 0; back < 12 && /cannot finish|dead end/i.test(await hand()); back++) { await page.mouse.down({ button: 'right' }); await step(0.05); await page.mouse.up({ button: 'right' }); await step(0.3); if (await page.$(homes)) { await press(homes); await step(0.6) } }
          heard = await hand()
          await shot(`coaster-${kind}`)
          if (!/cannot finish|dead end/i.test(heard)) break
          console.log(`      from ${xOf(corner)},${yOf(corner)} it finds no way home: another place`)
          await drop()
        }
        if (places.length) {
          await press('[data-action="co-yes"]'); await step(0.6)
          await tells('a coaster', a, '', heard)
          // The card of what he has built moves the map aside; shut again he has his own zone's trays, and not the next one's.
          await shutsRide()
          await tray('rides')
          const shelf = await words('.ar .tools [data-action="shelf"]'), rides = (await area(id)).site.coasters?.map((c) => c.name) ?? []
          says(rides.some((n) => n !== undefined && shelf.includes(n)), `${id}: a coaster built and its card shut: on the shelf of his trays lies ${shelf.slice(0, 120) || 'nothing'}`)
        }
      }
      for (const [piece, what] of [['trees', 'a tree'], ['bench', 'a bench'], ['fountain', 'a fountain'], ...(from ? [['statue', 'a statue'], ['hedge', 'a row of hedges']] as const : [])] as const) {
        if (!only(what)) continue
        await drop()
        // Of a row only the first square is asked to be free: at the edge of a zone the rest of it lies outside, and what is inside has to stand (309: none of it did).
        const { a, cells } = await now(), bare = cells.filter((c) => a.site.kind[c] === KIND.free && a.site.terrain[c] === 'open' && !a.ride?.includes(c)).slice(0, 3)
        await home(); await tray('garden')
        if (from && !(await page.$(`.ar .tools [data-action="shelf"][data-id="${piece}"]`))) { console.log(`      ${from}: ${what}: not in its tray yet`); continue }
        if (!(await press(`.ar .tools [data-action="shelf"][data-id="${piece}"]`))) { await shot(`fails-${kind}-${piece}`); says(false, `${id}: ${what}: no such tile in the tray, where there is ${(await words('.ar .tools')).slice(0, 160) || 'nothing'}`); continue }
        await step(0.3)
        for (const c of bare) {
          await pan(c)
          if (piece === 'hedge') { const p = await spot(id, c), q = await spot(id, cellOf(xOf(c), Math.min(H - 1, yOf(c) + 2))); await over(id, c); await page.mouse.down(); await step(0.1); await page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2); await step(0.2); await page.mouse.move(q.x, q.y); await step(0.3); await page.mouse.up(); await step(0.3) }
          else await click(id, c)
          if (holds(await area(id)).garden! > holds(a).garden!) break
        }
        if (from) await shot(`over-${kind}-${piece}`)
        // One that came with its animal is stood up beside it, for nothing, and nowhere else.
        if (from && piece === 'statue' && /^Must be inside /.test(await hand())) { console.log(`      ${from}: ${what}: it came with its animal, and stays: "${await hand()}"`); continue }
        if ((await tells(what, a, '', await hand())) && from) await wasOver(what)
      }
      // What he lays himself: a path pulled over four squares on from a walk, taken up again; and, where tunnels are offered (?tunnels=1), one dug to a pen by a click on it.
      if (!from && only('a path')) {
        await drop()
        const { a, cells } = await now(), free = (c: number): boolean => cells.includes(c) && a.site.kind[c] === KIND.free && a.site.terrain[c] === 'open' && !a.ride?.includes(c)
        // In one line: by their numbers a row went on from the zone's east end to its west end, and began outside the window (313, the landing: "$1.8M", and nothing lay there).
        const rows = [...a.site.kind.keys()].filter((c) => isPath(a.site.kind[c]!)).flatMap((c) => [1, -1, W, -W].map((d) => [1, 2, 3, 4].map((n) => c + d * n))).filter((r) => r.every(free) && Math.abs(xOf(r[3]!) - xOf(r[0]!)) <= 3), row = rows[0]
        if (!row) console.log(`      ${id}: a path: no four free squares lie on from a walk here`)
        else {
          const pull = async (): Promise<void> => { await pan(row[1]!); await over(id, row[0]!); await page.mouse.down(); await step(0.1); for (const c of row.slice(1)) { const q = await spot(id, c); await page.mouse.move(q.x, q.y, { steps: 3 }); await step(0.15) } }
          await home(); await tray('garden'); await press('.ar .tools [data-action="shelf"][data-id="path"]'); await step(0.3)
          await pull(); const heard = await hand(); await page.mouse.up(); await step(0.3)
          await tells('a path', a, '', heard)
          const laid = await area(id)
          await press('.ar .tools [data-action="shelf"][data-id="take"]'); await step(0.3)
          await pull(); const back = await hand(); await page.mouse.up(); await step(0.3)
          const left = holds(await area(id)).walk!
          says(left < holds(laid).walk!, `${id}: that path taken up again, ${holds(laid).walk} -> ${left}; the hand said: ${back}`)
        }
        const { a: b } = await now(), plain = b.site.pens.find((p) => !p.tunnel)
        if (plain && await page.$('.ar .tools [data-action="shelf"][data-id="tunnel"]')) {
          await press('.ar .tools [data-action="shelf"][data-id="tunnel"]'); await step(0.3)
          const on = plain.corner + W + 1
          // The view lies on the path he laid before, wherever the pen is.
          if (!from) await pan(on)
          await over(id, on); const heard = await hand(); await click(id, on)
          await tells('a tunnel to a pen', b, '', heard)
        }
      }
      await drop()
      if (wants('tools') && !from) await shot(`tools-${kind}`)
      if (from) { await movesOver(); continue }
      if (!wants('stands')) continue
      // With `stands` alone the things are set down by the rules, so that there is room left to move them to: that each can be laid by hand is what `tools` asks.
      if (!wants('tools') && args.includes('--fresh')) {
        const lay = async (make: (corner: number, turn: Turn) => AreaAct): Promise<void> => { const { i, cells } = await now(); for (const c of cells) for (const turn of TURNS) if (tryAct(i, make(c, turn)).ok) { await act(make(c, turn)); return } }
        const site = (action: Extract<AreaAct, { do: 'site' }>['action']): AreaAct => ({ do: 'site', area: id, action })
        for (const species of ['gallimimus', 'gallimimus', 'triceratops'] as const) await lay((corner, turn) => site({ type: 'pen', species, corner, turn, fence: 'wire' }))
        for (const kind_ of ['yard', 'station'] as const) await lay((corner, turn) => site({ type: 'building', kind: kind_, corner, turn }))
        await lay((corner, turn) => ({ do: 'resort', area: id, corner, turn }))
        if (!(await area(id)).brood) await lay((corner, turn) => ({ do: 'nursery', area: id, corner, turn }))
        if ((await area(id)).sky) { await lay((cell) => ({ do: 'mast', area: id, cell })); await lay((corner, turn) => ({ do: 'lookout', area: id, corner, turn })) }
        { const { i, cells } = await now(), at = cells.find((c) => xOf(c) + 5 < W && yOf(c) + 5 < H && tryAct(i, { do: 'range', area: id, range: null, from: c, to: cellOf(xOf(c) + 5, yOf(c) + 5) }).ok); if (at !== undefined) await act({ do: 'range', area: id, range: null, from: at, to: cellOf(xOf(at) + 5, yOf(at) + 5) }) }
        for (const build of [(p: ReturnType<typeof lent>) => [1, 2, 3, 4, 5, 6].map((k) => goodLine(p, createRng(k), 60, 0)).find((l) => l !== null), (p: ReturnType<typeof lent>) => goodCoaster(p, createRng(5), 90, 60)]) { const { a } = await now(), ride = build({ ...lent(a), cashM: 900 }); if (ride) await act(site(ride)) }
        const h = holds(await area(id))
        console.log(`      ${id}: set down by the rules: ${Object.entries(h).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join(', ')}`)
        await look(id, 230)
      }

      // ---------------------------------------------------------------- what stands: chosen with a click, moved, taken back, taken down, and what comes back for it
      const money = async (): Promise<number> => (await isle()).cashM
      /** A button of the card, pressed with the mouse as a hand does: what it says; null: there is none, or something lies over it. */
      const button = async (sel: string): Promise<string | null> => {
        // Brought into sight, and a picture drawn: the strip over what is cut off at the card's foot moves with the next one (bar/wholeLines.ts).
        await page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0)?.scrollIntoView({ block: 'nearest' }), sel); await step(0.05)
        const at = await page.evaluate((s) => {
          const b = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0)
          if (!b) return null
          const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2
          return { x, y, says: b.innerText.trim().replace(/\s*\n\s*/g, ' '), free: b.contains(document.elementFromPoint(x, y)) }
        }, sel)
        if (at === null) return null
        if (!at.free) { console.log(`      something lies over the button "${at.says}"`); return null }
        await page.mouse.move(at.x - 14, at.y - 14); await page.mouse.move(at.x, at.y); await step(0.2)
        await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.4)
        return at.says
      }
      const shows = (sel: string): Promise<boolean> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].some((e) => e.getBoundingClientRect().width > 0), sel)
      const CARD = '.ar .card, .run-animal, .run-ride, .run-piece'
      /** What each click opened that did not open the card looked for. */
      let opened: string[] = []
      /** Its card open, by a click on one of its cells. */
      const chosen = async (cells: readonly number[], sel: string): Promise<boolean> => {
        await drop()
        // The card of the last thing first: "is sold … Take it back" lies over the map until it is shut.
        await page.evaluate(() => { for (const b of document.querySelectorAll<HTMLElement>('[data-action="x"][aria-label="Close"], .ar [aria-label="Close"]')) if (b.getBoundingClientRect().width > 0) b.click() })
        await step(0.3)
        // Over each anew: a click that went by it may have taken the view elsewhere.
        opened = []
        for (const c of cells) {
          await pan(c); await click(id, c); await step(0.4)
          if (await shows(sel)) return true
          opened.push(`${xOf(c)},${yOf(c)}: ${(await words(CARD)).slice(0, 60) || 'nothing'}`)
        }
        // A yard behind a hotel: its ground is hidden, and he clicks what he sees of it, which is higher (310, the resort of seed 2: the hotel's card came up three times).
        for (const [dx, dy] of [[-24, -24], [-36, -14], [-12, -36], [0, -46], [24, -30]] as const) {
          await pan(cells[0]!)
          const p = await spot(id, cells[0]!)
          await page.mouse.move(p.x + dx - 6, p.y + dy - 3); await page.mouse.move(p.x + dx, p.y + dy); await step(0.3)
          await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.4)
          if (await shows(sel)) return true
        }
        return false
      }
      const under = (corner: number, side: number): readonly number[] => { const all = Array.from({ length: side * side }, (_, k) => cellOf(xOf(corner) + (k % side), yOf(corner) + Math.floor(k / side))), mid = cellOf(xOf(corner) + (side >> 1), yOf(corner) + (side >> 1)); return [mid, ...all.filter((c) => c !== mid)] }
      /** A thing with a corner taken up by its card's button and set down elsewhere in the zone, up to four places. */
      const moves = async (what: string, find: (a: Area) => { readonly corner: number; readonly turn: Turn; readonly side: number } | undefined, sel: string, make: (corner: number, turn: Turn) => AreaAct): Promise<void> => {
        if (some !== '' && !some.split(',').some((w) => what.includes(w))) return
        const { i, a, cells } = await now(), was = find(a)
        if (!was) return console.log(`      ${id}: ${what}: none stands here`)
        const far = (c: number): number => Math.max(Math.abs(xOf(c) - xOf(was.corner)), Math.abs(yOf(c) - yOf(was.corner))), at = cells.filter((c) => far(c) >= was.side && TURNS.some((turn) => tryAct(i, make(c, turn)).ok)).slice(0, 4)
        if (at.length === 0) return console.log(`      ${id}: ${what}: the rules know no other place for it here`)
        if (!(await chosen(under(was.corner, was.side), sel))) { await shot(`fails-${kind}-${what.replace(/\W+/g, '-')}`); return says(false, `${id}: ${what}: no card with a button to move it; clicked at ${opened.join('; ')}`) }
        const label = await button(sel)
        let heard = ''
        const all: string[] = []
        for (const c of at) for (let r = 0; r < 4; r++) {
          if (r === 0) await pan(c); else { await page.keyboard.press('KeyR'); await step(0.2) }
          // The ways to it are paid for with it: what the hand says before the click is what he goes by, and not the button's round sum.
          await over(id, cellOf(xOf(c) + (was.side >> 1), yOf(c) + (was.side >> 1)))
          heard = await hand()
          all.push(`${xOf(c)},${yOf(c)}: ${heard.slice(0, 50)}`)
          await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3)
          const is = find(await area(id)), paid = i.cashM - (await money())
          if (is && is.corner !== was.corner) return says(true, `${id}: ${what} ("${label}") from ${xOf(was.corner)},${yOf(was.corner)} to ${xOf(is.corner)},${yOf(is.corner)}, for $${paid.toFixed(2)}M; the hand had said: ${heard || 'nothing'}`)
        }
        // The island as it lay, to be asked again: tools of its own can put it into another page.
        writeFileSync(join(out, `fails-${kind}-${what.replace(/\W+/g, '-')}.json`), JSON.stringify(i, (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v)))
        await shot(`fails-${kind}-${what.replace(/\W+/g, '-')}`)
        says(false, `${id}: ${what} ("${label}"); the hand said, at each place and each way round: ${all.join('; ')}`)
      }
      /** Taken down or sold by its card's button, which may ask twice: that it is gone, and that what came back is what the button said. */
      const goes = async (what: string, find: (a: Area) => readonly number[] | undefined, sel: string): Promise<void> => {
        if (some !== '' && !some.split(',').some((w) => what.includes(w))) return
        const { i, a } = await now(), cells = find(a)
        if (!cells) return console.log(`      ${id}: ${what}: none stands here`)
        if (!(await chosen(cells, sel))) { await shot(`fails-${kind}-${what.replace(/\W+/g, '-')}`); return says(false, `${id}: ${what}: no card with that button; the page shows ${(await words(CARD)).slice(0, 160)}`) }
        // As it opens the card may move the view aside: it has to be there still when that is done.
        await step(1.2)
        if (!(await shows(sel))) { await shot(`shut-${kind}-${what.replace(/\W+/g, '-')}`); return says(false, `${id}: ${what}: its card opened and shut by itself; the view stands over ${await page.evaluate(() => { const g = (window as Hooked).__areas!, v = g.view(); return `${v.x.toFixed(0)},${v.z.toFixed(0)}` })}`) }
        // Pressed again where something came between the question and its answer (a wish paid out in the woods), and the purse counted from the last press.
        let label = '', had = i.cashM
        for (let k = 0; k < 4 && find(await area(id)) !== undefined; k++) {
          if (!(await shows(sel))) { console.log(`      ${id}: ${what}: after "${label}" its card was gone; the page said: ${await words('.b-news p')}`); await shot(`gone-${kind}-${what.replace(/\W+/g, '-')}`); if (!(await chosen(cells, sel))) break }
          if (k > 0) await thinks()
          had = await money(); label = (await button(sel)) ?? label
        }
        const back = (await money()) - had, told = /([+−-]?)\s*\$([\d.]+)(M|K)/i.exec(label), sum = told ? Number(told[2]) * (told[3] === 'K' ? 0.001 : 1) * (told[1] === '+' || told[1] === '' ? 1 : -1) : null
        const gone = find(await area(id)) === undefined, right = sum === null || Math.abs(Math.abs(back) - Math.abs(sum)) < 0.11
        if (!gone || !right) await shot(`fails-${kind}-${what.replace(/\W+/g, '-')}`)
        says(gone && right, `${id}: ${what} ("${label}"), ${gone ? 'gone' : 'it stands still'}, $${back.toFixed(2)}M came back${right ? '' : ', which is not what the button said'}${gone ? '' : `; the page says: ${await words('.b-news p')}`}`)
      }
      /**
       * By its card's "Move to another zone": the zones that take it are lit from over the whole island, Escape leaves it in its pen for nothing, and set down over there it is gone from here, for what the hand said and no less than
       * the button did. (It went into a crate at that press, and Escape left it there, until 327.)
       */
      const goesAway = async (pen: Area['site']['pens'][number] | undefined): Promise<void> => {
        const what = 'an animal moved to another zone', sel = '.run-animal [data-action="crate"]', card = async (): Promise<boolean> => { const there = await chosen(under(pen!.corner, sideOf(pen!)), sel); await step(1.2); return there && (await shows(sel)) }
        if (some !== '' && !some.split(',').some((w) => what.includes(w))) return
        const { i } = await now(), lives = async (zone: HeartId): Promise<number> => (await area(zone)).site.pens.length
        if (!pen) return console.log(`      ${id}: ${what}: none stands here`)
        const make = (zone: HeartId, corner: number, turn: Turn): AreaAct => ({ do: 'rehouse', area: zone, from: id, pen: pen.id, corner, turn })
        const to = i.areas.filter((o) => o.id !== id).flatMap((o) => { const c = Array.from({ length: W * H }, (_, k) => (k * 151 + 47) % (W * H)).find((k) => TURNS.some((turn) => tryAct(i, make(o.id, k, turn)).ok)); return c === undefined ? [] : [{ zone: o.id, c }] })[0]
        if (!to) return console.log(`      ${id}: ${what}: the rules know no place for it in any`)
        if (!(await card())) { await shot(`fails-${kind}-away`); return says(false, `${id}: ${what}: no card with that button; the page shows ${(await words(CARD)).slice(0, 160)}`) }
        const here = await lives(id), there = await lives(to.zone), had = await money(), label = await button(sel)
        await step(2)
        const lit = await words('.chip.here.far')
        await page.keyboard.press('Escape'); await step(2)
        says(lit !== '' && (await lives(id)) === here && (await money()) === had, `${id}: ${what} ("${label}"): lit are ${lit || 'none'}; and Escape leaves it in its pen, $${(had - (await money())).toFixed(2)}M paid`)
        if (!(await card())) { await shot(`fails-${kind}-away`); return says(false, `${id}: ${what}: after Escape no card with that button`) }
        await button(sel); await step(2)
        await page.evaluate((v) => (window as Hooked).__areas!.look(v as never), { x: areaSpec(to.zone).x + (xOf(to.c) + 0.5) * M, z: areaSpec(to.zone).z + (yOf(to.c) + 0.5) * M, half: 200 }); await step(0.3)
        const half = sideOf(pen) >> 1, on = cellOf(xOf(to.c) + half, yOf(to.c) + half), before = await money()
        let said = ''
        for (let r = 0; r < 4 && (await lives(to.zone)) === there; r++) { if (r > 0) { await page.keyboard.press('KeyR'); await step(0.2) } await over(to.zone, on); said = await hand(); await click(to.zone, on) }
        const paid = before - (await money()), sum = (t: string | null): number => { const n = /\$([\d.]+)(M|K)/.exec(t ?? ''); return n ? Number(n[1]) * (n[2] === 'K' ? 0.001 : 1) : NaN }, ok = (await lives(to.zone)) === there + 1 && (await lives(id)) === here - 1 && Math.abs(paid - sum(said)) < 0.06 && paid > sum(label) - 0.06
        if (!ok) await shot(`fails-${kind}-away`)
        says(ok, `${id}: ${what} ("${label}"), set down in ${to.zone}: here ${here} -> ${await lives(id)}, there ${there} -> ${await lives(to.zone)}, $${paid.toFixed(2)}M paid; the hand had said: ${said || 'nothing'}`)
      }
      const penOf = (n: number) => (a: Area) => { const p = a.site.pens[n]; return p && { corner: p.corner, turn: p.turn, side: sideOf(p), id: p.id } }
      const houseOf = (what: string) => (a: Area) => { const b = a.site.buildings.findLast((x) => x.kind === what); return b && { corner: b.corner, turn: b.turn, side: 2, id: b.id } }
      const resortOf = (a: Area) => a.resorts.findLast((r) => !r.given)
      const siteMove = (find: (a: Area) => { readonly id: number } | undefined, a: Area) => (corner: number, turn: Turn): AreaAct => ({ do: 'site', area: id, action: { type: 'move', id: find(a)!.id, corner, turn } })

      // Set down by hand and had back at once: the whole price comes back while the day lasts.
      const wasM = async (): Promise<{ readonly n: number; readonly cashM: number }> => { const { a, i } = await now(); return { n: a.site.buildings.length, cashM: i.cashM } }
      if (some === '' || 'taken back'.includes(some)) {
        const had = await wasM(), { i, cells } = await now(), c = cells.find((q) => TURNS.some((turn) => tryAct(i, { do: 'site', area: id, action: { type: 'building', kind: 'yard', corner: q, turn } }).ok))
        if (c === undefined) console.log(`      ${id}: a yard taken back: the rules know no place for one here`)
        else {
          await pan(c); await tray('build'); await hold({ kind: 'building', what: 'yard' }); await click(id, cellOf(xOf(c) + 1, yOf(c) + 1)); await drop()
          const set = houseOf('yard')(await area(id)), paid = had.cashM - (await money())
          if ((await area(id)).site.buildings.length === had.n) says(false, `${id}: a yard taken back: it could not be set down first`)
          else {
            const open_ = (await shows('.ar [data-a="takeBack"]')) || (await chosen(under(set!.corner, 2), '.ar [data-a="takeBack"]')), label = open_ ? await button('.ar [data-a="takeBack"]') : null, now_ = await area(id), cash = await money()
            says(label !== null && now_.site.buildings.length === had.n && Math.abs(cash - had.cashM) < 0.01, `${id}: a yard just set down for $${paid.toFixed(2)}M taken back ("${label ?? 'no such button'}"), $${(cash - had.cashM + paid).toFixed(2)}M came back`)
          }
        }
      }
      // A day later a card has its other buttons.
      await drop()
      await page.evaluate((n) => (window as Hooked).__areas!.skip(n), MONTH_TICKS + 5); await step(0.5)
      await look(id, 230)
      { const { i, a, cells } = await now()
        // The first that has another place at all: a full zone has none for most.
        const free = Math.max(0, a.site.pens.findIndex((p) => cells.some((c) => Math.max(Math.abs(xOf(c) - xOf(p.corner)), Math.abs(yOf(c) - yOf(p.corner))) >= sideOf(p) && TURNS.some((turn) => tryAct(i, { do: 'site', area: id, action: { type: 'move', id: p.id, corner: c, turn } }).ok))))
        await moves('a pen moved', penOf(free), '.run-animal [data-action="move"]', siteMove(penOf(free), a))
        await moves('a yard moved', houseOf('yard'), '.ar [data-a="move"]', siteMove(houseOf('yard'), a))
        await moves('a station moved', houseOf('station'), '.ar [data-a="move"]', siteMove(houseOf('station'), a))
        await moves('a resort moved', resortOf, '.ar [data-a="moveResort"]', (corner, turn) => ({ do: 'resort', area: id, corner, turn, moving: resortOf(a)!.id }))
        await moves('a nursery moved', (x) => (x.nursery ? { ...x.nursery, side: NURSERY.side } : undefined), '.ar [data-a="moveNursery"]', (corner, turn) => ({ do: 'nursery', area: id, corner, turn }))
        const deck = (x: Area) => { const l = x.sky?.lookouts.at(-1); return l && { corner: l.corner, turn: l.turn, side: NET.lookoutSide } }
        if (a.sky) await moves('a lookout moved', deck, '.ar [data-a="moveLookout"]', (corner, turn) => ({ do: 'lookout', area: id, corner, turn, moving: a.sky!.lookouts.at(-1)!.id }))
      }
      // One that was moved has its other buttons again a day later.
      await drop()
      await page.evaluate((n) => (window as Hooked).__areas!.skip(n), MONTH_TICKS + 5); await step(0.5)
      await look(id, 230)
      const { a: full } = await now(), gone = <T extends { readonly id: number }>(list: (a: Area) => readonly T[], one: T | undefined, cells: (t: T) => readonly number[]) => (a: Area): readonly number[] | undefined => { const t = one && list(a).find((x) => x.id === one.id); return t && cells(t) }
      const pens = (a: Area) => a.site.pens, whole = (p: Area['site']['pens'][number]): readonly number[] => under(p.corner, sideOf(p))
      await goes('an animal sold', gone(pens, full.site.pens.at(-1), whole), '.run-animal [data-action="sell"]')
      await goesAway(full.site.pens.at(-2))
      await goes('a station sent home', gone((a) => a.site.buildings, full.site.buildings.findLast((b) => b.kind === 'station'), (b) => under(b.corner, 2)), '.ar [data-a="guardsGo"]')
      await goes('a resort pulled down', gone((a) => a.resorts, resortOf(full), (r) => under(r.corner, r.side)), '.ar [data-a="pullDown"]')
      if (!full.brood?.young.length && !full.brood?.clutches.length) await goes('a nursery pulled down', (a) => (a.nursery ? under(a.nursery.corner, NURSERY.side) : undefined), '.ar [data-a="pullDown"]')
      if (full.sky) {
        await goes('a lookout pulled down', gone((a) => a.sky!.lookouts, full.sky.lookouts.at(-1), (l) => under(l.corner, NET.lookoutSide)), '.ar [data-a="pullDown"]')
        await goes('a mast taken down', (a) => { const m = full.sky!.masts.at(-1)!; return a.sky!.masts.includes(m) ? [m] : undefined }, '.ar [data-a="unmast"]')
      }
      await goes('a gondola sold', gone((a) => a.site.lines ?? [], full.site.lines?.at(-1), (l) => l.posts.filter((p) => p.what === 'station').flatMap((p) => under(p.what === 'station' ? p.corner : 0, 4))), '.run-ride [data-action="sell"]')
      await goes('a coaster sold', gone((a) => a.site.coasters ?? [], full.site.coasters?.at(-1), (l) => stationCells(l.station)), '.run-ride [data-action="sell"]')
      // Ground given back out of a range with the button down, and the whole of it taken down.
      const lot = full.ranges.at(-1)
      if (!lot) console.log(`      ${id}: ground of a range given back: there is no range`)
      else if (some === '' || some.split(',').some((w) => 'a range'.includes(w))) {
        const { i, a } = await now(), cells = groundOf(a, lot.id)!.cells, open_ = '.ar [data-a="give"]'
        // More than one square, for from a square to itself is a click and no drag.
        const cut = cells.flatMap((from) => cells.filter((to) => xOf(to) >= xOf(from) && yOf(to) >= yOf(from) && xOf(to) + yOf(to) > xOf(from) + yOf(from)).map((to) => [from, to] as const)).find(([from, to]) => { const t = tryAct(i, { do: 'range', area: id, range: lot.id, from, to, give: true }); return t.ok && t.isle.areas.find((x) => x.id === id)!.ranges.some((r) => r.id === lot.id) })
        if (!cut) console.log(`      ${id}: ground of a range given back: the rules let none go`)
        else if (!(await chosen(cells, open_))) says(false, `${id}: ground of a range given back: no card with that button; the page shows ${(await words(CARD)).slice(0, 160)}`)
        else {
          await button(open_)
          await pan(cut[0])
          const [p, q] = [await spot(id, cut[0]), await spot(id, cut[1])]
          await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2); await step(0.2); await page.mouse.move(q.x, q.y); await step(0.3)
          const heard = await hand()
          await page.mouse.up(); await step(0.3)
          const left = groundOf(await area(id), lot.id)?.cells.length ?? 0
          says(left > 0 && left < cells.length, `${id}: ground of a range given back, ${cells.length} -> ${left} squares, $${((await money()) - i.cashM).toFixed(2)}M; the hand said: ${heard || 'nothing'}`)
        }
        await goes('a range taken down', (a_) => (a_.ranges.some((r) => r.id === lot.id) ? groundOf(a_, lot.id)!.cells : undefined), '.ar [data-a="openUp"]')
      }

      // ---------------------------------------------------------------- the garden: every piece of its shelf set down, moved, and taken up again
      await drop(); await tray('garden')
      const shelf = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .tools [data-action="shelf"]')].map((b) => b.dataset.id ?? ''))
      // Without a piece in it nothing below would be asked, and the run would end as if all were well. (Where no animal lives yet the garden is not on offer.)
      if ((await area(id)).site.pens.length === 0) console.log(`      ${id}: the garden: no animal lives here yet`)
      else if (!shelf.some((k) => k in SCENERY)) { await shot(`fails-${kind}-garden`); says(false, `${id}: the garden's tray has no piece in it; there is ${(await words('.ar .tools')).slice(0, 160) || 'nothing'}`) }
      const on = async (s: Placed): Promise<{ x: number; y: number }> => { const m = middleOf(s); return page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [areaSpec(id).x + m.x, areaSpec(id).z + m.z]) }
      const clicks = async (s: Placed, half = 200): Promise<void> => { await pan(cellOf(sxOf(s.spot) >> 2, syOf(s.spot) >> 2), half); const p = await on(s); await page.mouse.move(p.x - 6, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.3); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) }
      // Shared out over the kinds of zone, two or three to each: all of it in one (--garden) takes half an hour more.
      for (const [q, piece] of shelf.filter((k): k is SceneryKind => k in SCENERY).entries()) {
        if (some === '' && !args.includes('--garden') && q % 8 !== KINDS.indexOf(kind) % 8) continue
        const what = `the garden's ${piece}`
        if (some !== '' && !some.split(',').some((w) => what.includes(w))) continue
        await drop()
        const { i, a } = await now(), had = new Set(a.site.decor?.map((p) => p.id)), of = piece === 'statue' ? { of: a.site.pens[0]?.id } : {}
        const fits = (s: number, take: readonly number[] = []): Placed | undefined => TURNS.map((turn) => ({ kind: piece, spot: s, turn })).find((p) => tryAct(i, { do: 'site', area: id, action: { type: 'decor', take, put: [{ ...p, look: 0, ink: 0, ...of }] } } as AreaAct).ok)
        const at: Placed[] = []
        for (let k = 0; k < SW * SH && at.length < 8; k++) { const s = (k * 1511 + 47) % (SW * SH), p = a.site.squares && !a.site.squares.includes(Math.floor(syOf(s) / (SH / 2)) * 3 + Math.floor(sxOf(s) / (SW / 3))) ? undefined : fits(s); if (p) at.push(p) }
        if (at.length === 0) { console.log(`      ${id}: ${what}: the rules know no place for it here`); continue }
        await tray('garden')
        if (!(await press(`.ar .tools [data-action="shelf"][data-id="${piece}"]`))) { says(false, `${id}: ${what}: no such tile in the tray`); continue }
        await step(0.3)
        const fresh = async () => (await area(id)).site.decor?.find((p) => p.kind === piece && !had.has(p.id))
        let laid: Awaited<ReturnType<typeof fresh>>, k = 0
        for (; k < at.length && !laid; k++) { await clicks(at[k]!); laid = await fresh() }
        if (!laid) { const heard = await hand(); await shot(`fails-${kind}-${piece}`); says(false, `${id}: ${what}; the hand said: ${heard || 'nothing'}`); continue }
        const paid = i.cashM - (await money())
        // From high up the plate of an animal may lie over it and take the click: he goes nearer. And one that stands close by takes it as well, till the garden's tray is open (a rack beside Tilly's head, island 3).
        const opens = async (s: Placed): Promise<void> => { for (const half of [200, 90, 45, 0]) { await drop(); if (half === 0) await tray('garden'); await clicks(s, half || 90); if ((await words('.run-piece [data-action="take"]')) !== '') return } }
        await opens(laid)
        const label = await button('.run-piece [data-action="move"]')
        // Set down again it is a piece with a new number.
        const elsewhere = async () => (await area(id)).site.decor?.find((x) => x.kind === piece && !had.has(x.id) && x.spot !== laid!.spot)
        for (const to of at.filter((p) => p.spot !== laid!.spot)) { if (label === null || (await elsewhere())) break; await clicks(to) }
        const moved = await elsewhere(), before = await money()
        await opens(moved ?? laid)
        const take = await button('.run-piece [data-action="take"]'), left = (await area(id)).site.decor?.some((x) => x.id === (moved ?? laid!).id) === true, back = (await money()) - before
        const ok = moved !== undefined && moved.spot !== laid.spot && !left
        if (!ok) await shot(`fails-${kind}-${piece}`)
        says(ok, `${id}: ${what}, set down for $${paid.toFixed(2)}M, ${label === null ? 'no button to move it' : moved && moved.spot !== laid.spot ? 'moved' : 'NOT moved'}, ${left ? `NOT taken up ("${take ?? 'no button'}")` : `taken up ("${take}"), $${back.toFixed(2)}M came back`}`)
      }
      await drop()
      await shot(`stands-${kind}`)
    }
  }
})
// An error of the page or of this tool ends the task early, and driveBuild has said so with a 1: until 2026-12-28 it was written over here, and a run that broke off read as if all were well.
const broke = process.exitCode === 1
if (asked === 0 && !broke) says(false, 'nothing was asked here: another island, or another kind of zone')
console.log(`${broke ? 'BROKE OFF: what comes after the last line was not asked' : failed === 0 ? 'all of it can be done by hand' : `${failed} FAIL`}; ${Math.round(performance.now() / 60_000)} minutes`)
process.exitCode = broke || failed > 0 ? 1 : 0

/** Each part a run of its own, so many beside one another. */
async function everyPart(): Promise<void> {
  const fresh = (what: string, kinds: string): string => `${what} --fresh --days=0 --seed=2 --kinds=${kinds}`, asked = flag('parts', '').split(',').filter(Boolean)
  const parts = [
    ...KINDS.map((k) => [`over-${k}`, fresh('over', k)] as const),
    ...KINDS.map((k) => [k, fresh('tools stands', k)] as const),
    ['answers', 'answers --days=14 --seed=5'], ['tower', 'tower --fresh --days=0 --seed=2'], ['cross', 'cross --seed=2 --days=22'], ...['signs', 'jeep', 'far'].map((p) => [p, `${p} --days=14 --seed=2`] as const), ['loop', 'loop --days=14 --seed=3'],
  ].filter(([name]) => asked.length === 0 || asked.some((p) => name!.startsWith(p))) as (readonly [string, string])[]
  if (process.env.DRIVE_NO_BUILD !== '1') await build({ root, logLevel: 'warn' })
  const reds: string[] = []
  let next = 0
  await Promise.all(Array.from({ length: Number(flag('at', '3')) }, async () => {
    for (let part = parts[next++]; part; part = parts[next++]) {
      const [name, line] = part, from = performance.now()
      const { code, text } = await new Promise<{ readonly code: number | null; readonly text: string }>((done) => {
        const p = spawn(process.execPath, [import.meta.filename, ...line.split(' '), ...args.filter((a) => /^--(tunnels|tell|garden)$/.test(a))], { env: { ...process.env, OUT: join(out, name), DRIVE_NO_BUILD: '1' } })
        let said = ''
        for (const o of [p.stdout, p.stderr]) o.on('data', (d) => { said += d; writeFileSync(join(out, `${name}.txt`), said) })
        p.on('close', (code) => done({ code, text: said }))
      })
      const bad = text.split('\n').filter((l) => /^FAILS|^BROKE|THE TOOL|timed out/.test(l))
      reds.push(...bad.map((l) => `${name}: ${l}`))
      console.log(`${code === 0 ? 'ok   ' : 'FAILS'} ${name}: ${text.split('\n').filter((l) => l.startsWith('ok')).length} asked and well, ${text.split('\n').filter((l) => l.startsWith('FAILS')).length} not, ${((performance.now() - from) / 60_000).toFixed(1)} minutes`)
      if (code !== 0) process.exitCode = 1
    }
  }))
  console.log(reds.length ? `\n${reds.join('\n')}` : 'all of it can be done by hand')
}
