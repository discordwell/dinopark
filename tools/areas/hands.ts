/**
 * What the HAND on the page does, with the mouse and the keys, on an island of squares as a player has it. The scripted players lay by the rules alone and never through the page's hand: from 2026-12-27 to 28
 * no riding loop could be laid by hand, and no test and no table said so.
 *   OUT=shots node tools/areas/hands.ts [loop] [jeep] [tools [--fresh]] [--seed=1] [--days=14]      on a machine with a build (DRIVE_NO_BUILD=1)
 *   tools  every tool of every tray in one zone of each kind he has (--kinds=safari,aviary: of those alone; --only=gondola,coaster: those tools), money in hand: pointed at where the rules would have it, clicked, and looked for in the zone
 *   loop   his stables, the loop taken from its tray and drawn from his gate and home, and riders on it
 *   jeep   a safari's range fenced over the jeeps' gate, and a jeep of the yard that takes him round and home
 * A line for each: `ok` or `FAILS` with what the page said.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tryAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { nextLand } from '../../src/core/areas/landPlayers.ts'
import { atJeepGate } from '../../src/core/areas/range.ts'
import type { SpeciesId } from '../../src/contract/park.ts'
import { rideGates, rideOn } from '../../src/core/areas/ride.ts'
import { groundOf, lent } from '../../src/core/areas/site.ts'
import type { Area, Isle } from '../../src/core/areas/state.ts'
import { NET, NURSERY, RESORT, areaSpec, heartOf, kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { H, KIND, TURNS, W, cellOf, penEnds, sideOf, xOf, yOf, type Turn } from '../../src/core/frontback/park.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { Tool } from '../../src/game/areas/areasUi.ts'
import { driveBuild } from '../drive.ts'
import { openList, type List } from '../onBar.ts'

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

  if (wants('tools')) {
    const rich = (): Promise<void> => page.evaluate(() => { const r = (window as Hooked).__areas!.run() as unknown as { isle: Isle }; r.isle = { ...r.isle, cashM: 900 } })
    // --fresh: on a new island with one zone of each use bought and nothing on it yet; else on the scripted player's as it stands, where much is full.
    first = await open()
    if (args.includes('--fresh')) for (let n = 0; n < 7; n++) { await rich(); const next = nextLand(await isle(), 'squares'); if (next) await act(next.act) }
    first = await isle()
    console.log(`      the zones: ${first.areas.map((a) => a.id).join(' ')}`)
    /** How much of everything a zone has: what a click has set down shows in it. */
    const holds = (a: Area): Record<string, number> => ({
      pens: a.site.pens.length, houses: a.site.buildings.length, resorts: a.resorts.length, nursery: a.nursery ? 1 : 0, garden: a.site.decor?.length ?? 0, lines: a.site.lines?.length ?? 0, coasters: a.site.coasters?.length ?? 0,
      ranges: a.ranges.length, fenced: a.ranges.reduce((n, r) => n + groundOf(a, r.id)!.cells.length, 0), heads: a.ranges.reduce((n, r) => n + (r.prey?.n ?? 0) + (r.pack?.n ?? 0), 0), masts: a.sky?.masts.length ?? 0, lookouts: a.sky?.lookouts.length ?? 0, flyers: a.sky?.flyers.length ?? 0,
    })
    const press = (sel: string): Promise<boolean> => page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); if (b) { b.scrollIntoView({ block: 'nearest' }); b.click() } return b !== null }, sel)
    const hold = (t: Tool): Promise<boolean> => page.evaluate((v) => { const b = [...document.querySelectorAll<HTMLElement>('.ar .tools [data-a="hold"]')].find((x) => x.dataset.v === v); b?.click(); return b !== undefined }, JSON.stringify(t))
    const hand = (): Promise<string> => words('.ar .tip, .run-hand')
    /** What is in the hand put down; with nothing in it Escape would open the menu over everything. */
    const drop = async (): Promise<void> => { for (let i = 0; i < 3 && (await words('.ar .tools .tile.on, .ar .tip, .run-hand')) !== ''; i++) { await page.keyboard.press('Escape'); await step(0.3) } }
    const seen = new Set<string>(), some = flag('only', ''), only = (what: string): boolean => some === '' || some.split(',').some((w) => what.includes(w))
    for (const { id } of first.areas) {
      const kind = kindOf(id), asked = flag('kinds', '')
      if (seen.has(kind) || (asked !== '' && !asked.split(',').includes(kind))) continue
      seen.add(kind)
      /** The zone, its island with money in hand, and his cells of it in an order without a pattern. */
      const now = async (): Promise<{ readonly i: Isle; readonly a: Area; readonly cells: readonly number[] }> => {
        await rich()
        const i = await isle(), a = i.areas.find((x) => x.id === id)!, his = Array.from({ length: W * H }, (_, c) => c).filter((c) => (a.site.squares ?? [0, 1, 2, 3, 4, 5]).includes(Math.floor(yOf(c) / 10) * 3 + Math.floor(xOf(c) / 10)))
        return { i, a, cells: his.map((_, k) => his[(k * 151 + 47) % his.length]!) }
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
        await tray(list)
        if (!(await hold(t))) return says(false, `${id}: ${what}: no such tile in the tray (${(await words('.ar .tools .tile')).slice(0, 120)})`)
        let heard = ''
        for (const c of at) {
          await click(id, cellOf(xOf(c) + (side >> 1), yOf(c) + (side >> 1)))
          if (JSON.stringify(holds(await area(id))) !== JSON.stringify(holds(a))) break
          heard = await hand()
          if (c === at.at(-1)) { await shot(`fails-${kind}-${what.replace(/\W+/g, '-')}`); console.log(`      in the hand: ${await page.evaluate(() => document.querySelector<HTMLElement>('.ar .tools .tile.on')?.innerText ?? 'nothing')}; the page says: ${await words('.b-news p')}`) }
        }
        const after = await area(id), pen = after.site.pens.at(-1), reaches = pen && after.site.pens.length > a.site.pens.length ? `; a walk to it ${after.site.pathParent[penEnds(pen).front] === -2 ? 'NO' : 'yes'}, a lane ${after.site.laneParent[penEnds(pen).back] === -2 ? 'no' : 'yes'}` : ''
        await tells(what, a, reaches, heard)
      }
      await look(id, 230)
      // One off the plane first: some seconds after one of his own has a place others are for sale (R421).
      const crate = (await isle()).crates[0]
      if (crate) { await sets('animals', `${crate.species} out of its crate`, { kind: 'crate', key: crate.key }, sideOf(crate), (corner, turn) => ({ do: 'uncrate', area: id, crate: crate.key, corner, turn })); await drop(); await step(20) }
      const pen = (species: SpeciesId): Promise<void> => sets('animals', `a pen for a ${species}`, { kind: 'pen', species }, sideOf({ species }), (corner, turn) => ({ do: 'site', area: id, action: { type: 'pen', species, corner, turn, fence: 'wire' } }))
      await sets('build', "a keepers' yard", { kind: 'building', what: 'yard' }, 2, (corner, turn) => ({ do: 'site', area: id, action: { type: 'building', kind: 'yard', corner, turn } }))
      await pen('gallimimus')
      await pen('triceratops')
      await sets('build', 'a station', { kind: 'building', what: 'station' }, 2, (corner, turn) => ({ do: 'site', area: id, action: { type: 'building', kind: 'station', corner, turn } }))
      await sets('build', 'a resort', { kind: 'resort' }, RESORT.side, (corner, turn) => ({ do: 'resort', area: id, corner, turn }))
      if (!(await area(id)).brood) await sets('build', 'a nursery', { kind: 'nursery' }, NURSERY.side, (corner, turn) => ({ do: 'nursery', area: id, corner, turn }))
      if ((await area(id)).sky) {
        await sets('net', 'a mast', { kind: 'mast' }, 1, (cell) => ({ do: 'mast', area: id, cell }))
        await sets('net', 'a lookout', { kind: 'lookout' }, NET.lookoutSide, (corner, turn) => ({ do: 'lookout', area: id, corner, turn }))
        await drop()
        const { a } = await now()
        await tray('net'); await press('.ar .tools [data-a="flyer"]'); await step(0.3); await press('.ar .tools [data-a="flyer"]'); await step(0.3)
        await tells('a pteranodon', a, '', await words('.ar .tools [data-a="flyer"]'))
      }
      // A range drawn with the button down, one more piece to it, and a herd on it.
      const drags = async (what: string, t: Tool, make: (from: number, to: number) => AreaAct, more: (a: Area) => boolean): Promise<void> => {
        if (!only(what)) return
        await drop()
        const { i, a, cells } = await now()
        let at: readonly [number, number] | null = null
        for (const [w, d] of [[7, 6], [5, 5], [4, 4], [3, 3]] as const) for (const c of cells) {
          if (at !== null || xOf(c) + w >= W || yOf(c) + d >= H) continue
          const to = cellOf(xOf(c) + w, yOf(c) + d), out_ = tryAct(i, make(c, to))
          if (out_.ok && more(out_.isle.areas.find((x) => x.id === id)!)) at = [c, to]
        }
        if (at === null) return console.log(`      ${id}: ${what}: the rules know no place for it here`)
        await tray('range')
        if (!(await hold(t))) return says(false, `${id}: ${what}: no such tile in the tray`)
        const [p, q] = [await spot(id, at[0]), await spot(id, at[1])]
        await page.mouse.move(p.x - 5, p.y - 3); await page.mouse.move(p.x, p.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2); await step(0.2); await page.mouse.move(q.x, q.y); await step(0.3)
        const heard = await hand()
        await page.mouse.up(); await step(0.3)
        await tells(what, a, '', heard)
      }
      await drags('a range', { kind: 'range', id: null, give: false }, (from, to) => ({ do: 'range', area: id, range: null, from, to }), () => true)
      const own = (await area(id)).ranges.at(-1)
      if (own) {
        const had = groundOf(await area(id), own.id)!.cells.length
        await drags('more of that range', { kind: 'range', id: own.id, give: false }, (from, to) => ({ do: 'range', area: id, range: own.id, from, to }), (a) => groundOf(a, own.id)!.cells.length > had)
        await drop()
        const { a } = await now(), lot = `.ar .tools [data-a="lot"][data-range="${own.id}"][data-kind="gallimimus"]`
        await tray('range'); await press(lot); await step(0.3)
        if (JSON.stringify(holds(await area(id))) === JSON.stringify(holds(a))) { await press(lot); await step(0.3) }
        await tells('a herd on it', a, '', await words(lot))
      }
      // A gondola as a good scripted builder would hang it, post by post.
      if (only('a gondola')) {
        await drop()
        const { a } = await now(), park = { ...lent(a), cashM: 900 }
        const line = [1, 2, 3, 4, 5, 6].map((k) => goodLine(park, createRng(k), 60, 0)).find((l) => l !== null && l.type === 'line' && l.do === 'lay' && !l.ring && l.posts.every((p) => p.what !== 'mouth'))
        if (line?.type !== 'line' || line.do !== 'lay') console.log(`      ${id}: a gondola: a scripted builder hangs none here`)
        else {
          await tray('rides'); await press('.ar .tools [data-action="shelf"][data-id="lay"]'); await step(0.3)
          for (const [k, p] of line.posts.entries()) {
            if (k > 0) { await press(`.ar [data-action="next"][data-next="${p.what === 'station' ? 'station' : p.what === 'mast' && p.high ? 'high' : 'low'}"]`); await step(0.2) }
            await click(id, p.what === 'station' ? p.corner : p.cell)
          }
          const heard = await hand()
          await press('.ar .tools [data-action="shelf"][data-id="drawn"]'); await step(0.4)
          await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button')].find((b) => (b.textContent ?? '').startsWith('Build it'))?.click()); await step(0.5)
          await tells(`a gondola of ${line.posts.length} posts`, a, '', heard)
        }
      }
      // A coaster: its station, some track with the pointer led round before it, and home by itself.
      if (only('a coaster')) {
        await drop()
        const { a, cells } = await now(), laid = goodCoaster({ ...lent(a), cashM: 900 }, createRng(5), 90, 60)
        if (laid?.type !== 'coaster' || laid.do !== 'lay') console.log(`      ${id}: a coaster: a scripted builder lays none here`)
        else {
          await tray('rides'); await press('.ar .tools [data-action="shelf"][data-id="coaster:lay"]'); await step(0.3)
          const { corner, turn } = laid.station
          // As one looks for a place: about there, and turned with R, till the hand no longer says that it does not go.
          let on = corner
          const refuses = async (): Promise<boolean> => { const said = await words('.run-hand'); return said === '' || /no room|not ours|no train|does not go|cannot/i.test(said) }
          look: for (const [dx, dy] of [[0, 0], [1, 1], [1, 0], [0, 1], [2, 1], [-1, 0], [0, -1]] as const) for (let r = 0; r < 4; r++) {
            on = cellOf(xOf(corner) + dx, yOf(corner) + dy)
            if (r > 0) { await page.keyboard.press('KeyR'); await step(0.2) } else await over(id, on)
            if (!(await refuses())) break look
          }
          await click(id, on)
          console.log(`      its station: ${await hand()}`)
          // Led round over his own ground, where the hand takes a piece.
          const homes = '.ar [data-action="co-home"]', round = cells.map((c) => ({ c, d: Math.hypot(xOf(c) - xOf(on), yOf(c) - yOf(on)) })).filter(({ d }) => d > 3 && d < 9).slice(0, 40)
          for (const { c } of round) { if (await page.$(homes)) break; await over(id, c); if (/so far/i.test(await hand())) { await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) } }
          await press(homes); await step(0.6)
          const heard = await hand()
          await shot(`coaster-${kind}`)
          await press('[data-action="co-yes"]'); await step(0.6)
          await tells('a coaster', a, '', heard)
        }
      }
      for (const [piece, what] of [['trees', 'a tree'], ['bench', 'a bench'], ['fountain', 'a fountain']] as const) {
        if (!only(what)) continue
        await drop()
        const { a, cells } = await now(), bare = cells.filter((c) => a.site.kind[c] === KIND.free && a.site.terrain[c] === 'open' && !a.ride?.includes(c)).slice(0, 3)
        await tray('garden')
        if (!(await press(`.ar .tools [data-action="shelf"][data-id="${piece}"]`))) { says(false, `${id}: ${what}: no such tile in the tray`); continue }
        await step(0.3)
        for (const c of bare) { await click(id, c); if (holds(await area(id)).garden! > holds(a).garden!) break }
        await tells(what, a, '', await hand())
      }
      await drop()
      await shot(`tools-${kind}`)
    }
  }
})
console.log(failed === 0 ? 'all of it can be done by hand' : `${failed} FAIL`)
process.exitCode = failed === 0 ? 0 : 1
