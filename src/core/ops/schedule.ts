/** Unit `ops`. Rules 47 and 48: which pens breach on a day, and when. */
import type { PenId, Seed, Tick } from '../../contract/ids.ts'
import type { OperationsState } from '../../contract/operations.ts'
import type { OpenPark, RiskRecord } from '../../contract/park.ts'
import { todo } from '../todo.ts'

/**
 * Rolls each pen with `createRng(seed).fork('ops:day:<day>:pen:<id>')`; on the last day forces the
 * likeliest pens until there have been OPERATIONS.minBreaches. Pens waiting for a replacement skip.
 */
export function rollDay(seed: Seed, park: OpenPark, risk: RiskRecord, ops: OperationsState, day: number): { readonly tick: Tick; readonly pen: PenId }[] {
  return todo('ops: rollDay')
}
