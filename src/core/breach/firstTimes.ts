/**
 * The one night, 2026-12-22 (R266, docs/design/round-13/one-night.md): what the night has you say the first time, so that somebody who has
 * never played learns from the night itself what he is there to do. Ten fresh players of its parts said the same thing: nobody told them.
 * Each is said once a night, by you, under your breath, at the thing it is about and never before it: a hunter you see before it sees
 * you; the hatch in its pen; the terminal in the room below. The words are speech.ts's; no key is named and nothing is drawn.
 */
import type { BreachEvent, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { FirstTime } from '../../contract/room.ts'
import { AIM } from '../data/ownHands.ts'
import { FIRST_TIMES } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { clear, yourEye, youSee } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { inTheRoom, pensIn, waysIn, zoneBelow } from './roomPlace.ts'
import { floorBelow } from '../land/place/below.ts'
import { offLook } from './usable.ts'

/** Whether a place lies within `degrees` of the middle of your look. */
const ahead = (b: BreachState, at: Vec2, degrees: number): boolean => offLook(b.player.at, b.player.yaw, at) <= (degrees * Math.PI) / 180

function now(level: BreachLevel, b: BreachState): Exclude<FirstTime, 'eye' | 'roll'> | null {
  const F = FIRST_TIMES
  const said = b.rooms!.first ?? []
  const fresh = (what: FirstTime): boolean => !said.includes(what)
  if (b.player.underground !== null) {
    const room = zoneBelow(level, b.player)
    return fresh('room') && room !== undefined && b.rooms!.move === undefined && inTheRoom(room, b.player.at) ? 'room' : null
  }
  if (b.map !== null && b.map.raisedSeconds > 0) return null
  const you = b.player.at
  if (fresh('low') && b.player.stance !== 'crouch' && b.prowl?.every((m) => m.knows !== 'coming') === true) {
    // In time to be obeyed, or not at all: of one that is still well off and has nothing of you yet (playtest far-1, 311: its "huh?" cut the line short).
    const calm = new Set(b.prowl.filter((m) => m.knows === 'unaware' && m.sure === 0).map((m) => m.pack))
    if (b.actors.some((a) => a.pack !== null && calm.has(a.pack) && a.mode !== 'dead' && distance(a.at, you) <= F.low.metres[1] && distance(a.at, you) >= F.low.metres[0] && ahead(b, a.at, F.degrees) && youSee(level, b.player, a, F.low.over))) return 'low'
  }
  // What it is all for: not before the night has turned on the rooms (MapNight.lockdown).
  if (fresh('hatch') && b.mapNight?.lockdown !== undefined) {
    const eye = yourEye(level, b.player)
    // The way down is a round door in a pen, or the door of a hall that is above ground.
    const pens = pensIn(level), doors: readonly Vec2[] = [...pens.flatMap(({ h }) => (h.comesUp === true ? [h.gate.inside] : [])), ...waysIn(level).flatMap(({ w }) => (floorBelow(level.land?.below, w.door.before.x, w.door.before.z) === undefined ? [w.door.at] : []))]
    // "There" is what lies in the middle of your look. A fresh player looked at the lamp of the bed beside it as this was said, and tried the bed (2026-12-23).
    const beds = pens.flatMap(({ h }) => (h.bed === undefined || distance(h.bed, you) > F.hatch.metres * 1.5 ? [] : [offLook(you, b.player.yaw, h.bed)]))
    if (doors.some((p) => distance(p, you) <= F.hatch.metres && ahead(b, p, F.hatch.degrees) && beds.every((off) => off > offLook(you, b.player.yaw, p)) && clear(level, eye, { x: p.x, z: p.z, y: groundAt(level, p) + F.hatch.over }, 'hatch:'))) return 'hatch'
  }
  return null
}

/**
 * R348, the coordinating session's (2026-12-24): of 41 rounds four fresh players fired 40 went from the hip, and only the settings name the button. The second that goes past an animal
 * so has one of his men say how a gun is held, on his radio, or himself where none is left: once nothing hunts him, once a night, and never to one who has had it at his eye.
 */
function hipRounds(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const F = FIRST_TIMES.eye, rooms = b.rooms!, first = rooms.first ?? []
  if (first.includes('eye')) return b
  const { hip, ...rest } = rooms
  if (b.hands!.raised >= AIM.atEye) return { ...b, rooms: { ...rest, first: [...first, 'eye'] } }
  const past = events.some((e) => e.kind === 'shot' && e.hit === null && e.bigOne !== true) && [...b.actors.filter((a) => a.mode !== 'dead'), b.headline]
    .some((a) => distance(a.at, b.player.at) <= F.metres && ahead(b, a.at, F.degrees) && youSee(level, b.player, a, F.over))
  if (past) return { ...b, rooms: { ...rooms, hip: { misses: (hip?.misses ?? 0) + 1, last: b.tick } } }
  if (hip === undefined || hip.misses < F.misses || (b.tick - hip.last) / TICK_HZ > F.withinSeconds || (b.tick - hip.last) / TICK_HZ < 1) return b
  if (b.prowl?.some((m) => m.knows === 'coming' || m.knows === 'searching' || m.knows === 'curious') === true || b.headline.phase === 'striking') return b
  const by = b.withYou[0]
  events.push({ kind: 'firstTime', what: 'eye', ...(by === undefined ? {} : { by }) } satisfies BreachEvent)
  return { ...b, rooms: { ...rest, first: [...first, 'eye'] } }
}

/**
 * 594 (playtest day-6, 2026-12-27, of the one on a jeep's seat: "a red hole in my palm, a tin lid"; it "went half dead through two barns" with it in its pocket): over the first bandage he ever takes he says what it is,
 * once it lies in his hand. On a road as anywhere.
 */
export function tellsRoll(b: BreachState, events: GameEvent[]): BreachState {
  const h = b.hands, took = h?.took
  if (h === undefined || h.rollTold === true || took === undefined || took === null || took.what !== 'roll' || took.own === true || b.tick - took.tick < FIRST_TIMES.rollSeconds * TICK_HZ || b.tick - took.tick > 2.5 * FIRST_TIMES.rollSeconds * TICK_HZ) return b
  events.push({ kind: 'firstTime', what: 'roll' } satisfies BreachEvent)
  return { ...b, hands: { ...h, rollTold: true } }
}

/** One tick: at most one of them, and an event for the ear (BreachEvent 'firstTime'). */
export function stepFirstTimes(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  if (b.rooms === undefined || b.hands === undefined || b.opening !== null) return b
  const what = now(level, b)
  if (what === null) return hipRounds(level, b, events)
  events.push({ kind: 'firstTime', what } satisfies BreachEvent)
  return { ...b, rooms: { ...b.rooms, first: [...(b.rooms.first ?? []), what] } }
}
