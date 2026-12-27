import type { Vec3 } from '../../contract/view.ts'
import * as exact from '../geom/exactMath.ts'
import { right } from '../geom/vec2.ts'

/** The way across a wheel that faces `facing` or the other way, level, to the right of one who looks along `yaw` (Reach.across). */
export function acrossWheel(facing: number, yaw: number): Vec3 {
  const x = exact.cos(facing), z = -exact.sin(facing), r = right(yaw), side = x * r.x + z * r.z < 0 ? -1 : 1
  return { x: side * x, y: 0, z: side * z }
}
