/**
 * R389, 407 (playtest far-8, "the tenderest place of the night": "a BABY GALLIMIMUS stands by it with its wet footprints on the floor and cries"; and among its worst: "it stands like a statue, no reply to anything"):
 * the young one of the hatchery's hall, before the lamp over its tub burns. It turns to whoever comes near; it is quiet while somebody is down by it, and after a little comes close; it goes some steps after him as he goes
 * away, no farther than it dares from its tub, and cries there; and where he stays down by it for a while it lies down beside him and sleeps. The lamp (hallWork.ts) is what it was: it goes in to its warmth from wherever
 * it is.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { YoungNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { TUBS, YOUNG_COMPANY as Y } from '../data/halls.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { hallWorkOf } from './hallAt.ts'
import { clearBelow, hallFacing, hallPoint, hatchOfPen, inTheRoom } from './roomPlace.ts'

/** The way it looks before anybody has come: away from the cold tub, in the hall's own frame. */
const FIRST = exact.atan2(-1, -0.35)

/** One tick of it. */
export function stepYoung(level: BreachLevel, b: BreachState, was: Vec2): BreachState {
  const zone = hatchOfPen(level, b.player.underground)?.zone
  if (zone === undefined || b.rooms === undefined || hallWorkOf(level, zone)?.what !== 'lamp') return b
  const room = level.rooms![zone]!, you = b.player.at, done = b.rooms.zones[zone]!.own?.done
  if (done !== undefined || b.young?.lies !== undefined || !inTheRoom(room, you)) return b.young?.walks === true ? { ...b, young: { ...b.young, walks: false } } : b
  const home = hallPoint(room, TUBS.young.hides), y: YoungNight = b.young ?? { at: home, facing: hallFacing(room) + FIRST, sits: 0, walks: false }, d = distance(y.at, you)
  if (d > Y.minds) return b.young === undefined ? b : y.walks ? { ...b, young: { ...y, walks: false } } : b
  // It looks where he is.
  const to = exact.atan2(you.x - y.at.x, you.z - y.at.z), off = exact.atan2(exact.sin(to - y.facing), exact.cos(to - y.facing)), most = Y.turns * TICK_SECONDS, facing = y.facing + Math.max(-most, Math.min(most, off))
  const down = b.player.stance === 'crouch' && d <= Y.near && distance(was, you) < Y.still * TICK_SECONDS, sits = down ? y.sits + TICK_SECONDS : d > Y.near + 0.8 ? 0 : y.sits
  if (sits >= Y.lies && d <= Y.close + 0.5) return { ...b, young: { at: y.at, facing, sits, walks: false, met: true, lies: b.tick } }
  // Up to him who is down by it; after him who goes away again.
  const met = y.met === true || d <= Y.near, keeps = down && sits > Y.dares ? Y.close : met && !down ? Y.after : Infinity, step = Math.min(d - keeps, (down ? Y.pace * 0.6 : Y.pace) * TICK_SECONDS)
  const next = step <= 1e-4 ? y.at : add(y.at, scale(sub(you, y.at), step / d)), walks = step > 1e-4 && Math.abs(off) < 1 && distance(next, home) <= Y.leash && clearBelow(room, next)
  const at = walks ? next : y.at
  return at === y.at && facing === y.facing && sits === y.sits && walks === y.walks && met === (y.met === true) && b.young !== undefined ? b : { ...b, young: { at, facing, sits, walks, ...(met ? { met: true as const } : {}) } }
}

/** Whether it cries now, `lamp` not burning: not while somebody is down by it, nor asleep. */
export const criesNow = (b: Pick<BreachState, 'young'>): boolean => b.young === undefined || (b.young.lies === undefined && b.young.sits < 0.6)
