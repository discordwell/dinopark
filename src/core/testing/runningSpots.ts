/** For the running day's tests: where a pen goes down on a park, and the cheapest such place. */
import type { SpeciesId } from '../../contract/park.ts'
import { act, type Action } from '../frontback/actions.ts'
import { H, TURNS, W, type FbPark } from '../frontback/park.ts'

/** Every place and way round the rules take a pen of `species`, cash aside. */
export function penSpots(park: FbPark, species: SpeciesId): Extract<Action, { type: 'pen' }>[] {
  const rich = { ...park, cashM: 1000 }
  const out: Extract<Action, { type: 'pen' }>[] = []
  for (let corner = 0; corner < W * H; corner++) for (const turn of TURNS) {
    const a = { type: 'pen', species, corner, turn, fence: 'wire' } as const
    if (act(rich, a).ok) out.push(a)
  }
  return out
}

/** The place that costs least, or null when none is within the cash. */
export function best(park: FbPark, species: SpeciesId): Extract<Action, { type: 'pen' }> | null {
  let top: Extract<Action, { type: 'pen' }> | null = null, least = Infinity
  for (const a of penSpots(park, species)) {
    const out = act(park, a)
    if (out.ok && out.priceM < least) { least = out.priceM; top = a }
  }
  return top
}
