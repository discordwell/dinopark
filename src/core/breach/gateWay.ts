/**
 * The coordinating session's ruling R214 (2026-12-21; night-step-42 stood 4.1 minutes at the open town's gate taking it
 * for shut, its way out "half hidden by the red FEED platform and a barrier"): nothing stands in the town gate's way, its
 * gap and TOWN_GATE.way's metres before and behind it. The night's look leaves out of it what it lays there
 * (firstPersonView.ts breachScenery); a viewing platform the park built into it is not built under the map's night.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel } from '../../contract/way.ts'
import type { Bounds, Vec2 } from '../geom/vec2.ts'
import { shapeBounds, type Collider } from '../geom/shapes.ts'
import { PLAYER } from '../data/breach.ts'
import { GATE_WARNS, MAP_LIE, TOWN_GATE } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'

/** A point in the gate's own frame: `across` its line from its middle, `out` from it (positive before it, on the park's side). */
export function gateFrame(way: Pick<WayLevel, 'town'>, p: Vec2): { readonly across: number; readonly out: number } {
  const { at, yaw } = way.town.gate
  const dx = p.x - at.x
  const dz = p.z - at.z
  return { across: dx * exact.cos(yaw) - dz * exact.sin(yaw), out: -dx * exact.sin(yaw) - dz * exact.cos(yaw) }
}

/** The gate's way before it (TOWN_GATE.way), on the park's side, as a box: a gate looks along the squares. */
export function gatesWay({ town: { gate: { at, yaw } } }: Pick<WayLevel, 'town'>): Bounds {
  const { half, out } = TOWN_GATE.way, f = { x: -exact.sin(yaw), z: -exact.cos(yaw) }, a = { x: at.x - f.z * half, z: at.z + f.x * half }, b = { x: at.x + f.z * half + f.x * out, z: at.z - f.x * half + f.z * out }
  return { min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } }
}

/** How far the town's gate has parted since it began to: 0 shut, 1 its leaves in the piers. */
export function gateParted(b: Pick<BreachState, 'tick' | 'mapNight'>): number {
  const opens = b.mapNight?.gateOpens
  return opens === undefined ? 0 : MAP_LIE.gateOpenSeconds <= 0 ? 1 : Math.max(0, Math.min(1, ((b.tick - opens) / TICK_HZ - GATE_WARNS.seconds) / MAP_LIE.gateOpenSeconds))
}
/** How far to either side of its middle he fits between its leaves, `parted` so far (view/roadView.ts leavesOf). */
export const gapHalf = (parted: number): number => (TOWN_GATE.gap.half + 0.25) * parted - PLAYER.radius

/** Whether something within `radius` of `p` stands in the town gate's way (TOWN_GATE.way). */
export function inTheGatesWay(way: Pick<WayLevel, 'town'>, p: Vec2, radius = 0): boolean {
  const { across, out } = gateFrame(way, p)
  return Math.abs(across) <= TOWN_GATE.way.half + radius && Math.abs(out) <= TOWN_GATE.way.out + radius
}

/** Whether what stands at `p`, `radius` round, would stand in the gate's way or on the town's road beyond it. */
export function onTheTownsRoad(way: Pick<WayLevel, 'town'>, p: Vec2, radius: number): boolean {
  const { across, out } = gateFrame(way, p)
  return inTheGatesWay(way, p, radius) || (Math.abs(across) <= TOWN_GATE.road.half + radius && out <= 0 && out >= -TOWN_GATE.road.metres)
}

/** Whether a collider reaches into the gate's way: any point of a grid over its bounds, a metre or finer, in it. */
export function reachesTheGatesWay(way: Pick<WayLevel, 'town'>, c: Collider): boolean {
  const b = shapeBounds(c.shape)
  const nx = Math.max(1, Math.ceil(b.max.x - b.min.x))
  const nz = Math.max(1, Math.ceil(b.max.z - b.min.z))
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (inTheGatesWay(way, { x: b.min.x + ((b.max.x - b.min.x) * i) / nx, z: b.min.z + ((b.max.z - b.min.z) * j) / nz })) return true
  return false
}

/** The viewing platform a collider belongs to (its legs, stairs, exhibit sign), or null. */
const platformOf = (c: Collider): number | null => {
  const m = /^(?:view|signBoard:view):(\d+)(?::|$)/.exec(c.id)
  return m === null ? null : Number(m[1])
}

/** Under the map's night: the level with no viewing platform that reaches into the town gate's way (WayLevel.cleared). */
export function clearTheGatesWay<L extends BreachLevel & { readonly way: WayLevel }>(level: L): L {
  if (TOWN_GATE.way.out <= 0) return level
  const cleared = new Set<number>()
  for (const c of level.geometry.colliders) {
    const id = platformOf(c)
    if (id !== null && !cleared.has(id) && reachesTheGatesWay(level.way, c)) cleared.add(id)
  }
  if (cleared.size === 0) return level
  const colliders = level.geometry.colliders.filter((c) => {
    const id = platformOf(c)
    return id === null || !cleared.has(id)
  })
  return { ...level, geometry: { ...level.geometry, colliders }, way: { ...level.way, cleared: [...cleared].sort((a, b) => a - b) } }
}
