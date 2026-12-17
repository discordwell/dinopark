import { arrivalPieces, vergeTiles } from '../../assets/looks/brochure/index.ts'
import type { EntityView } from '../../contract/view.ts'
import { ARRIVAL_NIGHT } from '../../core/data/look.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'

/**
 * The way in at night (art/arrival, brochure.md "The way in"): beyond the site's south wall, at the
 * verge's opening before the visitor center, the fallen gate, the forecourt, the stranded shuttle and
 * cars and the first run of road, with the verge's south row near the hall and the paving that joins
 * hall to forecourt. Still scenery only: the site's wall keeps you in, and none of it carries a light.
 * Placed as the builder places the day form, from the hall's X and the survey line. Pieces already in
 * `entities` under the same key are not added again; none at all without a hall.
 */
export function arrivalScenery(entities: readonly EntityView[]): EntityView[] {
  const hall = entities.find((e) => e.asset === 'building.visitor-center')
  if (!hall) return []
  const x = hall.at.x
  const z = SITE.height * M
  // The western column of the two-cell hall, whose middle is on the line between its columns.
  const gate = Math.round(x / M) - 1
  const out: EntityView[] = []
  for (const t of vergeTiles(SITE.width, SITE.height, gate)) {
    if (t.j !== SITE.height || Math.abs((t.i + 0.5) * M - x) >= ARRIVAL_NIGHT.borderMetres) continue
    out.push({ ...hall, key: `border:${t.i}`, asset: 'ground.verge', variant: t.variant, at: { x: (t.i + 0.5) * M, y: 0, z: z + M / 2 }, facing: t.yaw, scale: 1, length: null })
  }
  const gap = M - PLAN_LOOK.verge.hallDepthPerScale * hall.scale
  out.push({ ...hall, key: 'border:join', asset: 'ground.path', at: { x, y: PLAN_LOOK.verge.approachY, z: z - gap / 2 }, length: PLAN_LOOK.verge.approachWidth, scale: gap / M, variant: 0, facing: 0 })
  out.push(...arrivalPieces(x, z, 'breach', ARRIVAL_NIGHT.roadRuns))
  const have = new Set(entities.map((e) => e.key))
  return out.filter((e) => !have.has(e.key))
}
