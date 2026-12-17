/**
 * Unit `park-screens`. The small people on the guest walk (R38): where each one stands at a moment,
 * as a pure function of the walk and the time, so the same state draws the same crowd. Drawn only,
 * never part of the game.
 */
import type { SiteCell } from '../../contract/ids.ts'
import { PLAN_LOOK } from '../data/planLook.ts'
import { cellCentreWorld } from '../ids.ts'

export interface Walker {
  readonly x: number
  readonly z: number
  /** Rotation about +Y, as EntityView.facing: 0 faces +z. */
  readonly facing: number
  /** Which of the guest asset's looks (its outfit). */
  readonly variant: number
}

/** How many outfits the guest asset has; guests take them in turn. */
const OUTFITS = 4

/**
 * The guests on `walk` (its cells in order, out from the visitor center and back) `seconds` into a
 * day. They walk the loop at PLAN_LOOK.guestSpeed, evenly spaced, two abreast.
 */
export function walkers(walk: readonly SiteCell[], cellMetres: number, seconds: number): Walker[] {
  if (walk.length < 2) return []
  const count = Math.round(walk.length * PLAN_LOOK.guestsPerWalkCell)
  return round(walk.map((c) => cellCentreWorld(c, cellMetres)), count, seconds, PLAN_LOOK.guestSpeed, cellMetres * 0.12)
}

/**
 * The lab's keepers going about between the visitor center and the lab (R38, drawn only): a few
 * people on the ground round the buildings' cells, so the park is lived in before it opens. Their
 * number is the look's, never the park's.
 */
export function keepers(cells: readonly SiteCell[], cellMetres: number, seconds: number): Walker[] {
  if (cells.length === 0) return []
  const { count, speed, beyondMetres } = PLAN_LOOK.keepers
  const centres = cells.map((c) => cellCentreWorld(c, cellMetres))
  const half = cellMetres / 2 + beyondMetres
  const x0 = Math.min(...centres.map((b) => b.x)) - half
  const x1 = Math.max(...centres.map((b) => b.x)) + half
  const z0 = Math.min(...centres.map((b) => b.z)) - half
  const z1 = Math.max(...centres.map((b) => b.z)) + half
  const loop = [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]
  return round(loop, count, seconds, speed, 1.2)
}

/** `count` people round the closed loop through `points`, evenly spaced, moving on at about `speed`, two abreast `side` metres apart. */
function round(points: readonly { readonly x: number; readonly z: number }[], count: number, seconds: number, speed: number, side: number): Walker[] {
  const lengths = points.map((p, i) => {
    const q = points[(i + 1) % points.length]!
    return Math.hypot(q.x - p.x, q.z - p.z)
  })
  const loop = lengths.reduce((a, b) => a + b, 0)
  if (loop === 0) return []
  const out: Walker[] = []
  for (let i = 0; i < count; i++) {
    // Each one starts a share of the loop ahead of the last; odd ones walk a little slower.
    const pace = speed * (i % 2 === 0 ? 1 : 0.86)
    let along = (((i / count) * loop + seconds * pace) % loop + loop) % loop
    let k = 0
    while (along > lengths[k]! && k < lengths.length - 1) along -= lengths[k++]!
    const a = points[k]!
    const b = points[(k + 1) % points.length]!
    const t = lengths[k]! === 0 ? 0 : along / lengths[k]!
    const dx = b.x - a.x
    const dz = b.z - a.z
    const len = Math.hypot(dx, dz) || 1
    // Two abreast: step to one side of the line's middle or the other.
    const offset = (i % 2 === 0 ? 1 : -1) * side
    out.push({ x: a.x + dx * t + (-dz / len) * offset, z: a.z + dz * t + (dx / len) * offset, facing: Math.atan2(dx, dz), variant: i % OUTFITS })
  }
  return out
}
