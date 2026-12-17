/** Unit `ops`. Rules 49, 50 and 55: a team's route and the chance guests are hurt. */
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { OpenPark, Rounds } from '../../contract/park.ts'
import { todo } from '../todo.ts'

/** The team's walk from a station to the pen's gate along the walk and service roads, or null. */
export function teamRoute(park: OpenPark, station: SiteCell, pen: PenId): SiteCell[] | null {
  return todo('ops: teamRoute')
}

/** r50: 6% per cell beyond 3, x1.5 with stun, at most 70%, x0.5 within 10 cells of the strongpoint. As 0 to 1. */
export function hurtChance(park: OpenPark, pen: PenId, pathCells: number, rounds: Rounds): number {
  return todo('ops: hurtChance')
}
