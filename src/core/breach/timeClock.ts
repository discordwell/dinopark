/**
 * 585 (playtest far-11, 2026-12-27, of the time clock in the room under the town road: "WISHED TO PUNCH A CARD"): he may. His hand takes one that nobody has written a name on, puts it in the clock's mouth, a clack and a
 * small bell, and it stands in the rack whose arrow points down; punched once more, before he goes, in the one whose arrow points up. Nothing comes of it, and nobody says a word about it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { HIS_CARD as H } from '../data/silences.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { clockIn } from './behindHim.ts'
import { hallOwnOf } from './hallAt.ts'

type Place = readonly [along: number, high: number, out: number]
export interface CardUse { readonly zone: number; readonly at: Vec2; /** Over the hall's floor. */ readonly high: number }

/** A place of the clock's own frame on the hall's floor, +X along the wall, `out` from it. */
export const byClock = ({ at, front }: { readonly at: Vec2; readonly front: Vec2 }, [along, , out]: Place): Vec2 => ({ x: at.x + front.z * along + front.x * out, z: at.z - front.x * along + front.z * out })
const clockOf = (level: Pick<BreachLevel, 'rooms'>, zone: number) => { const room = level.rooms?.[zone] as ZoneRoom | undefined; return room === undefined || hallOwnOf(room) !== 'cards' ? undefined : clockIn(room) }

/** The clock's mouth, where his hand goes; null: there is none in that hall, his card is on its way, or he has punched it out. */
export function cardUse(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms' | 'tick'>, zone: number): CardUse | null {
  const clock = clockOf(level, zone), card = b.rooms?.zones[zone]?.card
  if (clock === undefined || card?.rack === 'up' || (card !== undefined && b.tick - card.at < H.seconds * TICK_HZ)) return null
  return { zone, at: byClock(clock, H.mouth), high: H.mouth[1] }
}

/** E at it: his card is punched, in or out. */
export function punches(b: BreachState, { zone, at }: CardUse, events: GameEvent[]): BreachState {
  const rack = b.rooms!.zones[zone]!.card === undefined ? 'down' as const : 'up' as const
  events.push({ kind: 'punched', rack, at })
  return { ...b, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((n, i) => (i !== zone ? n : { ...n, card: { at: b.tick, rack } })) } }
}

/** Where his card is, in the clock's own frame, and whether it is in his hand still; null: he has taken none. */
export function cardNow(b: Pick<BreachState, 'rooms' | 'tick'>, zone: number): { readonly at: Place; readonly held: boolean } | null {
  const card = b.rooms?.zones[zone]?.card
  if (card === undefined) return null
  const t = (b.tick - card.at) / TICK_HZ, from: Place = card.rack === 'down' ? H.from : H.racks.down
  const smooth = (k: number): number => { const s = Math.min(1, Math.max(0, k)); return s * s * (3 - 2 * s) }, between = (p: Place, q: Place, k: number): Place => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]
  const goes = H.strikes + H.stays
  return { at: t < goes ? between(from, H.mouth, smooth(t / H.strikes)) : between(H.mouth, H.racks[card.rack], smooth((t - goes) / (H.seconds - goes))), held: t < H.seconds }
}
