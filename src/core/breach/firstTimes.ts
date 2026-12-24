/**
 * The one night, 2026-12-22 (R266, docs/design/round-13/one-night.md): what the night has you say the first time, so that somebody who has
 * never played learns from the night itself what he is there to do. Ten fresh players of its parts said the same thing: nobody told them.
 * Each is said once a night, by you, under your breath, at the thing it is about and never before it: a hunter you see before it sees
 * you; the hatch in its pen; the siren in the room below. The words are speech.ts's; no key is named and nothing is drawn.
 */
import type { BreachEvent, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { FirstTime } from '../../contract/room.ts'
import { FIRST_TIMES } from '../data/room.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { clear, yourEye, youSee } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { hatchesOf, inTheRoom, zoneBelow } from './roomPlace.ts'
import { offLook } from './usable.ts'

/** Whether a place lies within `degrees` of the middle of your look. */
const ahead = (b: BreachState, at: Vec2, degrees: number): boolean => offLook(b.player.at, b.player.yaw, at) <= (degrees * Math.PI) / 180

function now(level: BreachLevel, b: BreachState): FirstTime | null {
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
    const hatches = hatchesOf(level)
    // "There" is what lies in the middle of your look. A fresh player looked at the lamp of the bed beside it as this was said, and tried the bed (2026-12-23).
    const beds = hatches.flatMap(({ h }) => (h.bed === undefined || distance(h.bed, you) > F.hatch.metres * 1.5 ? [] : [offLook(you, b.player.yaw, h.bed)]))
    if (hatches.some(({ h }) => distance(h.at, you) <= F.hatch.metres && ahead(b, h.at, F.hatch.degrees) && beds.every((off) => off > offLook(you, b.player.yaw, h.at)) && clear(level, eye, { x: h.at.x, z: h.at.z, y: groundAt(level, h.at) + F.hatch.over }, 'hatch:'))) return 'hatch'
  }
  return null
}

/** One tick: at most one of them, and an event for the ear (BreachEvent 'firstTime'). */
export function stepFirstTimes(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  if (b.rooms === undefined || b.hands === undefined || b.opening !== null) return b
  const what = now(level, b)
  if (what === null) return b
  events.push({ kind: 'firstTime', what } satisfies BreachEvent)
  return { ...b, rooms: { ...b.rooms, first: [...(b.rooms.first ?? []), what] } }
}
