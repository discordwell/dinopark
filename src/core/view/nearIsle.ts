/** Who on the island is about to go for its fence, and in which area (nearView.ts; apart from it, or the zoo's page would load the island's rules). */
import type { IsleRun } from '../areas/run.ts'
import { goesIn, nextOn } from '../areas/escapes.ts'
import type { HeartId } from '../data/areas.ts'
import { NEAR_TICKS } from './nearView.ts'

export function nearOnIsle(r: IsleRun): { readonly area: HeartId; readonly pens: readonly number[] } | null {
  const next = goesIn(r) <= NEAR_TICKS ? nextOn(r.isle, r.tick) : null
  return next && { area: next.area, pens: next.pens }
}
