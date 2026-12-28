/** R433: where the feeding bottles of the hatchery's hall stand, and what his hand can do with them. It stands apart, as hallAt.ts does, so that the hand (usable.ts) reads it without the rules (bottles.ts). */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomLevel, ZoneRoom } from '../../contract/room.ts'
import type { Vec3 } from '../../contract/view.ts'
import { BOTTLES as B, DRINKS, SHELF as S } from '../data/bottles.ts'
import type { Grown } from '../data/halls.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, forward, sub, type Vec2 } from '../geom/vec2.ts'
import { eyeHeightOf } from '../ground/sight.ts'
import { youngBy } from './hallAt.ts'
import { furnitureOf } from './roomFurniture.ts'
import { hallKind, inTheRoom, zoneBelow } from './roomPlace.ts'

/** The hatchery's hall, where he is in it; undefined: he is elsewhere. */
export function bottleRoom(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'player' | 'rooms'>): ZoneRoom | undefined {
  const room = b.rooms === undefined ? undefined : zoneBelow(level, b.player)
  return room !== undefined && hallKind(room) === 'hatchery' && inTheRoom(room, b.player.at) ? room : undefined
}

/** The foot of the `slot`th bottle, its height over the hall's floor; null: the wall with them found no place in this hall. */
export function bottlePlace(room: RoomLevel, slot: number): Vec3 | null {
  const shelf = furnitureOf(room).find((f) => f.kind === 'own' && f.own === S.own)
  if (shelf === undefined) return null
  // Along the shelf as whoever stands before it has it to his right.
  const x = S.first + (slot % S.each) * S.apart, { at, front } = shelf
  return { x: at.x + front.z * x + front.x * S.out, y: S.rows[Math.floor(slot / S.each)]!, z: at.z - front.x * x + front.z * S.out }
}

/** The bottle his hand goes to: of those that stand there the one nearest the middle of his look; null: none in his reach, he has one, or the young one has had its own. */
export function bottleAt(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'player' | 'rooms' | 'bottles' | 'young'>): { readonly slot: number; readonly at: Vec3 } | null {
  const room = b.bottles?.held !== undefined || b.young?.fed !== undefined ? undefined : bottleRoom(level, b)
  if (room === undefined) return null
  const { at: you, yaw, pitch } = b.player, look = forward(yaw), flat = exact.cos(pitch), up = exact.sin(pitch), eye = eyeHeightOf(b.player)
  let best: { slot: number; at: Vec3 } | null = null, most = 0
  for (let slot = 0; slot < S.rows.length * S.each; slot++) {
    if (b.bottles?.gone.includes(slot) === true) continue
    const foot = bottlePlace(room, slot)
    if (foot === null) return null
    const at = { ...foot, y: foot.y + S.high * 0.45 }, d = sub(at, you)
    if (exact.hypot2(d.x, d.z) > B.reach) continue
    const dy = at.y - eye, on = (d.x * look.x * flat + d.z * look.z * flat + dy * up) / Math.max(1e-6, exact.hypot2(exact.hypot2(d.x, d.z), dy))
    if (on > most) [best, most] = [{ slot, at }, on]
  }
  return best
}

/** How far from him the middle of the young one is as it drinks. */
export const drinksAt = (kind: Grown): number => B.hold + DRINKS[kind].ahead

/** The bottle in his hand held out to the young one, which is before him: where its teat is, over the hall's floor; null: he has none with milk in it, or it is not there. */
export function offered(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'bottles' | 'young'>): Vec3 | null {
  const held = b.bottles?.held, y = b.young, room = held === undefined || held.empty !== undefined || y?.out !== true ? undefined : bottleRoom(level, b)
  if (room === undefined || y === undefined) return null
  const kind = youngBy(level, room) as Grown, { at: you, yaw } = b.player, d = distance(y.at, you), look = forward(yaw), way: Vec2 = { x: (y.at.x - you.x) / Math.max(d, 1e-6), z: (y.at.z - you.z) / Math.max(d, 1e-6) }
  // Once it drinks he may look somewhat farther about himself.
  if (d > drinksAt(kind) + B.offers || look.x * way.x + look.z * way.z < exact.cos(B.look + (held!.sucks === undefined ? 0 : 0.3))) return null
  return { x: you.x + way.x * B.hold, y: DRINKS[kind].high, z: you.z + way.z * B.hold }
}
