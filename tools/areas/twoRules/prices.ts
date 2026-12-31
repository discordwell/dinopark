/** Rule 1 of tools/areas/twoRules.ts: the price said first is the price paid. */
import { leastNow } from '../../../src/core/frontback/least.ts'
import { leastOf, type Sought } from '../../../src/core/areas/leastOn.ts'
import { areaOf, type Isle } from '../../../src/core/areas/state.ts'
import { areaSpec, type HeartId } from '../../../src/core/data/areas.ts'
import { COASTER } from '../../../src/core/data/coaster.ts'
import { act } from '../../../src/core/frontback/actions.ts'
import { goodCoaster } from '../../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../../src/core/running/lineBuilders.ts'
import { createRng } from '../../../src/core/rng.ts'
import { groundOf, lent } from '../../../src/core/areas/site.ts'
import { rideGates, rideOn } from '../../../src/core/areas/ride.ts'
import { tryAct, type AreaAct } from '../../../src/core/areas/acts.ts'
import { KIND, N, cellOf, isPath, sideOf, xOf, yOf, type FbPark, type Turn } from '../../../src/core/frontback/park.ts'
import type { PartId } from '../../../src/core/frontback/view.ts'
import { choiceOf, costsIn } from '../../../src/core/frontback/serves.ts'
import { placesOf } from '../../../src/core/view/leastZoo.ts'
import type { Tool } from '../../../src/game/areas/areasUi.ts'
import type { Asked, Hooked } from './harness.ts'
import { LISTS, TIP, again, clear, differ, isleOf, keep, near, open, parkOf, press, pressIn, pricedIn, says$, saysPurse, stateOf, sumIn, text, type Priced } from './page.ts'

const M = 24
export const purse = ({ page }: Asked, m: number): Promise<void> => page.evaluate((cash) => { const w = window as Hooked; if (w.__areas) { const r = w.__areas.run() as { isle: Isle }; r.isle = { ...r.isle, cashM: cash } } else { const r = w.__run!.run() as { park: { cashM: number }; flowM: number }; r.park = { ...r.park, cashM: cash }; r.flowM = 0 } }, m)
/** What a goal paid that the last press met, as the offer to take it back says; 0 for none. */
const goalIn = async (page: Asked['page']): Promise<number> => Number(/paying back the \$([\d.]+)M/.exec(await text(page, '.ar .just'))?.[1] ?? 0)
/** As many pictures as he has in the second and a half in which he reads a list: what its things cost is worked out a few thousandths of a second in each. */
export async function reads({ page }: Asked): Promise<void> {
  for (let k = 0; k < 9; k++) await page.evaluate(() => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; for (let i = 0; i < 10; i++) g.step(0.017) })
}
/** The thing a tile of the island's lists is, as something to find the least for. */
export function soughtOf(t: Tool, id: HeartId): Sought | null {
  const stands = (corner: number, turn: Turn): AreaAct | null => (t.kind === 'pen' ? { do: 'site', area: id, action: { type: 'pen', species: t.species, corner, turn, fence: 'wire' } } : t.kind === 'building' ? { do: 'site', area: id, action: { type: 'building', kind: t.what, corner, turn } } : t.kind === 'resort' || t.kind === 'nursery' || t.kind === 'lookout' ? { do: t.kind, area: id, corner, turn } : null)
  const part = t.kind === 'pen' ? { pen: t.species } : t.kind === 'building' ? { building: true as const } : t.kind === 'resort' ? { resort: true as const } : t.kind === 'nursery' ? { nursery: true as const } : t.kind === 'lookout' ? { lookout: true as const } : null
  return part && { part, ignore: -1, act: (corner, turn) => stands(corner, turn)! }
}

/** What a tile says is held against the least there is. */
function judge({ row }: Asked, kind: string, t: Priced, least: number, cashM: number, fixed = false): void {
  const said = sumIn(t.price) ?? sumIn(t.says)!, from = /from/i.test(t.price) || /from \$/i.test(t.says)
  if (!near(t.price, least)) row(kind, t.name, said < least ? 'short' : 'dear', `says ${t.price}, the least is ${says$(least)}`)
  else row(kind, t.name, !fixed && !from ? 'short' : '', !fixed && !from ? `says ${t.price} and not "from"` : '')
  if (least > cashM + 1e-9) row(`${kind}, too dear`, t.name, saysPurse(t.says) ? '' : 'mute', `"${t.says}", he has ${says$(cashM)}`)
}

/** Whatever can be pressed for money on the card that is open: pressed, and what went held against what it says. `reopen`: the card again after a press. */
export async function buttons(asked: Asked, kind: string, within: string, reopen: () => Promise<boolean>): Promise<void> {
  const { page, step, row } = asked
  if (!(await reopen())) return
  const had = (await stateOf(page)).cashM
  // With next to nothing in hand: whatever is grey for money says what he has.
  await purse(asked, 0.1)
  await step(0.3)
  for (const b of await pricedIn(page, within)) if (b.grey) row(`${kind}, too dear`, b.name, saysPurse(b.says) ? '' : 'mute', `"${b.says}"`)
  await purse(asked, 900)
  await step(0.3)
  const all = (await pricedIn(page, within)).filter((b) => !b.grey)
  await keep(page)
  for (const b of all) {
    const before = await stateOf(page)
    if (!(await pressIn(asked, within, b.key))) continue
    await step(0.2)
    let now = await stateOf(page)
    if (now.cashM === before.cashM && now.ground === before.ground && !now.held) { await page.waitForTimeout(450); await step(0.1); await pressIn(asked, within, b.key); await step(0.2); now = await stateOf(page) }
    const paid = before.cashM - now.cashM
    if (Math.abs(paid) > 0.004) {
      const ok = near(b.price, Math.abs(paid)) || near(b.says, Math.abs(paid))
      row(kind, b.name, ok ? '' : Math.abs(paid) > sumIn(b.says)! ? 'short' : 'dear', ok ? '' : `"${b.says}", paid ${says$(paid)}`)
      if (paid > 0) await undone(asked, `${kind}, had back`, b.name, before)
    } else if (now.held && /viewHelp|hostShow/.test(b.key)) {
      // To one place it knows already: what stands over that place is what the button said.
      await step(1.2)
      const sign = await text(page, '.ar .chip.here.gold, .ar .tip')
      row(`${kind}, to its place`, b.name, near(sign, sumIn(b.says)!) ? '' : 'short', `"${b.says}", and there "${sign}"`)
    } else if (now.held) row(`${kind}, into the hand`, b.name, /from/i.test(b.says) ? '' : 'short', /from/i.test(b.says) ? '' : `"${b.says}" and more for its ways`)
    await clear(asked)
    await again(page)
    await step(0.2)
    if (!(await reopen())) break
  }
  await purse(asked, had)
}
/** What was just bought is offered back by a button, and one press gives all of it. */
export async function undone(asked: Asked, kind: string, what: string, before: Awaited<ReturnType<typeof stateOf>>): Promise<void> {
  const { page, step, row } = asked
  const BACK = '[data-a="takeBack"],[data-action="takeBack"],[data-action="back"],[data-do="takeBack"]', offered = (await text(page, BACK)) || null
  if (offered !== null) await press(asked, BACK)
  await step(0.3)
  const now = await stateOf(page), whole = Math.abs(now.cashM - before.cashM) < 0.004 && now.ground === before.ground
  row(kind, what, offered !== null && whole ? '' : 'kept', offered === null ? 'nothing offers it back' : whole ? '' : `"${offered}": ${says$(before.cashM - now.cashM)} not come back${now.ground === before.ground ? '' : `, the ground another: ${differ(before.ground, now.ground)}`}`)
}

/** A cell of a zone on the page. */
export const spot = (asked: Asked, id: HeartId, c: number, half = 0.5): Promise<{ x: number; y: number }> => asked.page.evaluate(([x, z]) => (window as Hooked).__areas!.pageOf(x!, z!), [areaSpec(id).x + (xOf(c) + half) * M, areaSpec(id).z + (yOf(c) + half) * M])
export async function clickAt(asked: Asked, p: { x: number; y: number }, button: 'left' | 'right' = 'left'): Promise<void> {
  await asked.page.mouse.move(p.x - 5, p.y - 3); await asked.page.mouse.move(p.x, p.y); await asked.step(0.2)
  await asked.page.mouse.down({ button }); await asked.step(0.1); await asked.page.mouse.up({ button }); await asked.step(0.2)
}
/** The view over a place of a zone, with no glide. */
export const over = async (asked: Asked, id: HeartId, c: number, half = 170): Promise<void> => {
  await asked.page.evaluate(([i, v]) => { const g = (window as Hooked).__areas!; g.enter(i as HeartId); g.look(v as never) }, [id, { x: areaSpec(id).x + (xOf(c) + 0.5) * M, z: areaSpec(id).z + (yOf(c) + 0.5) * M, half }] as const)
  await asked.step(0.3)
}

/** Of the two ways the better one lies in the hand (core/frontback/serves.ts, 24 months): it may be the dearer one, but never for no more guests. */
function twoWays(row: Asked['row'], what: string, ways: readonly { readonly on: boolean; readonly says: string }[]): void {
  const guests = (w: { readonly says: string }): number => Number(/[+−-]\d+/.exec(w.says.replace(/\$[\d.]+M/, ''))?.[0].replace('−', '-') ?? 0), on = ways.find((w) => w.on)!, other = ways.find((w) => !w.on)!
  row('hand, of two ways', what, sumIn(on.says)! > sumIn(other.says)! + 0.05 && guests(on) <= guests(other) ? 'dearer for nothing' : '', `holds "${on.says}" beside "${other.says}"`)
}

export async function islePrices(asked: Asked): Promise<void> {
  const { page, step, row, seed, only } = asked, wants = (k: string): boolean => !only || k.includes(only)
  const isle = await isleOf(page), zones = isle.areas.filter((a) => a.site.pens.length), first = zones[seed % zones.length]!, id = first.id, middle = first.site.pens[0]!.corner
  await over(asked, id, middle)

  if (wants('tile')) for (const list of ['animals', 'build', 'net', 'range', 'rides', 'garden'] as const) {
    await open(asked, LISTS[list])
    for (const m of [null, 0.1]) {
      if (m !== null) { await purse(asked, m); await step(0.4) }
      const cashM = (await stateOf(page)).cashM
      // The least takes a moment to be found, as it does for him.
      await (m === null ? reads(asked) : step(0.3))
      for (const t of await pricedIn(page, '.ar .tools')) {
        const d = JSON.parse(t.key) as { a?: string; v?: string; id?: string; in?: string }
        if (d.a === 'hold' && d.v && !d.in) {
          const tool = JSON.parse(d.v) as Tool, sought = soughtOf(tool, id), of = sought && leastOf(isle, id, sought), least = of ? leastNow(of) : null
          if (of && least === null) continue
          judge(asked, 'tile', t, least ?? sumIn(t.price)!, cashM, !of)
        } else if (d.id === 'coaster:lay') judge(asked, 'tile', t, COASTER.leastM, cashM)
        else if (list !== 'garden' && (sumIn(t.price) ?? 0) > cashM) row('tile, too dear', t.name, saysPurse(t.says) ? '' : 'mute', `"${t.says}", he has ${says$(cashM)}`)
      }
      if (m !== null) await purse(asked, isle.cashM)
    }
  }

  if (wants('hand')) {
    await purse(asked, 900)
    await keep(page)
    for (const [list, tool] of [['animals', { kind: 'pen', species: 'triceratops' }], ['animals', { kind: 'pen', species: 'stegosaurus' }], ['build', { kind: 'resort' }], ['build', { kind: 'building', what: 'yard' }], ['build', { kind: 'building', what: 'station' }]] as const) {
      const name = 'species' in tool ? tool.species : 'what' in tool ? tool.what : tool.kind
      await over(asked, id, middle)
      await open(asked, LISTS[list])
      const before = await stateOf(page)
      if (!(await press(asked, `.ar .tools [data-a="hold"][data-v='${JSON.stringify(tool)}']`))) continue
      let found = ''
      for (let k = 0; k < 20 && !found; k++) { await step(0.4); found = await text(page, '.ar .just .room') }
      // Where the place is in sight the button builds at the first press, and else it leads there and the sign does: what stood on the one that built is the promise.
      const here = await text(page, '.ar .just [data-a="buildBest"]')
      if (here || (await press(asked, '.ar .just [data-a="showRoom"]'))) {
        await step(here ? 0.2 : 1.4)
        const ways = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ar .just .ways button')].map((b) => ({ on: b.classList.contains('on'), says: b.innerText.replace(/\s+/g, ' ') })))
        if (ways.length > 1) { twoWays(row, name, ways) }
        const sign = here || (await text(page, '.ar .chip.here.gold'))
        await press(asked, here ? '.ar .just [data-a="buildBest"]' : '.ar .chip.here[data-a="buildHere"]')
        await step(0.4)
        // A goal that is met by the same press pays at once: the offer to take it back says how much that was.
        const now = await stateOf(page), paid = before.cashM - now.cashM + (await goalIn(page))
        row('hand, at its best place', name, paid < 0.01 ? 'unsaid' : near(sign, paid) ? '' : (sumIn(sign) ?? 0) < paid ? 'short' : 'dear', `"${sign}", paid ${says$(paid)}`)
        if (paid > 0.01) await undone(asked, 'hand, had back', name, before)
      }
      await clear(asked)
      await again(page)
      await step(0.2)
    }
    await purse(asked, isle.cashM)
  }

  if (wants('card')) {
    // One of everything that stands on his island, by the press on it that he would make.
    const all = isle.areas, one = <T>(of: (a: (typeof all)[number]) => readonly T[] | undefined): readonly [HeartId, T] | null => all.flatMap((a) => (of(a) ?? []).map((x) => [a.id, x] as const))[seed % Math.max(1, all.reduce((n, a) => n + (of(a)?.length ?? 0), 0))] ?? null
    const pen = one((a) => a.site.pens), wire = one((a) => a.site.pens.filter((p) => p.fence === 'wire')), yard = one((a) => a.site.buildings.filter((b) => b.kind === 'yard' || b.kind === 'station')), resort = one((a) => a.resorts.filter((r) => !r.given))
    const at = (corner: number, side: number): number => cellOf(xOf(corner) + (side >> 1), yOf(corner) + (side >> 1))
    for (const [what, zone, cell] of [
      ...(pen ? [['animal', pen[0], at(pen[1].corner, sideOf(pen[1]))] as const] : []), ...(wire && wire !== pen ? [['animal', wire[0], at(wire[1].corner, sideOf(wire[1]))] as const] : []),
      ...(yard ? [['house', yard[0], at(yard[1].corner, 2)] as const] : []), ...(resort ? [['hotel', resort[0], at(resort[1].corner, resort[1].side)] as const] : []),
    ]) {
      for (const leaf of what === 'animal' ? ['animal', 'pen'] : ['']) await buttons(asked, `card of ${what === 'house' ? 'a house' : what === 'hotel' ? 'a hotel' : 'an animal'}`, '.run-animal, .ar .card', async () => {
        await over(asked, zone, cell, 130)
        await clickAt(asked, await spot(asked, zone, cell))
        await step(0.4)
        if (leaf) await press(asked, `.run-animal [data-action="leaf"][data-of="${leaf}"]`)
        await step(0.2)
        return (await stateOf(page)).card !== ''
      })
    }
    await clear(asked)
  }

  if (wants('others')) {
    // The rest of what stands on his island and has a card, one of each.
    const of = <T>(what: string, all: readonly T[], cell: (x: T) => number): readonly (readonly [string, number])[] => (all.length ? [[what, cell(all[seed % all.length]!)]] : [])
    const kinds = new Map(isle.areas.flatMap((a) => [
      ...of('a field', a.ranges, (r) => { const { cells } = groundOf(a, r.id)!; return cells[Math.floor(cells.length / 2)]! }), ...of('the nursery', a.nursery ? [a.nursery] : [], (n) => cellOf(xOf(n.corner) + 1, yOf(n.corner) + 1)),
      ...of('a lookout', a.sky?.lookouts ?? [], (l) => l.corner), ...of('a mast', a.sky?.masts ?? [], (m) => m), ...of('the trail', a.ride ? [a.ride] : [], (r) => r[Math.floor(r.length / 2)]!),
      ...of('a coaster', a.site.coasters ?? [], (c) => c.station.corner), ...of('a gondola', a.site.lines ?? [], (l) => { const p = l.posts[0]!; return p.what === 'station' ? p.corner : p.cell }),
    ].map(([what, cell]) => [what, [a.id, cell]] as const)))
    for (const [what, [zone, cell]] of kinds) await buttons(asked, `card of ${what}`, '.ar .card, .run-ride', async () => {
      await over(asked, zone, cell, 130)
      await clickAt(asked, await spot(asked, zone, cell))
      await step(0.5)
      return (await stateOf(page)).card !== ''
    })
    await clear(asked)
  }

  if (wants('drawn')) await drawn(asked, isle)
}

/** What is drawn over the ground: the sum stands while he draws, it is what goes, and it can be had back. */
async function drawn(asked: Asked, isle: Isle): Promise<void> {
  const { page, step, row, seed } = asked, tip = (): Promise<string> => text(page, TIP)
  await purse(asked, 900)
  await keep(page)
  const list = (action: string): Promise<boolean> => press(asked, `.ar ${action}`)
  const end = async (): Promise<void> => { await clear(asked); await again(page); await step(0.2) }
  // A path of eight squares, pulled away from a walk over free ground.
  for (const a of isle.areas) {
    const free = (c: number): boolean => c >= 0 && a.site.kind[c] === KIND.free && a.site.terrain[c] === 'open' && tryAct({ ...isle, cashM: 900 }, { do: 'site', area: a.id, action: { type: 'walk', put: [c], take: [] } }).ok
    const start = Array.from({ length: N }, (_, c) => c).filter((c) => isPath(a.site.kind[c]!) && xOf(c) < 21 && [1, 2, 3, 4, 5, 6].every((k) => free(c + k)))[0]
    if (start === undefined) continue
    await over(asked, a.id, start + 3)
    await open(asked, LISTS.garden)
    if (!(await list('.tools [data-action="shelf"][data-id="path"]'))) break
    const before = await stateOf(page), from = await spot(asked, a.id, start), to = await spot(asked, a.id, start + 6)
    let said = ''
    await page.mouse.move(from.x, from.y); await step(0.2); await page.mouse.down()
    for (let k = 1; k <= 6; k++) { await page.mouse.move(from.x + ((to.x - from.x) * k) / 6, from.y + ((to.y - from.y) * k) / 6); await step(0.1); said = (await tip()) || said }
    const last = await tip()
    await page.mouse.up(); await step(0.3)
    const paid = before.cashM - (await stateOf(page)).cashM
    row('drawn: a path', a.id, paid < 0.01 ? 'hand' : sumIn(last) === null ? 'unsaid' : near(last, paid) ? '' : 'short', `"${last || said}", paid ${says$(paid)}`)
    if (paid > 0.01) await undone(asked, 'drawn: a path, had back', a.id, before)
    await end()
    break
  }
  // The trail: from his gate by one place home.
  for (const a of isle.areas) {
    const gates = rideGates(a)
    if (!gates || a.ride) continue
    const rich = { ...isle, cashM: 900 }, via = Array.from({ length: N }, (_, k) => (k * 137 + 61) % N).find((c) => { const one = rideOn(a, [gates.out], c), line = one && [gates.out, ...one], two = line && rideOn(a, line, gates.home); return !!two && line!.length > 9 && tryAct(rich, { do: 'ride', area: a.id, line: [...line!, ...two] }).ok })
    if (via === undefined) continue
    await over(asked, a.id, via, 230)
    await open(asked, LISTS.rides)
    await list(`.tools [data-v='{"kind":"loop"}']`)
    await step(1.2)
    await over(asked, a.id, via, 230)
    const before = await stateOf(page), p = await spot(asked, a.id, via)
    await page.mouse.move(p.x, p.y); await step(0.3)
    const pointed = await tip()
    row('drawn: a trail, while drawn', a.id, sumIn(pointed) === null ? 'unsaid' : '', `"${pointed}"`)
    await clickAt(asked, p)
    // The last square before the arch home, as whoever goes on square by square comes to it.
    const now = areaOf(await isleOf(page), a.id)!, held = rideOn(now, [gates.out], via)!, home = rideOn(now, [gates.out, ...held], gates.home)!, last = home.at(-2) ?? gates.home
    // Pressed again where it asks for it: what pays is the press after the one that brought it home.
    const isleWas = await isleOf(page)
    for (const c of [last, gates.home, gates.home]) {
      // The arch in the middle of the window, clear of the list at its foot.
      await page.evaluate(([x, z]) => (window as Hooked).__areas!.look({ x: x!, z: z!, half: 170 }), [areaSpec(a.id).x + (xOf(gates.home) + 0.5) * M, areaSpec(a.id).z + (yOf(gates.home) + 0.5) * M]); await step(0.2)
      const was = await stateOf(page), q = await spot(asked, a.id, c)
      await page.mouse.move(q.x, q.y); await step(0.3)
      const says = await tip()
      await clickAt(asked, q)
      // What it cost by the rules: a goal it met has paid at the same press.
      const ride = await page.evaluate(() => (window as Hooked).__areas!.acts().at(-1)), t = ride?.do === 'ride' && (await stateOf(page)).cashM !== was.cashM ? tryAct(isleWas, ride) : null, paid = t?.ok ? t.priceM : 0
      if (paid < 0.01) continue
      row('drawn: a trail', a.id, c === last ? 'unsaid' : sumIn(says) === null ? 'unsaid' : near(says, paid) ? '' : 'short', c === last ? `closed by itself a square before the arch, paid ${says$(paid)}` : `"${says}", paid ${says$(paid)}`)
      await undone(asked, 'drawn: a trail, had back', a.id, before)
      break
    }
    await end()
    break
  }
  // A coaster where a scripted builder would, brought home by its own button; and with no money for it.
  for (const a of isle.areas) {
    const laid = [seed, seed + 7, seed + 14].map((n) => goodCoaster({ ...lent(a), cashM: 900 }, createRng(n), 90, 60)).find((x) => x?.type === 'coaster' && x.do === 'lay' && tryAct({ ...isle, cashM: 900 }, { do: 'site', area: a.id, action: x }).ok)
    if (laid?.type !== 'coaster' || laid.do !== 'lay') continue
    const { corner } = laid.station
    await over(asked, a.id, corner, 230)
    await open(asked, LISTS.rides)
    if (!(await list('.tools [data-action="shelf"][data-id="coaster:lay"]'))) break
    await step(0.2)
    const before = await stateOf(page)
    await clickAt(asked, await spot(asked, a.id, corner))
    await step(1)
    const q = await spot(asked, a.id, laid.track[1]!.cell)
    await page.mouse.move(q.x, q.y)
    let pointed = ''
    // It looks for the way home while it draws, some thousandths of a second a picture: a few seconds of these pictures are one of his.
    for (let k = 0; k < 16 && !/Finished|Cannot finish/.test(pointed); k++) { await step(0.5); pointed = `${await tip()} ${await text(page, '.ar .tools')}` }
    await clickAt(asked, q); await step(1.5)
    if (!(await list('.tools [data-action="co-home"]'))) { await end(); continue }
    await step(1)
    const asks = await text(page, '.run-hand')
    if (!(await press(asked, '[data-action="co-yes"]'))) { await end(); continue }
    await step(0.6)
    // Where he points at a piece from which no way home is found there is no whole price to say, and that is said.
    const paid = before.cashM - (await stateOf(page)).cashM
    if (!/Cannot finish|Click beside a path/.test(pointed)) row('drawn: a coaster, whole price first', a.id, /Finished:? \$([\d.]+)M/.test(pointed) ? '' : 'unsaid', `"${pointed.slice(0, 160)}"`)
    row('drawn: a coaster', a.id, near(asks, paid) || near(asks.split('Build').at(-1)!, paid) ? '' : 'short', `"${asks}", paid ${says$(paid)}`)
    if (paid > 0.01) await undone(asked, 'drawn: a coaster, had back', a.id, before)
    await end()
    break
  }
  // A gondola, post by post.
  for (const a of isle.areas) {
    const laid = [1, 2, 3, 4].map((k) => goodLine({ ...lent(a), cashM: 900 }, createRng(seed + k), 60, 0)).find((l) => l?.type === 'line' && l.do === 'lay' && !l.ring && l.posts.every((p) => p.what !== 'mouth') && tryAct({ ...isle, cashM: 900 }, { do: 'site', area: a.id, action: l }).ok)
    if (laid?.type !== 'line' || laid.do !== 'lay') continue
    const cells = laid.posts.map((p) => (p.what === 'station' ? p.corner : p.cell)), mid = cells[cells.length >> 1]!
    await over(asked, a.id, mid, 250)
    await open(asked, LISTS.rides)
    if (!(await list('.tools [data-action="shelf"][data-id="lay"]'))) break
    const before = await stateOf(page)
    let said = ''
    for (const [k, p] of laid.posts.entries()) {
      if (k > 0) { await list(`[data-action="next"][data-next="${p.what === 'station' ? 'station' : p.what === 'mast' && p.high ? 'high' : 'low'}"]`); await step(0.2) }
      const q = await spot(asked, a.id, cells[k]!)
      await page.mouse.move(q.x, q.y); await step(0.2)
      said = (await tip()) || said
      await clickAt(asked, q)
    }
    await step(0.8)
    const [button] = (await pricedIn(page, '.run-ride')).filter((b) => /build/.test(b.key))
    if (button) {
      await pressIn(asked, '.run-ride', button.key); await step(0.4)
      const paid = before.cashM - (await stateOf(page)).cashM
      row('drawn: a gondola', a.id, sumIn(said) === null ? 'unsaid' : near(button.says, paid) ? '' : 'short', `"${said}", "${button.says}", paid ${says$(paid)}`)
      if (paid > 0.01) await undone(asked, 'drawn: a gondola, had back', a.id, before)
    }
    await end()
    break
  }
  // One tree, and a row of hedge.
  for (const [piece, what] of [['trees', 'a tree'], ['hedge', 'a row of hedge']] as const) {
    const a = isle.areas[0]!, open_ = (c: number): boolean => a.site.kind[c] === KIND.free && a.site.terrain[c] === 'open' && !a.site.decor?.length
    const c = Array.from({ length: N }, (_, x) => x).filter((x) => xOf(x) < 24 && [0, 1, 2, 3].every((k) => a.site.kind[x + k] === KIND.free && a.site.terrain[x + k] === 'open')).at(seed)
    if (c === undefined || (!open_(c) && a.site.kind[c] !== KIND.free)) continue
    await over(asked, a.id, c, 90)
    await open(asked, LISTS.garden)
    if (!(await list(`.tools [data-action="shelf"][data-id="${piece}"]`))) continue
    const before = await stateOf(page), from = await spot(asked, a.id, c), to = await spot(asked, a.id, c + 2)
    await page.mouse.move(from.x, from.y); await step(0.3)
    let last = await tip()
    await page.mouse.down()
    if (piece === 'hedge') for (let k = 1; k <= 4; k++) { await page.mouse.move(from.x + ((to.x - from.x) * k) / 4, from.y + ((to.y - from.y) * k) / 4); await step(0.1) }
    last = (await tip()) || last
    await page.mouse.up(); await step(0.3)
    const paid = before.cashM - (await stateOf(page)).cashM
    if (paid > 0.001) { row(`drawn: ${what}`, a.id, sumIn(last) === null ? 'unsaid' : near(last, paid) ? '' : 'short', `"${last}", paid ${says$(paid)}`); await undone(asked, `drawn: ${what}, had back`, a.id, before) }
    await end()
  }
  await purse(asked, isle.cashM)
}

// ---------------------------------------------------------------- the zoo by the gate

const cellOn = (asked: Asked, c: number): Promise<{ x: number; y: number } | null> => asked.page.evaluate((x) => (window as Hooked).__run!.screenAt(x), c)
export async function zooPrices(asked: Asked): Promise<void> {
  const { page, step, row, seed, only } = asked, wants = (k: string): boolean => !only || k.includes(only), park = await parkOf(page)
  if (wants('tile')) for (const sign of ['animals', 'houses', 'rides'] as const) {
    await open(asked, [sign, sign])
    for (const m of [null, 0.1]) {
      if (m !== null) { await purse(asked, m); await step(0.4) }
      const cashM = (await stateOf(page)).cashM
      await (m === null ? reads(asked) : step(0.3))
      for (const t of await pricedIn(page, '.fb-pal')) {
        const d = JSON.parse(t.key) as { action?: string; id?: string }, of = d.action === 'hold' ? placesOf(park, d.id as PartId) : null, least = of ? leastNow(of) : null
        if (of && least !== null) judge(asked, 'tile', t, least, cashM)
        else if (d.id === 'coaster:lay') judge(asked, 'tile', t, COASTER.leastM, cashM)
        else if (!of && (sumIn(t.price) ?? 0) > cashM) row('tile, too dear', t.name, saysPurse(t.says) ? '' : 'mute', `"${t.says}", he has ${says$(cashM)}`)
      }
      if (m !== null) await purse(asked, park.cashM)
    }
  }
  if (wants('hand')) {
    await purse(asked, 900)
    await keep(page)
    const rich: FbPark = { ...park, cashM: 900 }
    for (const species of ['triceratops', 'stegosaurus'] as const) {
      await open(asked, ['animals', 'animals'])
      const before = await stateOf(page)
      if (!(await press(asked, `.fb-pal [data-action="hold"][data-id="pen.${species}.wire"]`))) continue
      await step(0.6)
      // The gold square, or the first place the rules know.
      const at = await page.evaluate(() => (window as Hooked & { __gold?: number }).__gold ?? -1), of = placesOf(rich, `pen.${species}.wire`), corner = at >= 0 ? at : of?.corners('south').find((c) => act(rich, { type: 'pen', species, corner: c, turn: 'south', fence: 'wire' }).ok && choiceOf(true, (s) => costsIn(rich, { type: 'pen', species, corner: c, turn: 'south', fence: 'wire', ...s }, rich.nextId)).first !== null) ?? of?.corners('south')[0]
      if (corner === undefined) { await clear(asked); continue }
      const p = await cellOn(asked, cellOf(xOf(corner) + 1, yOf(corner) + 1))
      if (!p || p.x < 0 || p.y < 60 || p.x > 1280 || p.y > 700) { await clear(asked); continue }
      await page.mouse.move(p.x, p.y); await step(0.5)
      const says = await text(page, TIP), ways = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ways button')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => ({ on: b.classList.contains('on'), says: b.innerText.replace(/\s+/g, ' ') })))
      if (ways.length > 1) { twoWays(row, species, ways) }
      await clickAt(asked, p)
      const paid = before.cashM - (await stateOf(page)).cashM
      if (paid > 0.01) { row('hand, where it is held', species, sumIn(says) === null ? 'unsaid' : near(says, paid) ? '' : 'short', `"${says}", paid ${says$(paid)}`); await undone(asked, 'hand, had back', species, before) }
      await clear(asked)
      await again(page)
      await step(0.2)
    }
    await purse(asked, park.cashM)
  }
  if (wants('card')) {
    const pen = park.pens[seed % Math.max(1, park.pens.length)], house = park.buildings.filter((b) => b.kind === 'yard' || b.kind === 'station')[0]
    for (const [kind, c] of [...(pen ? [['card of an animal', cellOf(xOf(pen.corner) + 1, yOf(pen.corner) + 1)] as const] : []), ...(house ? [['card of a house', house.corner] as const] : [])]) for (const leaf of kind === 'card of an animal' ? ['animal', 'pen'] : ['']) await buttons(asked, kind, '.run-animal, .fb-card, .ar .card', async () => {
      const p = await cellOn(asked, c)
      if (!p) return false
      await clickAt(asked, p); await step(0.3)
      if (leaf) await press(asked, `.run-animal [data-action="leaf"][data-of="${leaf}"]`)
      await step(0.2)
      return (await stateOf(page)).card !== ''
    })
  }
}
