/**
 * What the advisor adds on a clock that runs. His one need (frontback/players.ts) is read off the stars, and says "that
 * should do" when they promise the ask; the walk can keep the promise from coming. Then he names the animal, at the
 * place, that would bring most guests who can walk to it, a dollar.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { act, beyondPurse, type Action } from '../frontback/actions.ts'
import { animalPriceM, openTo, type FbPark } from '../frontback/park.ts'
import { fitsAnywhere, penOptions, unlockedSpecies } from '../frontback/players.ts'
import { drawsOf } from './sights.ts'

export interface More {
  readonly action: Extract<Action, { type: 'pen' }>
  readonly species: SpeciesId
  /** Guests a day it would bring, the walk counted. */
  readonly gain: number
}

const roomy = new WeakMap<Uint8Array, { readonly round: number; readonly bought: number; readonly out: boolean }>()
/** Whether any animal on offer still has ground on our land, money aside: while one has, nobody needs more of it (zoo-2: "We need more room", with most of the field empty). */
export function roomLeft(park: FbPark): boolean {
  let known = roomy.get(park.kind)
  if (!known || known.round !== openTo(park) || known.bought !== park.bought) roomy.set(park.kind, (known = { round: openTo(park), bought: park.bought, out: unlockedSpecies(park).some((s) => fitsAnywhere(park, s, false)) }))
  return known.out
}

/** Places tried for each animal. */
const TRIES = 36
/** Fewer guests than this are not worth naming. */
export const WORTH = 12

const kept = new WeakMap<FbPark, More | null>()
/** The animal and the place that would bring most for the money the park has, or null when none brings enough. */
export function moreDraw(park: FbPark): More | null {
  const was = kept.get(park)
  if (was !== undefined) return was
  const now = drawsOf(park)
  let top: More | null = null, rate = 0
  for (const species of unlockedSpecies(park)) {
    if (animalPriceM(park, species) > park.cashM) continue
    for (const action of penOptions(park, [species], () => 'wire', TRIES)) {
      if (action.type !== 'pen' || beyondPurse(park, action)) continue
      const out = act(park, action)
      if (!out.ok) continue
      const gain = drawsOf(out.park) - now
      if (gain >= WORTH && gain / out.priceM > rate) { rate = gain / out.priceM; top = { action, species, gain } }
    }
  }
  kept.set(park, top)
  return top
}
