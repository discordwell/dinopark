/**
 * Look round twenty-one (R149: "each such pack's cause names the ground or pen it left, and that fence stands broken
 * open"): an open ground's fence at night (06 rule 2, `ParkState.grounds`), drawn where the rules stand its walls
 * (src/level/geometry.ts, `groundFence:<id>:...`): a wire bay along each wall, and where the band's packs came out
 * (the ground's sides with no wall: LEVEL_WORLD.brokenFenceCells round the cell nearest where they stand), a bay bent
 * out with its wire down (`fence.broken`, unnumbered) and, once per break, the drag of what left it leading out
 * (`prop.spoor`, GROUND_BREAK.spoor). A ground whose animals are out with no wall left is broken all round, as a pen
 * whose animal is out.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import type { EntityView } from '../../contract/view.ts'
import { GROUND_BREAK } from '../data/look.ts'
import { SITE } from '../data/scale.ts'
import { cellX, cellY } from '../ids.ts'
import { entity, v3 } from './parkPlan.ts'
import * as exact from '../geom/exactMath.ts'

/** A side of a cell: the neighbour's step, the outward facing (0 leaves the front at +Z), the edge's middle as a share of a cell. */
const SIDES = [
  { dx: 1, dy: 0, facing: Math.PI / 2, mid: [1, 0.5] },
  { dx: -1, dy: 0, facing: -Math.PI / 2, mid: [0, 0.5] },
  { dx: 0, dy: 1, facing: 0, mid: [0.5, 1] },
  { dx: 0, dy: -1, facing: Math.PI, mid: [0.5, 0] },
] as const

export function groundFences(level: BreachLevel, park: Pick<ParkState, 'grounds'>): EntityView[] {
  const m = level.cellWorldMetres
  const out: EntityView[] = []
  for (const g of park.grounds ?? []) {
    const own = `groundFence:${g.id}:`
    const walls = level.geometry.colliders.filter((c) => c.id.startsWith(own))
    // A held ground with no wall is not one the rules fenced (no fence to draw); an out one with none is open all round.
    if (walls.length === 0 && !g.out) continue
    for (const c of walls) {
      if (c.shape.kind !== 'wall') continue
      const { a, b } = c.shape
      const alongX = Math.abs(b.x - a.x) >= Math.abs(b.z - a.z)
      out.push(entity(`ground:${g.id}:wall:${c.id.slice(own.length)}`, 'fence.wire', v3((a.x + b.x) / 2, 0, (a.z + b.z) / 2), { facing: alongX ? 0 : Math.PI / 2, length: exact.hypot2(b.x - a.x, b.z - a.z) }))
    }
    const inside = new Set<number>(g.cells)
    const walled = new Set(walls.map((c) => c.id.slice(own.length)))
    const broken: EntityView[] = []
    for (const c of g.cells) {
      const [x, y] = [cellX(c), cellY(c)]
      for (const s of SIDES) {
        const [nx, ny] = [x + s.dx, y + s.dy]
        const n = nx >= 0 && nx < SITE.width && ny >= 0 && ny < SITE.height ? ((ny * SITE.width + nx) as SiteCell) : null
        if (n !== null && inside.has(n)) continue
        // A gate stands as its two leaves either side of the gap (`gate:<outside>:a`, `:b`): whole, not broken.
        if (walled.has(`${c}:${n ?? 'edge'}`) || (n !== null && walled.has(`gate:${n}:a`))) continue
        broken.push(entity(`ground:${g.id}:broken:${c}:${s.dx},${s.dy}`, 'fence.broken', v3((x + s.mid[0]) * m, 0, (y + s.mid[1]) * m), { facing: s.facing, variant: GROUND_BREAK.variant }))
      }
    }
    out.push(...broken)
    // The drag leading out of the break, from its middle bay, facing out.
    const middle = broken[Math.floor(broken.length / 2)]
    if (middle && walls.length > 0) {
      const ox = exact.sin(middle.facing)
      const oz = exact.cos(middle.facing)
      out.push(entity(`ground:${g.id}:spoor`, 'prop.spoor', v3(middle.at.x + ox * GROUND_BREAK.spoorOut, 0, middle.at.z + oz * GROUND_BREAK.spoorOut), { facing: middle.facing, variant: GROUND_BREAK.spoor }))
    }
  }
  return out
}
