import { leftPieces } from '../../assets/looks/brochure/index.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { EntityView, Vec3 } from '../../contract/view.ts'
import { LEFT_NIGHT } from '../../core/data/look.ts'
import { cellX, cellY } from '../../core/ids.ts'

/**
 * What the day left behind (art/left, brochure.md "What the day left behind"): the guests' belongings
 * along the public walk, laid by the kit's `leftPieces` on the walk's own order, split where the walk
 * jumps (a gap, a door), so the builder can lay the same ones by day from the same cells. Still
 * scenery only: no light, no collision. Kept `LEFT_NIGHT.clearMetres` off anything already standing
 * (a lamp, a bench, a sign, a door, a station), so nothing lands on a doorstep or in a fixture.
 */
export function walkStretches(walk: readonly SiteCell[], metres: number): Vec3[][] {
  const runs: Vec3[][] = []
  let run: Vec3[] = []
  let last: SiteCell | null = null
  for (const cell of walk) {
    const joined = last !== null && Math.abs(cellX(cell) - cellX(last)) + Math.abs(cellY(cell) - cellY(last)) === 1
    if (!joined && run.length > 0) runs.push(run)
    if (!joined) run = []
    run.push({ x: (cellX(cell) + 0.5) * metres, y: LEFT_NIGHT.pavingY, z: (cellY(cell) + 0.5) * metres })
    last = cell
  }
  if (run.length > 0) runs.push(run)
  return runs.filter((r) => r.length > 1)
}

/** The belongings at night for a walk, kept clear of the `standing` scenery (its ground tiles and paths aside). */
export function leftScenery(walk: readonly SiteCell[], metres: number, standing: readonly EntityView[]): EntityView[] {
  const fixtures = standing.filter((e) => !e.asset.startsWith('ground.') && !e.asset.startsWith('plant.') && !e.asset.startsWith('tile.'))
  const clear = (p: Vec3, radius: number) => fixtures.every((e) => Math.hypot(e.at.x - p.x, e.at.z - p.z) > radius + LEFT_NIGHT.clearMetres)
  const out: EntityView[] = []
  let first = 0
  walkStretches(walk, metres).forEach((points, i) => {
    const stills = leftPieces(`walk:${i}`, points, 'breach', first, clear)
    first += stills.filter((e) => e.asset === 'prop.left').length
    out.push(...stills.map((e) => ({ ...e, key: `left:${e.key}` })))
  })
  return out
}
