/**
 * A new pair. The rules put two of a kind together by themselves as soon as they see each other where there is a nursery (hatchery.ts readBrood); here is looked for which two of his would, what has to be
 * done for it and for how much: a nursery by two that see each other already, one of them moved, both, or one bought. On 2026-12-29 a player who wanted a second pair found no button for one, paid for a
 * crate, and was told by the seventh place he tried that the two have to see each other; for the two he had chosen there was no such place.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, type HeartId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { foodSteps } from '../frontback/facing.ts'
import { TURNS, endsOf, penById, sideOf, squareCells, type FbPen, type Turn } from '../frontback/park.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { forSale, isFamily, ownedOf, type Owned } from './bred.ts'
import { fitCorners, partSide } from './fits.ts'
import { huntersOf, mayPair, roomLacks, watcherOf } from './hatchery.ts'
import { bestOf, findPlace, laying, type InHand, type Makes } from './places.ts'
import { readIsle } from './reading.ts'
import { screens, sees } from './sight.ts'
import { LENT_M, lent } from './site.ts'
import { areaOf, type Area, type Isle } from './state.ts'

/** Who is set down: one of his, or the one of a kind that is for sale. */
export type Goes = Owned | { readonly buys: SpeciesId }
export interface NewPair {
  /** The two, whoever stays where he is first; with one that is bought, him alone. */
  readonly two: readonly Owned[]
  readonly species: SpeciesId
  /** Where they breed then, and who is set down for it there, in this order; nobody where the two see each other already and want a nursery. */
  readonly area: HeartId
  readonly goes: readonly Goes[]
  /** What makes room for whoever goes. */
  readonly makes: Makes | null
  /** All of it together, $M. */
  readonly priceM: number
}

/** One of his in the hand, over a zone: what is done first with one that is in the yard or loose in a field, and the act that stands it. */
export function takenUp(isle: Isle, who: Goes, into: HeartId): { readonly isle: Isle; readonly hand: InHand } | null {
  if ('buys' in who) return { isle, hand: { part: { pen: who.buys, genes: forSale(isle, who.buys) }, ignore: -1, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'pen', species: who.buys, corner, turn, fence: 'wire' } }) } }
  const { at, species, genes } = who, part = { pen: species, genes }
  if (at.kind === 'pen') {
    const act = (area: HeartId, corner: number, turn: Turn): AreaAct => (area === at.area ? { do: 'site', area, action: { type: 'move', id: at.pen, corner, turn } } : { do: 'rehouse', area, from: at.area, pen: at.pen, corner, turn })
    return { isle, hand: { part, ignore: at.area === into ? at.pen : -1, who: who.who, act } }
  }
  const first: AreaAct | null = at.kind === 'young' ? { do: 'young', area: at.area, key: at.key, to: 'crate' } : at.kind === 'range' ? { do: 'fetchHome', area: at.area, id: at.pen } : null, crate = at.kind === 'crate' ? at.key : isle.nextCrate
  const out = first && areaAct(isle, first)
  if (out && !out.ok) return null
  return { isle: out ? out.isle : isle, hand: { part, ignore: -1, who: who.who, act: (area, corner, turn) => ({ do: 'uncrate', area, crate, corner, turn }) } }
}

type Spot = { readonly corner: number; readonly turn: Turn }
/** Every place in a zone where one in the hand would breed with this one as it stands: they see each other, no hunter of another kind sees it there, and keepers bring its food. */
export function groundBy(area: Area, day: number, mate: FbPen, hand: Pick<InHand, 'part' | 'ignore' | 'way'>): readonly Spot[] {
  const shut = screens(area), to = squareCells(mate.corner, sideOf(mate)) ?? [], side = partSide(hand.part), park = lent(area, day), { reach } = FB_SPECIES[mate.species], hunters = huntersOf(area).filter((h) => h.species !== mate.species)
  const known = new Map<number, boolean>()
  const suits = (corner: number): boolean => {
    let ok = known.get(corner)
    if (ok === undefined) { const cells = squareCells(corner, side)!; known.set(corner, (ok = sees(shut, to, cells) && !hunters.some((h) => sees(shut, h.cells, cells)))) }
    return ok
  }
  return TURNS.flatMap((turn) => fitCorners(area, hand.part, turn, hand.ignore).filter((corner) => { const n = foodSteps(park, corner, side, turn, hand.way ?? 'back'); return n >= 0 && n <= reach && suits(corner) }).map((corner) => ({ corner, turn })))
}
/** What is in the hand, to be set down only where it breeds with this one, by his number among the kin, wherever that one stands by then. */
export const byMate = (hand: InHand, mate: number): InHand => ({
  ...hand, lays: true,
  asks: (isle, area) => { const pen = area.site.pens.find((p) => p.who === mate); return pen && watcherOf(area, pen) === null ? groundBy(area, isle.day, pen, hand) : [] },
})

/** Whether a zone's nursery takes a pair more. */
export const hasNest = (isle: Isle, id: HeartId): boolean => { const read = readIsle(isle), b = read.areas.find((a) => a.area.id === id)?.brood; return !!b && laying(read, id) < b.holds.nests }

/** What it takes to stand one beside another so that a pair more lays; null where nothing does. */
function* beside(isle: Isle, id: HeartId, mate: Owned, who: Goes): Generator<void, Pick<NewPair, 'makes' | 'priceM'> | null> {
  const up = takenUp(isle, who, id)
  if (!up || mate.who === undefined) return null
  const { best, makes } = yield* findPlace(up.isle, id, byMate(up.hand, mate.who))
  if (best && (best.way.nests ?? 0) > 0) return { makes: null, priceM: best.way.priceM }
  // Nobody is packed into a crate for it.
  return makes && makes.what !== 'crate' && laying(makes.then.way.tried.after, id) > laying(readIsle(isle), id) ? { makes, priceM: makes.priceM + makes.then.way.priceM } : null
}

/** Those of his that could breed and have nobody: grown, wherever they live, and none of a pair. */
export function loneOf(isle: Isle): readonly Owned[] {
  const { areas } = readIsle(isle)
  return ownedOf(isle, HATCHERY.growDays).filter(({ at }) => (at.kind === 'young' ? at.grown : at.kind !== 'pen' || (areas.find((a) => a.area.id === at.area)?.brood?.parents.find((p) => p.pen === at.pen)?.mate ?? null) === null))
}
/** Guests that come for one now, and would not where it stands no more. */
const comeFor = (isle: Isle, { at }: Owned): number => (at.kind === 'pen' ? readIsle(isle).areas.find((a) => a.area.id === at.area)?.pens.find((p) => p.pen === at.pen)?.guests ?? 0 : 0)

/** Places looked at whole for the first of two that both move. */
const FIRST = 10
/**
 * The new pairs he can have, the best first: two that see each other already and want a nursery; those for which one moves; those for which something else has to make room, or both move; and for a kind that
 * has no two for it, one to be bought beside the one he has. Of alike ones the dearer kind, whose young bring more, then the cheaper, then whom the fewest guests come for. `only`: with this animal of his
 * alone, by its number among the kin. In small steps, so that a screen can look while it draws.
 */
export function* newPairs(poor: Isle, only: number | null = null): Generator<void, readonly NewPair[]> {
  const isle: Isle = { ...poor, cashM: LENT_M }, lone = loneOf(isle), out: NewPair[] = [], { areas } = readIsle(isle)
  const may = (a: Owned, b: Owned): boolean => a !== b && a.species === b.species && (only === null || a.who === only || b.who === only) && !isFamily(isle.bred, a.who, b.who)
  const stands = lone.flatMap((o) => { const { at } = o, area = at.kind === 'pen' ? areaOf(isle, at.area) : undefined, pen = area && at.kind === 'pen' ? penById(area.site, at.pen) : undefined; return area && pen && watcherOf(area, pen) === null ? [{ o, area, pen }] : [] })

  for (const { area, brood } of areas) {
    if (brood) continue
    const here = stands.filter((s) => s.area.id === area.id), twos = here.flatMap((s, i) => here.slice(i + 1).flatMap((t) => (may(s.o, t.o) && roomLacks(area, s.pen.species) === null && mayPair(area, s.pen, t.pen) ? [[s.o, t.o] as const] : [])))
    if (!twos.length) continue
    const { best } = yield* findPlace(isle, area.id, { part: { nursery: true }, ignore: -1, act: (id, corner, turn) => ({ do: 'nursery', area: id, corner, turn }) })
    const lays = best?.way.tried.after.areas.find((a) => a.area.id === area.id)?.brood?.pairs.filter((p) => p.lays) ?? []
    for (const two of twos) if (lays.some((p) => two.every((o) => o.at.kind === 'pen' && p.pens.includes(o.at.pen)))) out.push({ two, species: two[0].species, area: area.id, goes: [], makes: null, priceM: best!.way.priceM })
  }

  const nests = areas.filter((a) => hasNest(isle, a.area.id)).map((a) => a.area)
  for (const species of new Set(lone.map((o) => o.species))) {
    const own = lone.filter((o) => o.species === species), zones = nests.filter((z) => roomLacks(z, species) === null), known = new Map<string, NewPair>()
    if (!zones.length || (only !== null && !own.some((o) => o.who === only))) continue
    // Those that live there and no hunter looks on: another can come to them.
    const stay = stands.filter((s) => s.o.species === species && zones.includes(s.area))
    for (const { area, o } of stay) for (const goes of own) {
      if (!may(o, goes)) continue
      const how = yield* beside(isle, area.id, o, goes), key = [o.who, goes.who].sort().join(), had = known.get(key)
      if (how && (!had || Number(how.makes !== null) - Number(had.makes !== null) < 0 || how.priceM < had.priceM)) known.set(key, { two: [o, goes], species, area: area.id, goes: [goes], ...how })
    }
    if (!known.size) for (const { id } of zones) for (const [i, a] of own.entries()) for (const b of own.slice(i + 1)) {
      if (known.size || !may(a, b)) continue
      const here = (o: Owned): boolean => o.at.kind !== 'crate' && o.at.area === id, two = here(b) && !here(a) ? [b, a] as const : [a, b] as const
      const up = takenUp(isle, two[0], id), first = up && (yield* bestOf(up.isle, id, up.hand, FIRST))
      if (!first || first.way.mate !== 1 || first.way.fed === 0) continue
      const then = { ...first.way.tried.isle, cashM: LENT_M }, [one, other] = two.map((o) => ownedOf(then, HATCHERY.growDays).find((x) => x.who === o.who)), how = one && other ? yield* beside(then, id, one, other) : null
      if (how && !how.makes) known.set('both', { two, species, area: id, goes: two, makes: null, priceM: first.way.priceM + how.priceM })
    }
    if (!known.size) for (const { area, o } of stay) {
      if (known.size || (only !== null && o.who !== only)) continue
      const how = yield* beside(isle, area.id, o, { buys: species })
      if (how) known.set('buys', { two: [o], species, area: area.id, goes: [{ buys: species }], ...how })
    }
    out.push(...known.values())
  }
  const steps = (p: NewPair): number => (p.two.length < 2 ? 4 : p.goes.length + Number(p.makes !== null)), loses = new Map(out.map((p) => [p, p.goes.reduce((n, g) => n + ('buys' in g ? 0 : comeFor(isle, g)), 0)]))
  return out.sort((p, q) => steps(p) - steps(q) || FB_SPECIES[q.species].priceM - FB_SPECIES[p.species].priceM || Math.round(p.priceM * 10) - Math.round(q.priceM * 10) || loses.get(p)! - loses.get(q)!)
}
/** Whether a zone with a nursery has ground where one of this kind would breed with the one he has as that stands, or two of them, whoever is bought or brought there. In small steps as well. */
export function* hasGround(poor: Isle, species: SpeciesId, have: number | null): Generator<void, boolean> {
  if (have !== null && (yield* newPairs(poor, have)).length > 0) return true
  const isle: Isle = { ...poor, cashM: LENT_M }, hand = takenUp(isle, { buys: species }, 'landing')!.hand
  for (const { area } of readIsle(isle).areas) if (hasNest(isle, area.id) && roomLacks(area, species) === null && (yield* bestOf(isle, area.id, hand, FIRST))?.way.mate === 1) return true
  return false
}
/** The same at once, for the tests. */
export function newPairsOf(isle: Isle, only: number | null = null): readonly NewPair[] {
  const steps = newPairs(isle, only)
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}
