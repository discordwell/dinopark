/**
 * Unit `breach-core`. The command center's inside as ground (src/core/data/opening.ts OPENING_PLAN): where a foot goes, what is seen
 * from where, and what stands in your frame. The scene played on it is opening.ts, the raptor's mind openingHunter.ts.
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { DOOR_EYE_V, OPENING, OPENING_PLAN } from '../data/opening.ts'
import * as exact from '../geom/exactMath.ts'
import type { PlanPoint } from '../geom/planPoint.ts'
import { distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { wrapAngle } from './player.ts'

export const MOUTH_V = OPENING_PLAN.tunnel.lengthMetres
export const DOME_CENTRE_V = MOUTH_V + OPENING_PLAN.domeRadiusMetres
export { DOOR_EYE_V }

/** The plan's own axes for the way its door looks: asked of every point of every thing in a park, and there is one door. */
let axes: { readonly outward: number; readonly inward: Vec2; readonly side: Vec2 } = { outward: NaN, inward: { x: 0, z: 0 }, side: { x: 0, z: 0 } }

/** The plan point of a world point. */
export function planPoint(level: BreachLevel, at: Vec2): PlanPoint {
  const d = sub(at, level.opening.door), { outward } = level.opening
  if (axes.outward !== outward) axes = { outward, inward: scale(forward(outward), -1), side: right(outward + Math.PI) }
  const { inward, side } = axes
  return { u: d.x * side.x + d.z * side.z, v: d.x * inward.x + d.z * inward.z }
}

/** The yaw that looks from `a` to `b`. */
export const yawTo = (a: Vec2, b: Vec2): number => exact.atan2(-(b.x - a.x), -(b.z - a.z)) + 0

/** Whether `p` is at the console desk, `margin` round it. */
export function atConsole(p: PlanPoint, margin: number): boolean {
  const c = OPENING_PLAN.console
  return Math.abs(p.u - c.u) <= c.halfWidth + margin && Math.abs(p.v - c.v) <= c.halfDepth + margin
}

export function inDome(p: PlanPoint): boolean {
  const r = OPENING_PLAN.domeRadiusMetres - PLAYER.radius
  // R71: the console stops you.
  return !atConsole(p, PLAYER.radius) && p.u * p.u + exact.square(p.v - DOME_CENTRE_V) <= r * r
}

export function inTunnel(p: PlanPoint): boolean {
  return Math.abs(p.u) <= OPENING_PLAN.tunnel.widthMetres / 2 - PLAYER.radius && p.v >= PLAYER.radius && p.v <= MOUTH_V + 1
}

export const walkable = (p: PlanPoint): boolean => inDome(p) || inTunnel(p)

/**
 * R160: whether `at` stands within the night's frame (NIGHT_PRINT.fovDegrees across) of where you look. Round
 * twenty-two (sound's 17:12Z): and is drawn there: nearer than NIGHT_PRINT.far, with no wall of the plan between.
 */
export function inTheFrame(level: BreachLevel, player: PlayerState, at: Vec2): boolean {
  return Math.abs(wrapAngle(yawTo(player.at, at) - player.yaw)) <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 &&
    distance(player.at, at) <= NIGHT_PRINT.far && planSees(planPoint(level, player.at), planPoint(level, at))
}

/** Whether the plan's air holds the line from `a` to `b`: the dome, the tunnel and beyond the doorway, its walls whole. */
export function planSees(a: PlanPoint, b: PlanPoint): boolean {
  const steps = Math.ceil(exact.hypot2(b.u - a.u, b.v - a.v) / OPENING.sightStepMetres)
  for (let i = 0; i <= steps; i++) {
    const k = steps === 0 ? 0 : i / steps
    if (!planAir({ u: a.u + (b.u - a.u) * k, v: a.v + (b.v - a.v) * k })) return false
  }
  return true
}

/** The plan's air: out beyond the door, the tunnel wall to wall, the dome to its wall (the console is a desk, seen over). */
export function planAir(p: PlanPoint): boolean {
  return p.v < 0 || (Math.abs(p.u) <= OPENING_PLAN.tunnel.widthMetres / 2 && p.v <= MOUTH_V) || p.u * p.u + exact.square(p.v - DOME_CENTRE_V) <= exact.square(OPENING_PLAN.domeRadiusMetres)
}
