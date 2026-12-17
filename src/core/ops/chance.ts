/** Unit `ops`. Rule 47 and table 3.4: a pen's chance to breach in a day. */
import type { PenId } from '../../contract/ids.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import type { Factor } from '../../contract/ratings.ts'
import { todo } from '../todo.ts'

/** Points a day (percent) with each term named: base, hungry, deck, defect, habitat, tunnel; never below the floor. */
export function breachPoints(park: ParkState, risk: RiskRecord, pen: PenId): { readonly points: number; readonly factors: readonly Factor[] } {
  return todo('ops: breachPoints')
}
