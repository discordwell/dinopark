/**
 * The one choice there is of how a thing is served (the owner, 2026-12-29: "letting people walk all the way round is (usually) worth the cost!", "dinosaurs are expensive so it's financial sense"):
 * for a pen a tunnel with the walk all the way round it, or a staff path at its back. Where a walk cannot go round, and for a house, the tunnel alone, if there is anything in it. The hand on the
 * page and the scripted players choose by this same function.
 */
import { TUNNELS } from '../data/frontBack.ts'
import { RUN_MONEY } from '../data/running.ts'
import { act, servedAs, type Action, type Served } from './actions.ts'
import { drawsOf } from '../running/sights.ts'
import { reading } from './hand.ts'
import { doorOf, isLane, penEnds, type FbPark } from './park.ts'
import { hasKeepers } from './rules.ts'
import { roundSides, type RoundSides } from './ways.ts'

/** Months in which the dearer way has to have paid for itself to be the one that is taken by itself. */
export const PAYS_IN = 24
/** What one guest a month more brings the zoo, $M: his ticket, and what he buys at the two or three animals he looks at. */
export const GUEST_M = RUN_MONEY.gateM + 2.5 * RUN_MONEY.treatM[3]

/** What a click comes to when it is served so. */
export interface Costs {
  readonly priceM: number
  /** Guests a month more, and $M a month. */
  readonly guests: number
  readonly netM: number
  /** Guests can walk all the way round the pen it is about; and how far that is (ways.ts). */
  readonly allRound: boolean
  readonly sides?: RoundSides
  /** The stars of that pen; absent for a house. */
  readonly stars?: number
  /** That one is fed. */
  readonly fed: boolean
}
export interface Way<C extends Costs = Costs> extends Served { readonly costs: C }
export interface Choice<C extends Costs = Costs> {
  /** All the way round, or the tunnel alone; null where there is nothing in either. */
  readonly first: Way<C> | null
  /** For the hand (`plain`) the first is there wherever a pen can be fed both ways, also where nobody can walk round it: "No choice between road and tunnel was offered" (a newcomer, 2026-12-31). The staff path; null where it cannot be laid, or would not feed it and the other does. Where neither does it is a pen with no way laid to it at all. For the hand (`plain`) it is, where no staff path feeds it, the tunnel without the walk round. */
  readonly back: Way<C> | null
  readonly usual: 'first' | 'back'
}
/** How many months the first has taken to pay for what it costs more than the other; Infinity: it never does. */
export const monthsOf = (first: Costs, back: Costs | null): number => {
  const more = first.priceM - (back?.priceM ?? 0), brings = first.netM - (back?.netM ?? 0)
  return more <= 0 ? 0 : brings > 1e-9 ? more / brings : Infinity
}
/** Nobody pays for a way that feeds nobody (jobs-4, 2026-12-30: a staff path of $3.0M from the old yard to a pen out of its reach). */
const UNLED: Served = { way: 'tunnel', unled: true }
export function choiceOf<C extends Costs>(isPen: boolean, tried: (s: Served) => C | null, plain = false): Choice<C> {
  const way = (s: Served): Way<C> | null => { const costs = tried(s); return costs && { ...s, costs } }
  const all = { back: way({ way: 'back' }), ring: isPen ? way({ way: 'tunnel', round: true }) : null }, single = all.ring?.costs.allRound && !(plain && !all.back?.costs.fed) ? null : way({ way: 'tunnel' }), feeds = (w: Way<C> | null): Way<C> | null => (isPen && !w?.costs.fed ? null : w)
  const back = feeds(all.back), ring = feeds(all.ring), alone = feeds(single)
  if (isPen && !back && !ring && !alone) return { first: null, back: way(UNLED) ?? all.back, usual: 'back' }
  if (plain && ring?.costs.allRound && !back && alone) return { first: ring, back: alone, usual: monthsOf(ring.costs, alone.costs) <= PAYS_IN ? 'first' : 'back' }
  const first = ring?.costs.allRound ? ring : alone && ((plain && isPen) || !back || alone.costs.priceM < back.costs.priceM - 1e-9 || alone.costs.netM > back.costs.netM + 1e-9) ? alone : null
  return { first, back, usual: first && (!back || monthsOf(first.costs, back.costs) <= PAYS_IN) ? 'first' : 'back' }
}

/** The way it goes down: as he has chosen himself (`said`), else the usual one, which is the better by `PAYS_IN`, for the hand on the page as for a scripted player (the owner, 2026-12-30: "an option to place tunnels automatically"); and at the back where the purse is short of the other. Null: neither can be done there. */
export function taken<C extends Costs>({ first, back, usual }: Choice<C>, said: 'first' | 'back' | undefined, cashM: number): Way<C> | null {
  const way = (said ?? usual) === 'first' ? first ?? back : back ?? first, dear = (w: Way): boolean => w.costs.priceM > cashM + 1e-9
  return !said && way === first && first && back && dear(first) && !dear(back) ? back : way
}
/** Whether what goes down is the first of the two. */
export const isFirst = ({ first }: Choice, as: Served | { readonly kind: 'stake' }): boolean => first !== null && 'way' in as && as.way === first.way && (as.round === true) === (first.round === true)
/** What of that an act says. */
export const servedBy = servedAs

/** Of a pen as it stands then, for its plate. */
export const penCosts = (park: FbPark, its: ReturnType<typeof reading>['pens'][number] | undefined): Pick<Costs, 'allRound' | 'sides' | 'stars' | 'fed'> => ({ allRound: its?.allRound === true, fed: its?.kept === true, ...(its ? { stars: its.stars, ...(its.allRound ? { sides: roundSides(park, its.pen) } : {}) } : {}) })
/** What a click does to a zoo, whatever the purse holds; `pen`: the one it is about. */
export function costsIn(park: FbPark, a: Action, pen: number): (Costs & { readonly after: FbPark }) | null {
  const out = act({ ...park, cashM: 1e6 }, a)
  if (!out.ok) return null
  const guests = drawsOf(out.park) - drawsOf(park), its = reading(out.park).pens.find((p) => p.pen.id === pen)
  return { priceM: out.priceM, guests, netM: guests * GUEST_M, ...penCosts(out.park, its), after: out.park }
}

// ---------------------------------------------------------------- a scripted player

/** 'tunnel': he takes a tunnel wherever it is the usual choice. 'back': he knows nothing of them, nor of a walk round a pen. */
export type Keeping = 'tunnel' | 'back'

const digsFor = new WeakMap<FbPark, Map<number, number | null>>()
/** What a tunnel costs that feeds a pen that goes hungry, whatever he has in hand for it; null where none does. Asked of a window in every picture. */
export function feedingTunnelM(park: FbPark, pen: number): number | null {
  if (!TUNNELS.offered) return null
  let of = digsFor.get(park)
  if (!of) digsFor.set(park, (of = new Map()))
  let feeds = of.get(pen)
  if (feeds === undefined) { const out = act({ ...park, cashM: 1e6 }, { type: 'tunnel', id: pen }); of.set(pen, (feeds = out.ok && reading(out.park).pens.find((p) => p.pen.id === pen)?.kept ? out.priceM : null)) }
  return feeds
}
export const tunnelFeeds = (park: FbPark, pen: number): boolean => feedingTunnelM(park, pen) !== null
const hidesFor = new WeakMap<FbPark, Map<number, TunnelsHide | null>>()
/** To which pens and houses tunnels go, one after the other, and what they cost together. */
export interface TunnelsHide { readonly ids: readonly number[]; readonly priceM: number }
/** The same with the guests a month more, or fewer. */
export interface LaneDug extends TunnelsHide { readonly guests: number }
/**
 * The tunnels after which a pen's guests see no staff areas any more, whatever he has in hand for them: to everything whose staff path runs over a square they see, for as long as one of them has it the
 * path lies there. Null where they look at a yard, the lab or a station, which no tunnel hides. "Staff areas in view: move the pen." was all that was said, and every place she could go to lost $0.6M a
 * month; two tunnels for $1.4M clear her view (e 61 to 83 of the fourth jobs, 2026-12-30).
 */
export function tunnelsHide(park: FbPark, pen: number): TunnelsHide | null {
  if (!TUNNELS.offered || !hasKeepers(park)) return null
  let of = hidesFor.get(park)
  if (!of) hidesFor.set(park, (of = new Map()))
  let out = of.get(pen)
  if (out === undefined) of.set(pen, (out = dugOut(park, pen)))
  return out
}
function dugOut(park: FbPark, pen: number): TunnelsHide | null {
  const seen = new Set(reading(park).pens.find((p) => p.pen.id === pen)?.spoiledBy)
  if (!seen.size || [...seen].some((c) => !isLane(park.kind[c]!))) return null
  const dug = digsUnder(park, seen)
  return dug && reading(dug.then).pens.find((p) => p.pen.id === pen)?.lack === null ? { ids: dug.ids, priceM: dug.priceM } : null
}
const lanesFor = new WeakMap<FbPark, Map<number, LaneDug | null>>()
/** What puts the staff path on a square underground, all of it, from the yard to each gate it leads to over that square; null for any other square, and where somebody would go hungry for it. One click with the tile "Tunnel" on it had put a part of it under and left a stub at the gate, and the next cost $400K more (a newcomer, 2026-12-31). */
export function laneDug(park: FbPark, cell: number): LaneDug | null {
  if (!TUNNELS.offered || !hasKeepers(park) || cell < 0 || !isLane(park.kind[cell]!)) return null
  let of = lanesFor.get(park)
  if (!of) lanesFor.set(park, (of = new Map()))
  let out = of.get(cell)
  if (out === undefined) { const dug = digsUnder(park, new Set([cell])); of.set(cell, (out = dug && !isLane(dug.then.kind[cell]!) ? { ids: dug.ids, priceM: dug.priceM, guests: dug.guests } : null)) }
  return out
}
/** Tunnels, one after the other, to everything whose staff path runs over these squares; null where there is none to dig, or fewer would be fed. */
function digsUnder(park: FbPark, seen: ReadonlySet<number>): (LaneDug & { readonly then: FbPark }) | null {
  const fed = (p: FbPark): number => reading(p).pens.filter((x) => x.kept).length
  const over = (from: number): boolean => { for (let c = from; c >= 0; c = park.laneParent[c]!) if (seen.has(c)) return true; return false }
  const theirs = [...park.pens.filter((p) => !p.tunnel && over(penEnds(p).back)), ...park.buildings.filter((b) => !b.tunnel && over(doorOf(b)))].map((x) => x.id)
  let then: FbPark = { ...park, cashM: 1e6 }, priceM = 0
  const ids: number[] = []
  for (const id of theirs) {
    const dug = act(then, { type: 'tunnel', id })
    // The lab stays where its door is.
    if (!dug.ok) continue
    then = dug.park
    priceM += dug.priceM
    ids.push(id)
  }
  return ids.length && fed(then) >= fed(park) ? { ids, priceM, guests: drawsOf(then) - drawsOf(park), then } : null
}
/** The same click, served as is usual there, where he has the money for it. Till keepers come nothing is laid for them, and it is as it was. */
export function servedBest(park: FbPark, a: Action): Action {
  if ((a.type !== 'pen' && a.type !== 'building' && a.type !== 'move') || a.way || !hasKeepers(park)) return a
  const id = a.type === 'move' ? a.id : park.nextId, way = taken(choiceOf(a.type === 'pen' || (a.type === 'move' && park.pens.some((p) => p.id === id)), (s) => costsIn(park, { ...a, ...s }, id)), undefined, park.cashM)
  return way ? { ...a, ...servedBy(way) } : a
}
/** The walk all the way round a pen that stands, where that is soonest paid for and within `PAYS_IN`. `tried`: what it comes to there. */
export function betterServed(pens: FbPark['pens'], tried: (a: Extract<Action, { readonly type: 'round' }>) => Costs | null, purseM: number): Action | null {
  let top: { readonly a: Action; readonly months: number } | null = null
  for (const { id } of pens) {
    const a = { type: 'round', id } as const, costs = tried(a), months = costs?.allRound && costs.fed && costs.priceM <= purseM ? monthsOf(costs, null) : Infinity
    if (months <= PAYS_IN && (!top || months < top.months)) top = { a, months }
  }
  return top?.a ?? null
}
export const betterZoo = (park: FbPark, purseM = park.cashM): Action | null => (hasKeepers(park) ? betterServed(park.pens, (a) => costsIn(park, a, a.id), purseM) : null)
