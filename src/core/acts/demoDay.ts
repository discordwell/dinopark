/** Demo day (r7): the card, then back to the seed act or on to Series A. Built by unit `park`. */
import type { Advance, DemoDayAct, SeedAct } from '../../contract/game.ts'
import type { ParkState } from '../../contract/park.ts'
import { startBuildAct } from './build.ts'

/** `continue`: passed pays Series A into park.rounds and starts the build act; failed returns to the seed act. */
export function advanceDemoDay(act: DemoDayAct, _input: { readonly kind: 'continue' }): Advance {
  const { result } = act
  if (result.passed) {
    const park: ParkState = { ...act.park, rounds: [...act.park.rounds, { kind: 'seriesA', amountM: result.seriesAM, demoThrill: result.demoThrill }] }
    return { ok: true, state: startBuildAct(act.seed, park, act.risk, 'seriesA'), events: [{ kind: 'actChanged', from: 'demoDay', to: 'build' }] }
  }
  // r7: below the gate you rebuild the demo. The demo walk was taken (r5: once). DemoDayAct does not
  // carry the seed act's attempt count, so the rebuild counts from one.
  const seed: SeedAct = { version: 1, act: 'seed', seed: act.seed, park: act.park, risk: act.risk, walk: null, demoWalked: true, demoAttempts: 1 }
  return { ok: true, state: seed, events: [{ kind: 'actChanged', from: 'demoDay', to: 'seed' }] }
}
