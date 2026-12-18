/** Demo day (r7): the card, then back to the seed act or on to Series A. Built by unit `park`. */
import type { Advance, DemoDayAct, SeedAct } from '../../contract/game.ts'
import type { ParkState } from '../../contract/park.ts'
import { withDemoPath } from '../park/commands.ts'
import { startBuildAct } from './build.ts'

/** `continue`: passed pays Series A into park.rounds and starts the build act; failed returns to the seed act. */
export function advanceDemoDay(act: DemoDayAct, _input: { readonly kind: 'continue' }): Advance {
  const { result } = act
  if (result.passed) {
    // R78: Series A opens with the demo platform's path laid, so the demo pen is seen from its first frame.
    const park: ParkState = withDemoPath({ ...act.park, rounds: [...act.park.rounds, { kind: 'seriesA', amountM: result.seriesAM, demoThrill: result.demoThrill }] })
    return { ok: true, state: startBuildAct(act.seed, park, act.risk, 'seriesA'), events: [{ kind: 'actChanged', from: 'demoDay', to: 'build' }] }
  }
  // r7: below the gate you rebuild the demo.
  const seed: SeedAct = { version: 1, act: 'seed', seed: act.seed, park: act.park, risk: act.risk }
  return { ok: true, state: seed, events: [{ kind: 'actChanged', from: 'demoDay', to: 'seed' }] }
}
