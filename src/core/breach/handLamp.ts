/**
 * R381: a hand lamp of the keepers', and what it gives and costs (playtest day-3, 2026-12-26: he turned the big lamp in the cliffs' hall, took it for one he carried from then on, was gladder of it than of
 * anything he had found, and then: "the ground right before me is a little lighter, no more"). One stands unlit on the floor of an area's own hall, behind the thing there that is done by hand and off
 * every way: nothing points to it. Whoever has none yet finds one in the next area's hall as well; and under the landing it hangs where he comes by (600, `lampsBy`). It throws a beam some fifteen metres (LAMP), in which what the night takes away is seen: a painted coat,
 * a name on a board, the way in a black tunnel. While it burns he stands in light to whatever is awake and stands where he points it (animals/beam.ts), and one key puts it out.
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LooseRounds } from '../../contract/ownHands.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import * as exact from '../geom/exactMath.ts'
import { ROOM } from '../data/room.ts'
import { add, scale } from '../geom/vec2.ts'
import { hallWorkOf, workPlace } from './hallAt.ts'
import { railSide } from './rails.ts'
import { clearBelow, depthUnder } from './roomPlace.ts'
import { alongTunnel, tunnelMetres } from './tunnelHappens.ts'

/** Its id among what lies loose in a level: over all that is laid there, and under what the fallen leave. */
const LAMP_ID = 800
/** From the middle of the thing it stands behind: how far, and which way round from its front (half a turn is behind it). */
const BEHIND = { metres: [0.75, 0.95, 1.2, 1.5], turns: [0.5, 0.42, 0.58, 0.34, 0.66, 0.25, 0.75] } as const

const stands = new WeakMap<ZoneRoom, LooseRounds | null>()
/** Where one stands in an area's own hall; null in a room that is no such hall. Asked of the ground as it is laid and not laid with it, so that a night kept from before has it too. */
export function lampIn(level: Pick<BreachLevel, 'rooms'>, zone: number): LooseRounds | null {
  const room = level.rooms![zone]!, known = stands.get(room)
  if (known !== undefined) return known
  const work = hallWorkOf(level, zone)
  let lies: LooseRounds | null = null
  if (work !== undefined) {
    const { at, facing } = workPlace(room, work)
    const at_ = BEHIND.turns.flatMap((t) => BEHIND.metres.map((m) => { const a = facing + t * 2 * Math.PI; return { x: at.x + exact.sin(a) * m, z: at.z + exact.cos(a) * m } })).find((p) => clearBelow(room, p))
    if (at_ !== undefined) lies = { id: LAMP_ID + zone, at: at_, zone, facing: facing + 2.2, what: 'lamp', rounds: 0 }
  }
  stands.set(room, lies)
  return lies
}

/**
 * 600 (playtest far-11, 2026-12-27: E at the foot of a post put a hand lantern in his fist, "after 36 minutes of dark, by chance ... Liked it, late"): under the landing one hangs on the wall by the foot of every ladder, on the
 * side the rails leave free, at his chest, burning low before a pale board, where he has it before him as he turns from the rungs and his hand goes to it: whichever pen he goes down by, some ten minutes into his night, he comes by one. The dark over the ground before that is as it was
 * (R416), and so is what it gives.
 */
const HANGS = { /** So far on from where he stands at the ladder's foot, the first that is clear: in the picture, and in reach of his hand, as he turns from the rungs; how high over the floor; how far off the wall. */ before: [1.7, 1.55, 1.8, 1.3], high: 1.18, off: 0.17 } as const
const hung = new WeakMap<ZoneRoom, readonly LooseRounds[]>()
function lampsBy(level: BreachLevel, zone: number): readonly LooseRounds[] {
  const room = level.rooms![zone]!, known = hung.get(room)
  if (known !== undefined) return known
  const on = -ROOM.floorDepthMetres - depthUnder(level, room) + HANGS.high
  const all = room.hatches.flatMap((h, i): LooseRounds[] => {
    const { dir } = alongTunnel(h, tunnelMetres(h)), free = scale(railSide(dir), -1)
    const spots = HANGS.before.map((m) => { const at = add(h.at, scale(dir, -m)); return { at: add(at, scale(free, ROOM.tunnelWidthMetres / 2 - HANGS.off)), before: add(at, scale(free, 0.5)) } })
    const s = spots.find((q) => clearBelow(room, q.before))
    return s === undefined ? [] : [{ id: LAMP_ID + 50 + (zone * 12 + i) % 50, at: s.at, zone, on, facing: exact.atan2(-free.x, -free.z), what: 'lamp', rounds: 0 }]
  })
  hung.set(room, all)
  return all
}

/** What stands so in the halls of this level now, and hangs so under the landing, for whoever carries none. */
export const lampsNow = (level: BreachLevel, b: Partial<Pick<BreachState, 'hands'>>): readonly LooseRounds[] =>
  b.hands === undefined || b.hands.lamp !== undefined ? [] : (level.rooms ?? []).flatMap((_, z) => (hallWorkOf(level, z) === undefined ? lampsBy(level, z) : lampIn(level, z) ?? []))

/** Whether he carries one and it burns. */
export const lampBurns = (b: Pick<BreachState, 'hands'>): boolean => b.hands?.lamp?.on === true

/** One tick of its key: pressed, it is out or it burns, at once, whatever his hands are at. */
export function stepLamp(b: BreachState, input: FirstPersonInput, events: GameEvent[]): BreachState {
  const lamp = b.hands?.lamp
  if (lamp === undefined || input.lamp !== true) return b
  events.push({ kind: 'lamp', on: !lamp.on })
  return { ...b, hands: { ...b.hands!, lamp: { on: !lamp.on, at: b.tick, told: true } } }
}
