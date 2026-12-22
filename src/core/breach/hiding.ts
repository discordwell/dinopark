/**
 * Unit `breach-animals`. R233 (2026-12-22): what hides you from an animal's eye is what stands between, by how tall it stands
 * and how low you are, and never a list of kinds. A line runs from its eye to the top of you; whatever that line passes under
 * the top of (`Collider.tall`) hides all of you that it hides on the ground plan. Three lines, one down the middle of you and
 * one to each side, so a lamp post hides none of you and a kiosk's corner hides half.
 * A world with ground of its own height adds that ground here (`hides`), and everything the animals ask follows.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders } from '../../level/geometry.ts'
import { collidersIn, type ColliderSet } from '../geom/colliders.ts'
import { rayHit, type Collider } from '../geom/shapes.ts'
import { distance, sub, type Vec2 } from '../geom/vec2.ts'

/** Whether anything about a collider can hide a person. */
export const canHide = (c: Collider): boolean => (c.tall === undefined ? c.blocksSight : c.tall > 0)

/** Whether `c` stands across the line from `eye`, `eyeTall` metres up, to `at`, `atTall` metres up, higher than the line passes. */
function hides(c: Collider, eye: Vec2, eyeTall: number, at: Vec2, atTall: number): boolean {
  const near = rayHit(c.shape, at, sub(eye, at), 1)
  if (near === null) return false
  if (c.tall === undefined) return c.blocksSight
  // The line is lowest over the thing at the side nearer whichever end of it is lower.
  const far = rayHit(c.shape, eye, sub(at, eye), 1) ?? 0
  return Math.min(atTall + (eyeTall - atTall) * near, eyeTall + (atTall - eyeTall) * far) < c.tall
}

/** Whether nothing hides `at`, `atTall` metres up, from an eye at `eye`, `eyeTall` metres up. */
export function clearSight(set: ColliderSet, eye: Vec2, eyeTall: number, at: Vec2, atTall: number): boolean {
  const box = { min: { x: Math.min(eye.x, at.x), z: Math.min(eye.z, at.z) }, max: { x: Math.max(eye.x, at.x), z: Math.max(eye.z, at.z) } }
  return !collidersIn(set, box, canHide).some((c) => hides(c, eye, eyeTall, at, atTall))
}

/** The share of a person `tall` metres high and twice `halfWidth` wide at `at` that an eye at `eye`, `eyeTall` metres up, has in view: 0, a third, two thirds or 1. */
export function seenShare(level: BreachLevel, eye: Vec2, eyeTall: number, at: Vec2, tall: number, halfWidth: number): number {
  const d = distance(eye, at)
  if (d < 1e-6) return 1
  const set = levelColliders(level)
  const across = { x: (-(at.z - eye.z) / d) * halfWidth, z: ((at.x - eye.x) / d) * halfWidth }
  let seen = 0
  for (const side of [-1, 0, 1]) if (clearSight(set, eye, eyeTall, { x: at.x + across.x * side, z: at.z + across.z * side }, tall)) seen++
  return seen / 3
}
