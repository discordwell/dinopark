import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
export function withHeights(level: BreachLevel, _park: ParkState, _risk?: RiskRecord): BreachLevel { return level }
