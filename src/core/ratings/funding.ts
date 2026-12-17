/**
 * Unit `ratings`. Funding (r7, r40, r51, r52, r57 to r60): demo day, the gates and their two
 * largest gaps, the drill, the IPO valuation.
 */
import type { DemoDayResult } from '../../contract/game.ts'
import type { OpenPark, ParkState, RiskRecord } from '../../contract/park.ts'
import type { Gate, GateReport, IpoValuation } from '../../contract/ratings.ts'
import { todo } from '../todo.ts'

/** r7: the demo moment's thrill against MONEY.demoGateThrill, and the Series A it pays. */
export function demoDay(park: ParkState, risk: RiskRecord): DemoDayResult {
  return todo('ratings: demoDay')
}

/** Where the valuation stands against a gate, and the two levers worth the most toward it, in dollars (r59). */
export function gateReport(park: ParkState, risk: RiskRecord, gate: Gate): GateReport {
  return todo('ratings: gateReport')
}

/** r40: a bunker at least PLACEMENT.boltHoleCells in a straight line from every pen. */
export function isBoltHole(park: OpenPark): boolean {
  return todo('ratings: isBoltHole')
}

/** r57: the drill's path from the bunker to the headline's pen along walk and roads, and its loss. */
export function drill(park: OpenPark, risk: RiskRecord): { readonly cells: number; readonly lossShare: number } {
  return todo('ratings: drill')
}

/** r51, r52, r57, r58: the rating less incidents and kills, less the drill, plus the test ride. */
export function ipoValuation(park: OpenPark, risk: RiskRecord): IpoValuation {
  return todo('ratings: ipoValuation')
}
