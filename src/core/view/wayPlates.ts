/**
 * The two plates by the hand: all the way round, which is a tunnel and the walk round the pen at one price, or at the back, over a staff path; each with how many more come. Where nobody can get
 * round it the first is the tunnel alone, if there is anything in it, and else there is nothing to choose and no plate. And the one offer in the window of a pen that stands. The zoo and the
 * island share them; what there is to choose is frontback/serves.ts's.
 */
import type { StaffWay } from '../frontback/park.ts'
import { penById, type FbPark } from '../frontback/park.ts'
import { hasKeepers } from '../frontback/rules.ts'
import { TUNNELS } from '../data/frontBack.ts'
import { costsIn, type Choice, type Costs } from '../frontback/serves.ts'

export interface WayPlate {
  readonly is: 'round' | 'tunnel' | 'back'
  readonly on: boolean
  /** The whole click so, and guests a month more, or fewer. */
  readonly priceM: number
  readonly guests: number
}
/** `now`: as it would go down there. */
export const platesOf = ({ first, back }: Choice, now: StaffWay): readonly WayPlate[] => (!first || !back ? [] : [
  { is: first.round ? 'round' : 'tunnel', on: now === 'tunnel', priceM: first.costs.priceM, guests: Math.round(first.costs.guests) },
  { is: 'back', on: now === 'back', priceM: back.costs.priceM, guests: Math.round(back.costs.guests) },
])

/** The walk all the way round a standing pen, with the tunnel where it needs one. */
export interface RoundOffer { readonly priceM: number; readonly guests: number; readonly affordable: boolean }
/**
 * `costs`: of the act 'round' for it; null where it has that already or nobody can get round. Nor is it offered where the tunnel it needs would leave the animal hungry, or fewer would come than before, for
 * the walk goes over the hedge that hides a yard, a bench, a wood, the riding trail (jobs-4, 2026-12-30: "Walk all round -1 $7.3M").
 */
export const roundOffer = (costs: Costs | null, cashM: number): RoundOffer | null => (TUNNELS.offered && costs?.allRound && costs.fed && Math.round(costs.guests) >= 0 ? { priceM: costs.priceM, guests: Math.round(costs.guests), affordable: costs.priceM <= cashM + 1e-9 } : null)
const offers = new WeakMap<FbPark, Map<number, Costs | null>>()
/** The same of a pen of the zoo. */
export function zooRound(park: FbPark, pen: number, cashM: number): RoundOffer | null {
  if (!hasKeepers(park) || !penById(park, pen)) return null
  let of = offers.get(park)
  if (!of) offers.set(park, (of = new Map()))
  if (!of.has(pen)) of.set(pen, costsIn(park, { type: 'round', id: pen }, pen))
  return roundOffer(of.get(pen)!, cashM)
}
