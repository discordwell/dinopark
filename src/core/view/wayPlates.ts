/**
 * The two plates by the hand: all the way round, which is a tunnel and the walk round the pen at one price, or at the back, over a staff path; each with how many more come. Where nobody can get
 * round it the first is the tunnel alone, if there is anything in it, and else there is nothing to choose and no plate. And the one offer in the window of a pen that stands. The zoo and the
 * island share them; what there is to choose is frontback/serves.ts's.
 */
import { penById, type FbPark } from '../frontback/park.ts'
import { hasKeepers } from '../frontback/rules.ts'
import { TUNNELS } from '../data/frontBack.ts'
import type { RoundSides } from '../frontback/ways.ts'
import { costsIn, type Choice, type Costs } from '../frontback/serves.ts'
import { cutBy, cutRows } from './cutSays.ts'

export interface WayPlate {
  readonly is: 'round' | 'tunnel' | 'back'
  readonly on: boolean
  /** The whole click so, and guests a month more, or fewer. */
  readonly priceM: number
  readonly guests: number
  /** The stars its pen has then; absent for a house. */
  readonly stars?: number
  /** Of the walk round it, how far it goes. */
  readonly sides?: RoundSides
}
const starsOf = ({ stars }: Costs): { readonly stars?: number } => (stars === undefined ? {} : { stars })
/** `now`: whether the first of them is what would go down there. */
export const platesOf = ({ first, back }: Choice, now: boolean): readonly WayPlate[] => (!first || !back ? [] : [
  { is: first.round ? 'round' : 'tunnel', on: now, priceM: first.costs.priceM, guests: Math.round(first.costs.guests), ...starsOf(first.costs), ...(first.round && first.costs.sides ? { sides: first.costs.sides } : {}) },
  { is: back.way === 'tunnel' ? 'tunnel' : 'back', on: !now, priceM: back.costs.priceM, guests: Math.round(back.costs.guests), ...starsOf(back.costs) },
])

/** The walk all the way round a standing pen, with the tunnel where it needs one. */
export interface RoundOffer { /** How far it goes. */ readonly sides: RoundSides; readonly priceM: number; readonly guests: number; readonly affordable: boolean; /** What of his planting goes for it, said on the button: his flowers and a bench had gone without a word (tools/areas/knownBefore.ts, 2026-12-31). */ readonly takes: readonly string[] }
/**
 * `costs`: of the act 'round' for it; null where it has that already or nobody can get round. Nor is it offered where the tunnel it needs would leave the animal hungry, or fewer would come than before, for
 * the walk goes over the hedge that hides a yard, a bench, a wood, the riding trail (jobs-4, 2026-12-30: "Walk all round -1 $7.3M").
 */
export const roundOffer = (costs: Costs | null, cashM: number, takes: () => readonly string[] = () => []): RoundOffer | null => (TUNNELS.offered && costs?.allRound && costs.fed && Math.round(costs.guests) >= 0 ? { sides: costs.sides ?? 'all', priceM: costs.priceM, guests: Math.round(costs.guests), affordable: costs.priceM <= cashM + 1e-9, takes: takes() } : null)
/** What of his planting is gone between two grounds. */
export const takesOf = (was: FbPark, now: FbPark): readonly string[] => cutRows(cutBy(was, now, { path: [], lane: [] })).map((r) => r.text)
const offers = new WeakMap<FbPark, Map<number, ReturnType<typeof costsIn>>>()
/** The same of a pen of the zoo. */
export function zooRound(park: FbPark, pen: number, cashM: number): RoundOffer | null {
  if (!hasKeepers(park) || !penById(park, pen)) return null
  let of = offers.get(park)
  if (!of) offers.set(park, (of = new Map()))
  if (!of.has(pen)) of.set(pen, costsIn(park, { type: 'round', id: pen }, pen))
  const costs = of.get(pen)!
  return roundOffer(costs, cashM, () => takesOf(park, costs!.after))
}

// ---------------------------------------------------------------- while it is in the hand

/** Where the plates by the hand were read, of what, and what they said there. */
export interface PlatesAt<P> { readonly of: string; readonly place: P | null; readonly plates: readonly WayPlate[]; /** What they were worked out of: the ground, and the one he has chosen. */ readonly seen: readonly unknown[] }
/**
 * The two stand for as long as the thing is in the hand, whatever ground the pointer crosses on its way to them: where it cannot stand, or there is nothing to choose, they say what they said at the last place that
 * had both, and before there was one what they say at the `first`. They had gone with the first refused square, and of 258 straight ways of the pointer to them none arrived (four newcomers, 2027-01-01).
 * `of`: what is in the hand, null for nothing; `here`: the place it is held over now; `read`: the plates of a place.
 */
export function platesHeld<P>(was: PlatesAt<P> | null, of: string | null, seen: readonly unknown[], here: P | null, read: (place: P) => readonly WayPlate[], first: () => P | null): PlatesAt<P> | null {
  if (of === null) return null
  const now = here === null ? [] : read(here), mine = was?.of === of ? was : null
  if (now.length) return { of, place: here, plates: now, seen }
  if (mine && mine.seen.every((x, i) => x === seen[i])) return mine
  for (const place of [mine?.place ?? null, first()]) {
    const plates = place === null ? [] : read(place)
    if (plates.length) return { of, place, plates, seen }
  }
  return { of, place: mine?.place ?? null, plates: mine?.plates ?? [], seen }
}
