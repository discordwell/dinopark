/** A place told by a tunnel's door and which way it looks: the guard post by day (frontback/checkpoint.ts) and the opening at night (breach/opening.ts) stand by it. */
import { add, forward, right, scale, type Vec2 } from './vec2.ts'

/** A point of the plan: `u` metres to the right of a person walking in, `v` metres in from the door. */
export interface PlanPoint {
  readonly u: number
  readonly v: number
}

export function openingPoint(level: { readonly opening: { readonly door: Vec2; readonly outward: number } }, p: PlanPoint): Vec2 {
  const inward = scale(forward(level.opening.outward), -1)
  const side = right(level.opening.outward + Math.PI)
  return add(level.opening.door, add(scale(inward, p.v), scale(side, p.u)))
}
