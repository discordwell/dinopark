/** Unit `park`. A fresh park and risk record for the seed act (r2 to r4). */
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import { todo } from '../todo.ts'

/** r2 to r4: the terrain from the map seed, the seed round paid, the six members of r3, nothing placed. */
export function newPark(mapSeed: number): ParkState {
  return todo(`park: newPark(${mapSeed})`)
}

export const newRisk = (): RiskRecord => ({ acts: [] })
