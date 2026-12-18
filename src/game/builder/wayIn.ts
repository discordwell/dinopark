/**
 * Unit `park-screens`. The ground round the site, drawn only: the verge's hedge and gravel (art/ingame),
 * open where the visitor center stands on the south edge, the paved join from the opening to the hall,
 * the way in beyond it (art/arrival, brochure.md "The way in": the gate, the forecourt, the shuttle and
 * the road), and the island's coast and sea round all of it (art/land, "The island"). The builder, the
 * console and the paper map (parkPicture) draw the same pieces.
 */
import { arrivalPieces, coastPiece } from '../../assets/looks/brochure/index.ts'
import { vergeTiles } from '../../assets/looks/brochure/terrain.ts'
import type { EntityView } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'

export interface Site {
  readonly width: number
  readonly height: number
  readonly cellWorldMetres: number
}

/** The visitor center among `entities`, whose front faces the way in; null with no hall. */
export const hallOf = (entities: readonly EntityView[]): EntityView | null => entities.find((e) => e.key === 'building:visitorCenter') ?? null

/** The verge, the join and the way in for a park whose hall is `hall` (none of the way in without one). */
export function wayIn(site: Site, hall: EntityView | null): EntityView[] {
  const M = site.cellWorldMetres
  const D = site.height * M
  // The western column of the two-cell hall, whose middle is on the line between its columns.
  const gate = hall ? Math.round(hall.at.x / M) - 1 : -1
  const tile = (key: string, asset: EntityView['asset'], x: number, y: number, z: number, more: Partial<EntityView>): EntityView => ({ key, asset, at: { x, y, z }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...more })
  const out = vergeTiles(site.width, site.height, gate).map((t) => tile(`verge:${t.i}:${t.j}`, 'ground.verge', (t.i + 0.5) * M, 0, (t.j + 0.5) * M, { facing: t.yaw, variant: t.variant }))
  // One coast for the whole island, its causeway at the opening (none with no hall).
  out.push(coastPiece(site.width, site.height, gate))
  if (!hall) return out
  const { approachWidth, approachY, hallDepthPerScale } = PLAN_LOOK.verge
  const gap = M - hallDepthPerScale * hall.scale
  out.push(tile('verge:approach', 'ground.path', hall.at.x, approachY, D - gap / 2, { length: approachWidth, scale: gap / M, variant: 0 }))
  out.push(...arrivalPieces(hall.at.x, D, 'builder'))
  return out
}
