/**
 * R354: the one thing in an area's keepers' hall that is done by hand (src/core/data/halls.ts `work`), where it is and whether he can reach it. What doing it
 * changes is hallWork.ts; it stands apart so that the hand (usable.ts) reads it without the rules.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { Vec3 } from '../../contract/view.ts'
import type { HallPlan, HallWork } from '../data/halls.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, forward, right, scale, sub, add, type Vec2 } from '../geom/vec2.ts'
import { hallFacing, hallPoint, hatchOfPen, inTheRoom, planOf } from './roomPlace.ts'

/** The thing of the `z`th zone's hall; undefined: it has none. */
export const hallWorkOf = (level: Pick<BreachLevel, 'rooms'>, z: number): HallPlan['work'] => (level.rooms?.[z] === undefined ? undefined : planOf(level.rooms[z]!)?.work)

/** Whether what is done by hand in the `z`th zone's hall is `what`, and done. */
export const doneIn = (level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms'>, z: number, what: HallWork): boolean => b.rooms?.zones[z]?.own?.done !== undefined && hallWorkOf(level, z)?.what === what

/** Where a hall's thing stands, and the way its front looks (an entity's facing). */
export function workPlace(room: ZoneRoom, work: NonNullable<HallPlan['work']>): { readonly at: Vec2; readonly facing: number } {
  return { at: hallPoint(room, work.at), facing: hallFacing(room) + work.turn }
}

/** Where the hand goes on it, over the hall's floor: out from its front, or, over a tub one walks round, on the side he is. */
export function workHand(room: ZoneRoom, work: NonNullable<HallPlan['work']>, you: Vec2): Vec3 {
  const { at, facing } = workPlace(room, work), d = distance(you, at)
  const out = work.what === 'lamp' ? scale(sub(you, at), 1 / Math.max(d, 1e-6)) : { x: exact.sin(facing), z: exact.cos(facing) }
  const p = add(at, scale(out, work.hand.out))
  return { x: p.x, y: work.hand.high, z: p.z }
}

/** Farther than this from the hand's place on it he does not reach it. */
const REACH = 2.1

/** What he can do by hand from where he stands in an area's own hall; null: nothing, or it is done. */
export function hallWorkAt(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms'>): { readonly zone: number; readonly hand: Vec3 } | null {
  const zone = hatchOfPen(level, b.player.underground)?.zone
  if (zone === undefined || b.rooms === undefined || b.rooms.zones[zone]!.own?.done !== undefined) return null
  const room = level.rooms![zone]!, work = hallWorkOf(level, zone)
  if (work === undefined || !inTheRoom(room, b.player.at)) return null
  const hand = workHand(room, work, b.player.at)
  return distance(hand, b.player.at) <= REACH ? { zone, hand } : null
}

/** The way from a hall's middle to its siren, and that wall's right as he faces it. */
export const hallAxes = (room: Pick<ZoneRoom, 'lever'>): { readonly ahead: Vec2; readonly right: Vec2 } => ({ ahead: forward(room.lever.facing), right: right(room.lever.facing) })
