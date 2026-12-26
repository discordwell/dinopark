/** R381: whom his hand lamp shines on (breach/handLamp.ts): to those he stands in light, and is seen from as far as in a lamp's. On its own, for the hunters' eyes need no more of it. */
import { LAMP } from '../../data/ownHands.ts'
import * as exact from '../../geom/exactMath.ts'
import type { Vec2 } from '../../geom/vec2.ts'

const HALF = exact.cos((LAMP.shinesDegrees * Math.PI) / 180)
/** Whether what stands at `at` is within the beam that goes out from `you` along the look `yaw`; undefined: none burns. */
export function shoneOn(yaw: number | undefined, you: Vec2, at: Vec2): boolean {
  if (yaw === undefined) return false
  const x = at.x - you.x, z = at.z - you.z, d = exact.hypot2(x, z)
  return d < 1e-6 || (-exact.sin(yaw) * x - exact.cos(yaw) * z) / d >= HALF
}
