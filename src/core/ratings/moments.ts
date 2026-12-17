/**
 * Unit `ratings`. The walk's moments (r20 to r28, table 3.2): where each view stands against its
 * pen, and what it is worth in thrill and fear, with every factor named.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkState, RiskRecord, ViewState } from '../../contract/park.ts'
import type { Gap, Lull, Moment } from '../../contract/ratings.ts'
import { todo } from '../todo.ts'

/**
 * r20: a glass tunnel is inside; a platform or deck is at the fence (gap 0), near (1) or far (2)
 * by its cells from the pen's cells, one closer on a ridge; null when it cannot see the pen.
 */
export function gapOf(park: ParkState, view: Pick<ViewState, 'pen' | 'kind' | 'cells'>): Gap | null {
  return todo('ratings: gapOf')
}

/** The same for a cell where a view might go, for the builder's ghost. */
export function gapAt(park: ParkState, pen: ViewState['pen'], cell: SiteCell): Gap | null {
  return todo('ratings: gapAt')
}

/** Every moment in walk order and every lull (r22 to r28). Empty while the walk is broken. */
export function moments(park: ParkState, risk: RiskRecord): { readonly moments: readonly Moment[]; readonly lulls: readonly Lull[] } {
  return todo('ratings: moments')
}
