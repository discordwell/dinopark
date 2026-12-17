/** Unit `park`. Rule 36 and ruling R10: the regulation overlay. */
import type { RegulationOverlay } from '../../contract/builder.ts'
import type { ParkState } from '../../contract/park.ts'
import { todo } from '../todo.ts'

/**
 * Every walk cell with its distance in cells to the nearest station along the walk and service
 * roads (`networkDistances` in facts.ts), covered when at most REGULATION.radiusCells.
 */
export function regulationOverlay(park: ParkState): RegulationOverlay {
  return todo(`park: regulationOverlay(${park.stations.length} stations)`)
}
