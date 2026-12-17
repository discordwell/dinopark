/** Unit `breach-core`. The breach's first tick (r61 to r67). */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PublicPark, RiskRecord } from '../../contract/park.ts'
import { todo } from '../todo.ts'

/**
 * In the bunker at `level.spawn` with level.start's rounds and flares, `level.detail.withYou` with
 * you, members waiting at their stations, every relay off, the save at 'door', actors from
 * `spawnActors(level)` and the headline from `startHeadline(level)` (unit `breach-animals`).
 */
export function startBreach(park: PublicPark, risk: RiskRecord, level: BreachLevel): BreachState {
  return todo('breach-core: startBreach')
}
