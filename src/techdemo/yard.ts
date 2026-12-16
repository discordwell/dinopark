import { moveCircle } from '../core/geom/move.ts'
import { findPath, type NavGrid } from '../core/geom/nav.ts'
import { lineOfSight } from '../core/geom/ray.ts'
import type { ColliderSet } from '../core/geom/colliders.ts'
import type { Collider, Shape } from '../core/geom/shapes.ts'
import { add, distance, forward, right, scale, sub, vec2, type Bounds, type Vec2 } from '../core/geom/vec2.ts'
import type { StepInput } from '../game/tech/input.ts'
import type { TopDownView } from '../gfx/rigs/topDown.ts'

// A hard-coded test yard for the tech demo: two fenced pens, a walled corridor, crates and posts.
// It holds no game rules; the walker and the seeker exist only to exercise the machinery.

export const YARD_BOUNDS: Bounds = { min: vec2(-20, -20), max: vec2(20, 20) }

const wall = (id: string, a: Vec2, b: Vec2): Collider => ({
  id,
  shape: { kind: 'wall', a, b, thickness: 0.3 },
  blocksMove: true,
  blocksSight: true,
})
const fence = (id: string, a: Vec2, b: Vec2): Collider => ({
  id,
  shape: { kind: 'wall', a, b, thickness: 0.1 },
  blocksMove: true,
  blocksSight: false,
})
const solid = (id: string, shape: Shape): Collider => ({ id, shape, blocksMove: true, blocksSight: true })

/** Fence panels round a rectangle, leaving a gate from `gate[0]` to `gate[1]` along its south side. */
function pen(id: string, min: Vec2, max: Vec2, gate: readonly [number, number]): Collider[] {
  return [
    fence(`${id}-north`, vec2(min.x, min.z), vec2(max.x, min.z)),
    fence(`${id}-east`, vec2(max.x, min.z), vec2(max.x, max.z)),
    fence(`${id}-south-east`, vec2(max.x, max.z), vec2(gate[1], max.z)),
    fence(`${id}-south-west`, vec2(gate[0], max.z), vec2(min.x, max.z)),
    fence(`${id}-west`, vec2(min.x, max.z), vec2(min.x, min.z)),
  ]
}

/** The corridor's south wall, straight ahead of the walker's start. Its face is at z = 7.15. */
export const CORRIDOR_SOUTH = wall('corridor-south', vec2(-8, 7), vec2(8, 7))

export const YARD: readonly Collider[] = [
  wall('perimeter-north', vec2(-20, -20), vec2(20, -20)),
  wall('perimeter-east', vec2(20, -20), vec2(20, 20)),
  wall('perimeter-south', vec2(20, 20), vec2(-20, 20)),
  wall('perimeter-west', vec2(-20, 20), vec2(-20, -20)),
  wall('corridor-north', vec2(-8, 4), vec2(8, 4)),
  CORRIDOR_SOUTH,
  ...pen('pen-a', vec2(-16, -16), vec2(-8, -8), [-13.25, -10.75]),
  ...pen('pen-b', vec2(6, -16), vec2(16, -6), [10, 12.5]),
  solid('crate-1', { kind: 'box', min: vec2(-4, -10), max: vec2(-2, -8) }),
  solid('crate-2', { kind: 'box', min: vec2(2, -4), max: vec2(3.5, -2.5) }),
  solid('crate-3', { kind: 'box', min: vec2(10, 9), max: vec2(12, 11) }),
  solid('post-1', { kind: 'circle', center: vec2(-10, 12), radius: 1.2 }),
  solid('post-2', { kind: 'circle', center: vec2(13, 0), radius: 0.8 }),
]

export const PLAYER_RADIUS = 0.3
export const EYE_HEIGHT = 1.6
const WALK_SPEED = 3
const SPRINT_SPEED = 6
/** How far the walker can look up or down, in radians. */
export const PITCH_LIMIT = 1.45

export interface Walker {
  readonly position: Vec2
  readonly yaw: number
  readonly pitch: number
  /** Metres walked so far, for the head-bob. */
  readonly walked: number
  readonly touched: boolean
}

/** Facing north (yaw 0) toward the corridor's south wall, 4.85 m from its face. */
export const START: Walker = { position: vec2(0, 12), yaw: 0, pitch: 0, walked: 0, touched: false }

export function stepWalker(set: ColliderSet, w: Walker, input: StepInput, dt: number): Walker {
  const yaw = w.yaw + input.yawDelta
  const pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, w.pitch + input.pitchDelta))
  const speed = input.sprint ? SPRINT_SPEED : WALK_SPEED
  const heading = add(scale(right(yaw), input.moveX), scale(forward(yaw), input.moveZ))
  const { position, touched } = moveCircle(set, w.position, scale(heading, speed * dt), PLAYER_RADIUS)
  return { position, yaw, pitch, walked: w.walked + distance(w.position, position), touched }
}

export const SEEKER_RADIUS = 0.4
const SEEKER_SPEED = 2.5
const REPLAN_SECONDS = 0.5
/** The seeker stops this far from its target. */
const SEEKER_REACH = 1.5

export interface Seeker {
  readonly position: Vec2
  /** Waypoints still to reach. */
  readonly path: readonly Vec2[]
  readonly replanIn: number
  /** Whether it has line of sight to its target. */
  readonly sees: boolean
}

export const SEEKER_START: Seeker = { position: vec2(-12, -12), path: [], replanIn: 0, sees: false }

/** Walks toward `target` along a path that it plans again every half second. */
export function stepSeeker(set: ColliderSet, nav: NavGrid, s: Seeker, target: Vec2, dt: number): Seeker {
  const replan = s.replanIn <= 0
  let path = replan ? (findPath(nav, s.position, target)?.slice(1) ?? []) : s.path
  let position = s.position
  let budget = distance(position, target) > SEEKER_REACH ? SEEKER_SPEED * dt : 0
  while (budget > 0 && path[0]) {
    const to = sub(path[0], position)
    const gap = Math.hypot(to.x, to.z)
    const stride = Math.min(gap, budget)
    if (stride > 0) position = moveCircle(set, position, scale(to, stride / gap), SEEKER_RADIUS).position
    budget -= stride
    if (gap <= stride + 1e-6) path = path.slice(1)
    else break
  }
  return {
    position,
    path,
    replanIn: replan ? REPLAN_SECONDS : s.replanIn - dt,
    sees: lineOfSight(set, position, target),
  }
}

/** The seeker's walkable grid; quarter-metre cells let it through the 2.5 m gates. */
export const NAV_CELL = 0.25

/** The builder grid's cells, in metres, from the yard's north-west corner. */
export const BUILD_CELL = 2
/** The builder camera's vertical field of view, in degrees. */
export const BUILD_FOV = 45
/** Where the builder camera starts. */
export const BUILD_VIEW: TopDownView = { target: { x: 0, z: 0 }, distance: 42, turns: 0 }
