/**
 * R418: what a hall has of its own while he winds its siren (data/sirens.ts OWN_OF, BEHIND): how much of it is there, by how far the siren is wound; and that it goes once he has had it before his eyes, or
 * once the note holds. Nobody is ever there, and nothing of it does anything to him.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneNight, ZoneRoom } from '../../contract/room.ts'
import { ALL_CLEAR } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { BEHIND, SCALE, type Behind, type SirenOwn } from '../data/sirens.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { sirenOwnOf } from './hallAt.ts'
import { hallPoint, hatchOfPen, inHallFrame, inTheRoom } from './roomPlace.ts'
import { offLook } from './usable.ts'

/** How what is `own` comes and goes, where it is a thing that happens in the room; undefined: it goes by a rule of its own (the lamps, sirens.ts). */
const goesBy = (own: SirenOwn | undefined): Behind | undefined => (own === 'scale' ? BEHIND.scale : undefined)

const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }

/** How much of it there is now, 0 to 1. */
export function behindShare(room: Pick<ZoneRoom, 'hall'>, n: Pick<ZoneNight, 'lever' | 'behind'>, tick: number): number {
  const by = goesBy(sirenOwnOf(room))
  if (by === undefined) return 0
  if (n.behind !== undefined) return n.behind.share * (1 - smooth(((tick - n.behind.at) / TICK_HZ - by.holds) / by.goes))
  const [from, to] = by.rises
  return smooth((n.lever / ALL_CLEAR.seconds - from) / (to - from))
}

/** Where in its hall it is looked for, in the hall's own frame. */
const placeOf = (_own: SirenOwn): Vec2 => ({ x: 0, z: SCALE.face.z })
/** And the part of it that is beside the siren. */
const besideOf = (_own: SirenOwn): Vec2 => SCALE.small

/** One tick of it, after the siren was wound or fell (rooms.ts windAllClear). `was`: the night a tick before. */
export function stepBehind(level: BreachLevel, was: BreachState, b: BreachState, events: GameEvent[]): BreachState {
  const zone = hatchOfPen(level, b.player.underground)?.zone
  if (zone === undefined || b.rooms === undefined) return b
  const room = level.rooms![zone]!, own = sirenOwnOf(room), by = goesBy(own), n = b.rooms.zones[zone]!, before = was.rooms!.zones[zone]!
  if (own === undefined || by === undefined || n.behind !== undefined || (n.lever === 0 && n.thrownAt === undefined)) return b
  const share = behindShare(room, n, b.tick), step = Math.floor(share * by.steps + 1e-9), at = hallPoint(room, placeOf(own)), beside = hallPoint(room, besideOf(own))
  if (step > Math.floor(behindShare(room, before, was.tick) * by.steps + 1e-9)) events.push({ kind: 'behind', what: own, step, of: by.steps, at, by: beside })
  const looks = inTheRoom(room, b.player.at) && share >= BEHIND.least && offLook(b.player.at, b.player.yaw, at) <= (BEHIND.sight * Math.PI) / 180
  if (!looks && (n.thrownAt === undefined || b.tick - n.thrownAt < BEHIND.after * TICK_HZ)) return b
  if (share > 0) events.push({ kind: 'behind', what: own, step: 'goes', of: by.steps, at, by: beside })
  return { ...b, rooms: { ...b.rooms, zones: b.rooms.zones.map((z, i) => (i === zone ? { ...z, behind: { at: b.tick, share } } : z)) } }
}

/** Where the hand of the stables' scale stands, 0 to 1 of the way it can go: by what has stepped on it, or by him. */
export function scaleHand(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>, zone: number): number {
  const room = level.rooms![zone]!, p = inHallFrame(room, b.player.at), { plate } = SCALE
  const his = b.player.underground !== null && Math.abs(p.x - plate.x) < plate.w / 2 && Math.abs(p.z - plate.z) < plate.d / 2 ? SCALE.his : 0
  return Math.min(1, his + behindShare(room, b.rooms!.zones[zone]!, b.tick))
}
