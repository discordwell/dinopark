/**
 * Unit `scripted`. How a scripted player finds its way and what it sees across, the same questions on every night: on the ground
 * plan by the nav grid (way.ts), on a night with heights by the walking net and the sight over the ground (src/core/ground).
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { clearLine, costFrom, fieldTo, nextPoint } from '../breach/way.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import { youSee } from '../ground/sight.ts'
import { netOf, onwardTo, openNear, PERSON, walksStraight } from '../ground/ways.ts'
import { feetOf, fitsAt, floorAt, groundAt, worldOf } from '../ground/world.ts'

/** Where it stands: its feet's height only where the rules have said it. */
type Walker = { readonly player: Pick<BreachState['player'], 'at' | 'feet'> }
const spot = (level: BreachLevel, b: Walker, at: Vec2): Spot => ({ x: at.x, z: at.z, y: distance(at, b.player.at) < 3 ? feetOf(level, b.player) : groundAt(level, at) })
const ground = (level: BreachLevel, at: Vec2): Spot => ({ x: at.x, z: at.z, y: groundAt(level, at) })

/** The walking cost from one place to another in nav cells (a metre each), as `costFrom` has it; Infinity with no way. */
export function costTo(level: BreachLevel, b: Walker, from: Vec2, to: Vec2, offWalkCost: number, avoid: readonly SiteCell[] = []): number {
  if (level.heights === undefined) return costFrom(level, fieldTo(level, to, offWalkCost, avoid), from)
  return onwardTo(level, spot(level, b, from), ground(level, to))?.metres ?? Infinity
}

/** The next place to walk straight to on the way to `to`, and whether one has to go down to pass there. */
export function onward(level: BreachLevel, b: Walker, to: Vec2, offWalkCost: number, avoid: readonly SiteCell[] = []): { readonly at: Vec2; readonly low: boolean } {
  if (level.heights === undefined) return { at: nextPoint(level, fieldTo(level, to, offWalkCost, avoid), b.player.at, to), low: false }
  const from = spot(level, b, b.player.at)
  const at = onwardTo(level, from, ground(level, to))?.aim ?? to
  const gap = distance(from, at)
  const k = gap < 1e-6 ? 0 : Math.min(1, 0.6 / gap)
  const ahead = { x: from.x + (at.x - from.x) * k, z: from.z + (at.z - from.z) * k }
  const w = worldOf(level)
  return { at, low: !fitsAt(w, ahead, floorAt(w, ahead, from.y), PLAYER.radius, HEIGHTS.you.stand) && fitsAt(w, ahead, floorAt(w, ahead, from.y), PLAYER.radius, HEIGHTS.you.crouch) }
}

/** Whether it walks straight to `to`. */
export const openAhead = (level: BreachLevel, b: Walker, to: Vec2): boolean => {
  if (level.heights === undefined) return clearLine(levelNav(level), b.player.at, to)
  const from = spot(level, b, b.player.at)
  return walksStraight(netOf(level), PERSON, from, { ...to, y: from.y })
}

/** Whether nothing stands between it and an animal, or a place. */
export const inSight = (level: BreachLevel, b: Pick<BreachState, 'player'>, body: Pick<Actor, 'at' | 'feet'>): boolean =>
  level.heights === undefined ? lineOfSight(levelColliders(level), b.player.at, body.at) : youSee(level, b.player, body)

/**
 * Where a player whose place on the paper is `offset` off takes a goal to be: as far off it the other way, on ground it can stand on and get to. Taken to be
 * inside a shut pen it had no way there, and it walked at it in a straight line, into another pen's fence, for ten minutes and more (sprawling, 2026-12-24).
 */
export function takenFor(level: BreachLevel, b: Walker, goal: Vec2, offset: Vec2): Vec2 {
  const at = openNear(level, 'person', ground(level, { x: goal.x - offset.x, z: goal.z - offset.z }), 5)
  return at !== null && onwardTo(level, spot(level, b, b.player.at), at) !== null ? at : goal
}
