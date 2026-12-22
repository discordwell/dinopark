import { collidersIn, type ColliderSet } from './colliders.ts'
import { signedDistance, type Collider } from './shapes.ts'
import { add, length, scale, type Vec2 } from './vec2.ts'

export interface MoveResult {
  readonly position: Vec2
  /** Whether anything that blocks movement stopped or deflected the circle. */
  readonly touched: boolean
}

/** Which colliders stop the mover: whatever blocks movement, unless a caller asks less (src/core/land/walk.ts). */
export type Blocks = (c: Collider) => boolean
const blocksMove: Blocks = (c) => c.blocksMove

/** How far past touching a push leaves the circle, so that rounding never reads as overlap. */
const SKIN = 1e-4
/** Push rounds per sub-step before giving up on a spot too tight for the circle. */
const MAX_ROUNDS = 8

/**
 * Moves a circle of `radius` by `delta`, sliding along every collider that blocks movement.
 *
 * Starting clear of them all, it ends clear of them all and never passes through one, at any speed.
 * It moves in sub-steps of at most half its radius, so its centre never gets past the middle of a
 * shape it hits and every push sends it back the way it came. A sub-step that cannot be pushed clear,
 * such as into a gap narrower than the circle, is not taken.
 */
export function moveCircle(set: ColliderSet, from: Vec2, delta: Vec2, radius: number, blocks: Blocks = blocksMove): MoveResult {
  if (!(radius > 0)) throw new RangeError(`radius must be positive, got ${radius}`)
  const steps = Math.max(1, Math.ceil(length(delta) / (radius / 2)))
  const stepDelta = scale(delta, 1 / steps)
  let position = from
  let touched = false
  for (let s = 0; s < steps; s++) {
    const next = pushClear(set, add(position, stepDelta), radius, blocks)
    if (!next) return { position, touched: true }
    position = next.position
    touched ||= next.pushed
  }
  return { position, touched }
}

/** Pushes a circle at `p` out of everything near it, or null if it cannot be pushed clear. */
function pushClear(set: ColliderSet, p: Vec2, radius: number, blocks: Blocks): { position: Vec2; pushed: boolean } | null {
  let position = p
  for (let round = 0; round < MAX_ROUNDS; round++) {
    // Looked up again each round, so the round that moves nothing has checked the final spot.
    const near = collidersIn(
      set,
      { min: { x: position.x - radius, z: position.z - radius }, max: { x: position.x + radius, z: position.z + radius } },
      blocks,
    )
    let moved = false
    for (const c of near) {
      const { distance, normal } = signedDistance(c.shape, position)
      if (distance < radius) {
        position = add(position, scale(normal, radius + SKIN - distance))
        moved = true
      }
    }
    if (!moved) return { position, pushed: round > 0 }
  }
  return null
}
