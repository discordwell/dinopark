/** Unit `ratings`. The ratings (r28 to r35, tables 3.1 to 3.3), with the breakdown a panel shows. */
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import type { Ratings } from '../../contract/ratings.ts'
import { todo } from '../todo.ts'

/** Thrill, fear, appeal, guests, ticket, revenue, costs, headline, multiple and valuation. Never stored. */
export function ratePark(park: ParkState, risk: RiskRecord): Ratings {
  return todo('ratings: ratePark')
}
