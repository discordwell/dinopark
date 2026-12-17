/**
 * Unit `ops`. The operations act (r46 to r56, R8, R9): console days at 30 Hz, alarms, teams,
 * stun or lethal, rebuilding between days, the test ride, and the bell.
 */
import type { Advance, GameInput, OperationsAct, OperationsInput } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { OpenPark, RiskRecord } from '../../contract/park.ts'
import { todo } from '../todo.ts'

/** Opens the park: day `firstDay` (1, or 7 after a bridge round) waits between days for `startDay`. */
export function startOperations(seed: Seed, park: OpenPark, risk: RiskRecord, firstDay: number): OperationsAct {
  return todo('ops: startOperations')
}

/**
 * One tick or one walk tick. A day runs OPERATIONS.secondsPerDay seconds at speed 1; its breaches
 * are rolled at its start (r47, r48). A resolved alarm appends an OperationsEvent to park.operations.
 * `ringBell` after the last day calls `ringBell` from unit `ratings`.
 */
export function advanceOperations(act: OperationsAct, input: OperationsInput): Advance {
  return todo('ops: advanceOperations')
}

/** An idle tick is always legal during a day; between days `startDay` or `ringBell` is. */
export function legalOperationsInputs(act: OperationsAct): GameInput[] {
  return todo('ops: legalOperationsInputs')
}
