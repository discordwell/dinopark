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

/** How many outfits the guest stand-in has; guests take them in turn. */
const OUTFITS = 3

/**
 * The guests on `walk` (its cells in order, out from the visitor center and back) `seconds` into a
 * day. They walk the loop at PLAN_LOOK.guestSpeed, evenly spaced, two abreast.
 */
export function walkers(walk: readonly SiteCell[], cellMetres: number, seconds: number): Walker[] {
  if (walk.length < 2) return []
  const points = walk.map((c) => cellCentreWorld(c, cellMetres))
  const lengths = points.map((p, i) => {
    const q = points[(i + 1) % points.length]!
    return Math.hypot(q.x - p.x, q.z - p.z)
  })
  const loop = lengths.reduce((a, b) => a + b, 0)
  if (loop === 0) return []
  const count = Math.round(walk.length * PLAN_LOOK.guestsPerWalkCell)
  const out: Walker[] = []
  for (let i = 0; i < count; i++) {
    // Each guest starts a share of the loop ahead of the last; odd ones walk a little slower.
    const speed = PLAN_LOOK.guestSpeed * (i % 2 === 0 ? 1 : 0.86)
    let along = (((i / count) * loop + seconds * speed) % loop + loop) % loop
    let k = 0
    while (along > lengths[k]! && k < lengths.length - 1) along -= lengths[k++]!
    const a = points[k]!
    const b = points[(k + 1) % points.length]!
    const t = lengths[k]! === 0 ? 0 : along / lengths[k]!
    const dx = b.x - a.x
    const dz = b.z - a.z
    const len = Math.hypot(dx, dz) || 1
    // Two abreast: step to one side of the walk's middle or the other.
    const side = (i % 2 === 0 ? 1 : -1) * cellMetres * 0.12
    out.push({ x: a.x + dx * t + (-dz / len) * side, z: a.z + dz * t + (dx / len) * side, facing: Math.atan2(dx, dz), variant: i % OUTFITS })
  }
  return out
}
