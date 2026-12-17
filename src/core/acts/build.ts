/**
 * Unit `park`. Series A and the bridge round: the builder proper (r9 to r45). `inspect` starts a
 * pen walk and records the risky act when it ends (r42, r44). `openPark` moves to operations with
 * `startOperations` from unit `ops`.
 */
import type { Advance, BuildAct, BuilderInput, GameInput } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import { todo } from '../todo.ts'

export function startBuildAct(seed: Seed, park: ParkState, risk: RiskRecord, round: 'seriesA' | 'bridge'): BuildAct {
  return { version: 1, act: 'build', seed, park, risk, round, walk: null }
}

export function advanceBuild(act: BuildAct, input: BuilderInput): Advance {
  return todo('park: advanceBuild')
}

/** At least one input that `advanceBuild` accepts; there is always one (a removal, a walk cell, opening). */
export function legalBuildInputs(act: BuildAct): GameInput[] {
  return todo('park: legalBuildInputs')
}
