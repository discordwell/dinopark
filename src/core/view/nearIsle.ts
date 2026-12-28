/** Who on the island is about to try its fence, and in which area (nearView.ts; apart from it, or the zoo's page would load the island's rules). */
import type { IsleRun } from '../areas/run.ts'
import { dueOut } from '../areas/escapes.ts'
import type { HeartId } from '../data/areas.ts'
import { ahead } from './nearView.ts'

export function nearOnIsle(r: IsleRun, quiet: number): { readonly area: HeartId; readonly pens: readonly number[] } | null {
  const out = ahead(r, quiet, dueOut)
  return out && { area: out.area, pens: out.case.pens }
}
