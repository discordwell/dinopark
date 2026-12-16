import { collidersIn, type ColliderSet } from './colliders.ts'
import { rayHit, type Collider } from './shapes.ts'
import { add, normalize, scale, sub, type Bounds, type Vec2 } from './vec2.ts'

export interface RayHit {
  readonly id: string
  readonly distance: number
  readonly point: Vec2
}

/**
 * The nearest collider that `blocks` along the ray from `origin` toward `dir`, within `maxDist`.
 * Every collider blocks by default. A ray that starts inside a collider hits it at distance 0.
 */
export function raycast(
  set: ColliderSet,
  origin: Vec2,
  dir: Vec2,
  maxDist: number,
  blocks: (c: Collider) => boolean = () => true,
): RayHit | null {
  const d = normalize(dir)
  let best: { id: string; t: number } | null = null
  for (const c of collidersIn(set, spanOf(origin, add(origin, scale(d, maxDist))), blocks)) {
    const t = rayHit(c.shape, origin, d, best?.t ?? maxDist)
    if (t !== null && (best === null || t < best.t)) best = { id: c.id, t }
  }
  return best && { id: best.id, distance: best.t, point: add(origin, scale(d, best.t)) }
}

/** Whether the segment from `a` to `b` is clear of every collider that blocks sight. */
export function lineOfSight(set: ColliderSet, a: Vec2, b: Vec2): boolean {
  const d = sub(b, a)
  return collidersIn(set, spanOf(a, b), (c) => c.blocksSight).every((c) => rayHit(c.shape, a, d, 1) === null)
}

const spanOf = (a: Vec2, b: Vec2): Bounds => ({
  min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) },
  max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) },
})
