/**
 * Frank lost $0.7M a month, three stars and fed; no window said why, and $5.0M for fences did not help (e 14 to 49 of the fourth jobs, 2026-12-30). His kind stands in the resort as well, where it
 * draws less for him.
 */
import { beforeAll, expect, it } from 'vitest'
import { tryAct } from './acts.ts'
import { eachBrings, losesMoney, readWithout, type Holding } from './eachBrings.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { comesTo } from './whyFew.ts'
import { helpsWith, hurtBy, lostBy, type Helps } from './whyLoses.ts'
import { landingZoo } from './zoo.ts'
import { untilSeen, withKind } from '../testing/isleWith.ts'

const helps = (isle: Isle, b: Parameters<typeof helpsWith>[1]): Helps | null => { const steps = helpsWith(isle, b); for (;;) { const s = steps.next(); if (s.done) return s.value } }
const animalOf = (isle: Isle, t: Pick<Holding, 'area' | 'id'>) => areaOf(isle, t.area)?.site.pens.find((p) => p.id === t.id)
/** One that loses money above all because its kind stands in another zone as well, and the one there it takes them from. */
const twiceThere = (isle: Isle) => eachBrings(isle).filter(losesMoney).flatMap((b) => { const [why] = b.kind === 'pen' ? lostBy(isle, b) : [], other = why?.why === 'kind' && why.whom && why.whom.area !== b.area ? animalOf(isle, why.whom) : undefined; return other ? [{ isle, b, other }] : [] })[0]
/** What stands on an island with riders fewer for its standing there, and how many. */
const overTrail = (isle: Isle): readonly { readonly b: Holding; readonly fewer: number }[] => eachBrings(isle).flatMap((b) => { const now = readIsle(isle).areas.find((a) => a.area.id === b.area)!, then = now.ride ? readWithout(isle, b)?.areas.find((a) => a.area.id === b.area) : undefined, fewer = then ? then.riders - now.riders : 0; return fewer > 0.5 ? [{ b, fewer }] : [] })
const isles: Isle[] = []
// Island after island till there is enough to ask. It begins where that was found last, which spares the time and no more (2027-01-01).
beforeAll(() => {
  const enough = (): boolean => isles.flatMap((i) => eachBrings(i).filter((b) => losesMoney(b) && (b.kind === 'pen' || b.kind === 'resort'))).length > 7 && isles.some(twiceThere) && isles.some((i) => i.areas.some((a) => a.resorts.some((r) => !r.given && hurtBy(i, { area: a.id, kind: 'resort', id: r.id })))) && isles.some((i) => eachBrings(i).some((b) => losesMoney(b) && b.kind === 'station')) && isles.some((i) => overTrail(i).length > 0)
  untilSeen(20, (n) => isles.push(playIsle(n, landingZoo(n), 'squares', n % 3 ? 11 : 22, { keepers: 'tunnel' }).isle), enough, 'eight animals and hotels that lose money, one of them to another of its kind, a hotel whose sale hurts an animal, a station that loses money, and something across a riding trail')
}, 600_000)

it('says of one whose kind stands elsewhere too whom it takes guests from, and what brings more than selling it', () => {
  const { isle, b, other } = isles.map(twiceThere).find((t) => t !== undefined)!, its = animalOf(isle, b)!
  expect(other.species).toBe(its.species)
  expect(other.name).not.toBe(its.name)
  const h = helps(isle, b)!
  expect(h.netM).toBeGreaterThanOrEqual(-b.leavesM)
}, 60_000)

it('has a reason for every animal and hotel that loses money, and what it says helps brings what it says, for a field and a station too', () => {
  let n = 0, helped = 0
  const others = new Set<string>()
  for (const isle of isles) for (const b of eachBrings(isle).filter(losesMoney)) {
    if (b.kind === 'net' || b.kind === 'loop' || b.kind === 'ride') continue
    const why = lostBy(isle, b), h = helps(isle, b)
    // "Too few animals" stood at a field, and "Safety 6/10" at a station that cost $0.9M a month, with nothing to press (2026-12-31).
    if (b.kind === 'pen' || b.kind === 'resort') { n++; expect(why.length, `${b.kind} ${b.id} in ${b.area}`).toBeGreaterThan(0) } else { others.add(b.kind); expect(h, `${b.kind} ${b.id} in ${b.area}`).not.toBeNull() }
    expect(why.map((l) => l.guests)).toEqual(why.map((l) => l.guests).sort((p, q) => q - p))
    if (!h) { expect(why[0]!.why).toBe('hungry'); continue }
    helped++
    const t = tryAct({ ...isle, cashM: LENT_M }, h.act)
    if (!t.ok) throw new Error(`${h.how} ${b.id}: ${t.refusal.code}`)
    expect(t.netM).toBeCloseTo(h.netM, 9)
    expect(t.priceM).toBeCloseTo(h.priceM, 9)
    // A sale is told for every loss that is written as one, anything else from $0.1M on.
    expect(h.netM).toBeGreaterThan(h.how === 'sell' ? 0 : 0.09)
  }
  expect(n).toBeGreaterThan(5)
  expect(helped).toBeGreaterThan(4)
  expect(others).toContain('station')
}, 120_000)

// Island 12, 2027-01-01: a gallimimus lost $0.39M a month, its walks crossed the riding trail nine times, and no reason was found.
it('says of what stands across a riding trail how many fewer ride', () => {
  for (const isle of isles) for (const { b, fewer } of overTrail(isle)) {
    const its = readIsle(isle).areas.find((a) => a.area.id === b.area)!, then = readWithout(isle, b)!
    if (readIsle(isle).heldBy !== 'wanted' && then.heldBy === readIsle(isle).heldBy) continue
    expect(lostBy(isle, b).find((l) => l.why === 'trail')?.guests, `${b.kind} ${b.id} in ${b.area}`).toBeCloseTo(fewer * then.areas.find((a) => a.area.id === b.area)!.comfort * then.areas.find((a) => a.area.id === b.area)!.road, 6)
    expect(its.ride!.crossings).toBeGreaterThan(0)
  }
})

// Island 7, 2027-01-01: a net lost $0.93M a month, three of its four lookouts had no path to them, and its row said nothing.
it('says of a net which of its lookouts nobody comes for, and that one is to be sold', () => {
  const { isle, id } = withKind(isles[0]!, 'aviary'), at = areaOf(isle, id)!, net: Holding = { area: id, kind: 'net', id: 0 }
  // One that no path comes to, on any ground that is free.
  const lone: Isle = { ...isle, cashM: LENT_M, areas: isle.areas.map((a) => (a !== at ? a : { ...a, sky: { ...a.sky!, lookouts: [...a.sky!.lookouts, { id: 9001, corner: 0, turn: 'north' as const }] } })) }
  expect(lostBy(lone, net).map((l) => l.why)).toContain('idle')
  expect(helps(lone, net)?.act).toMatchObject({ do: 'pullDown', resort: 9001 })
})

// The fifth jobs, 2026-12-30 (e 38): a hotel was sold for "+$0.4M a month", which was true, and an animal beside it lost 74% of its guests, of which nothing was said.
it('names the animal a hotel\'s sale takes most guests from, and by how much', () => {
  let named = 0
  for (const isle of isles) {
    for (const a of isle.areas) for (const h of a.resorts.filter((r) => !r.given)) {
      const hurt = hurtBy(isle, { area: a.id, kind: 'resort', id: h.id }), out = tryAct(isle, { do: 'pullDown', area: a.id, resort: h.id })
      if (!out.ok || !hurt) continue
      named++
      const share = out.before.areas.flatMap((x) => x.pens.map((p) => { const b = out.after.areas.find((y) => y.area.id === x.area.id)!, q = b.pens.find((o) => o.pen === p.pen)!; return { name: x.area.site.pens.find((o) => o.id === p.pen)!.name, less: 1 - comesTo(out.after, b, q) / comesTo(out.before, x, p) } })).filter((x) => x.less > 0).sort((x, y) => y.less - x.less)[0]!
      expect(share.name).toBe(hurt.name)
      expect(hurt.share).toBeCloseTo(share.less, 6)
    }
  }
  expect(named).toBeGreaterThan(0)
})
