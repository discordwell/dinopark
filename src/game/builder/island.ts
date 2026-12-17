/**
 * Unit `park-screens`. The island the park stands on (art/land, brochure.md "The island"): the plan's
 * terrain with its river banks and forest edges formed, and flowers on the open meadow. The builder, the
 * console and the paper map draw the same pieces; the coast round them is laid with the way in (wayIn.ts).
 */
import { landForms, meadowPieces } from '../../assets/looks/brochure/index.ts'
import type { EntityView, MeadowView } from '../../contract/view.ts'
import { cellAt } from '../../core/ids.ts'

/** The plan's still entities with their shores and forest edges formed; a new array, keys kept. */
export const islandForms = (still: readonly EntityView[]): EntityView[] => landForms(still)

/** The meadow's flowers on the cells `meadow` leaves clear, seeded by the map, so the same park grows the same meadow. */
export function meadowFlowers(site: { readonly width: number; readonly height: number }, meadow: MeadowView): EntityView[] {
  const clear = new Set<number>(meadow.clear)
  return meadowPieces(site.width, site.height, meadow.seed, (i, j) => {
    const cell = cellAt(i, j)
    return cell !== null && clear.has(cell)
  })
}
