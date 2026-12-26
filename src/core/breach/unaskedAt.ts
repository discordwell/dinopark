/**
 * R389: where an area's own unasked thing is laid (data/unasked.ts), and whether his hand reaches it. What doing it changes is unasked.ts; it stands apart so that the hand (usable.ts) reads it without the rules.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { Unasked } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { UNASKED as U } from '../data/unasked.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { clear, yourEye } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { furnitureOf } from './roomFurniture.ts'
import { hallFacing, hallPoint, hatchOfPen, inTheRoom } from './roomPlace.ts'

/** A step the way an entity's facing looks. */
export const ahead = (facing: number): Vec2 => ({ x: exact.sin(facing), z: exact.cos(facing) })

/** The area's own, laid once with it; undefined: it has none of this kind. */
export function unaskedIn(level: BreachLevel): Unasked | undefined {
  for (const [zone, room] of (level.rooms ?? []).entries()) {
    if (room.hall === 'landing') {
      const bay = furnitureOf(room).find((f) => f.kind === 'bay')
      if (bay === undefined) continue
      // The bay's own +X as its front looks into the room.
      const { x, out, high } = U.sling.hand, facing = exact.atan2(bay.front.x, bay.front.z), aside = { x: exact.cos(facing), z: -exact.sin(facing) }
      return { what: 'sling', zone, at: add(bay.at, add(scale(aside, x), scale(bay.front, out))), high, facing }
    }
    if (room.hall === 'woods') {
      const { at, hand } = U.hollow, facing = hallFacing(room) + Math.PI
      return { what: 'hollow', zone, at: add(hallPoint(room, at), scale(ahead(facing), hand.out)), high: hand.high, facing }
    }
  }
  return undefined
}

/** The hand's place on it, where he reaches it and it is not done; null: he does not. Its height is over the floor below ground, over the park above it. */
export function unaskedAt(level: BreachLevel, b: Pick<BreachState, 'player' | 'unasked'>): Vec3 | null {
  const u = level.unasked, { player } = b
  if (u === undefined || b.unasked?.done !== undefined || distance(u.at, player.at) > U.reach) return null
  if (u.zone !== undefined) return hatchOfPen(level, player.underground)?.zone === u.zone && inTheRoom(level.rooms![u.zone]!, player.at) ? { x: u.at.x, y: u.high, z: u.at.z } : null
  if (player.underground !== null || player.inside !== null || player.jeep !== undefined || player.up !== undefined) return null
  const at = { x: u.at.x, y: groundAt(level, u.at) + u.high, z: u.at.z }
  return clear(level, yourEye(level, player), at) ? at : null
}
