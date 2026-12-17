/**
 * Unit `park`. The seed act (r2 to r7): place the visitor center, the lab and the demo pen with a
 * starter species and one viewing point; walk into the demo pen once; present the demo.
 */
import type { BuilderInput, GameInput, SeedAct, Advance } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { todo } from '../todo.ts'

/** A new run: `newPark(mapSeed)` with the map seed drawn from the run seed, an empty risk record. */
export function startSeedAct(seed: Seed): SeedAct {
  return todo('park: startSeedAct')
}

/**
 * Commands go through checkCommand/applyCommand with round 'seed'. `demoWalk` starts the pen walk
 * (refused a second time); walk ticks go to stepPenWalk and refuse commands while it runs.
 * `presentDemo` (refused until the demo walk is done and the demo moment exists) moves to the
 * demoDay act with `demoDay(park, risk)` from unit `ratings`.
 */
export function advanceSeed(act: SeedAct, input: BuilderInput): Advance {
  return todo('park: advanceSeed')
}

/** At least one input that `advanceSeed` accepts, for the legal-input property and the scripted player. */
export function legalSeedInputs(act: SeedAct): GameInput[] {
  return todo('park: legalSeedInputs')
}
