/**
 * Where his pen marks a keepers' hall on the paper (R445; the coordinating session, 2026-12-27, of the loop that went round all its pens: "nobody can say what it means"): at what he can use, every
 * hatch that leads down to it, and larger where its own way down is (R402). A hall that has none has the larger mark at the hatch with the shortest tunnel to it.
 * (From 2026-12-29 to 2027-01-01 it stood over the hall's own door in the tunnel, and so on top of a ramp whose bars do not open from outside, beside the yard: three of four players looked for the way down in that yard, one for 790 seconds.)
 */
import { distance, type Vec2 } from '../geom/vec2.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { BreachState } from '../../contract/breach.ts'
import { cabinGone, isLift } from '../breach/chair.ts'
import { waysDown } from '../breach/waysDown.ts'
import type { WayIn } from '../data/waysIn.ts'

export interface HallMarks {
  readonly stair: Vec2
  /** The area's own way down, where the stair is that. */
  readonly way?: WayIn
  /** The round doors of its pens, by which one goes down to his tunnels. */
  readonly hatches: readonly Vec2[]
  /** A way down that is used up, struck out. Absent: none is. */
  readonly spent?: { readonly at: Vec2; readonly way: WayIn }
}

/** What of the night a mark goes by. */
export type MarksFrom = Pick<BreachState, 'cables' | 'player' | 'rooms'>

/**
 * `b`: as the night stands. 2027-01-01 (one walked back to the cable station whose cabin had gone down with him, 145 m from the room, and looked 588 s for a door): that station is struck out, and the mark
 * stands at the door he came up by, which opens from outside as well.
 */
export function hallMarks(level: BreachLevel, room: ZoneRoom, b?: MarksFrom): HallMarks {
  const own = room.ways.find((w) => w.own !== undefined), lift = (level.own?.lines ?? []).find(isLift), plain = room.ways.filter((w) => w.own === undefined), hatches = room.pens.filter((h) => h.comesUp === true).map((h) => h.gate.at)
  if (own !== undefined) return { stair: own.door.at, way: own.own!, hatches }
  if (lift !== undefined) {
    const stair = lift.stations[lift.lift.station]!.at
    if (b === undefined || !cabinGone(b)) return { stair, way: 'cable', hatches }
    const by = b.rooms?.upBy?.[level.rooms!.indexOf(room)], door = by === undefined ? undefined : room.ways[by]?.door.at, spent = { at: stair, way: 'cable' as const }
    return door === undefined ? { stair, way: 'cable', hatches, spent } : { stair: door, hatches, spent }
  }
  const door = plain[0]?.door.at, zone = level.rooms?.indexOf(room) ?? -1, downs = waysDown(level).filter((w) => w.zone === zone)
  // The hall's door stands in a tunnel: the nearest round door by which he comes to it.
  const by = door === undefined || !downs.some((w) => w.is === 'tunnel' && w.way === room.ways.indexOf(plain[0]!)) ? undefined : downs.filter((w) => w.is === 'round').sort((a, b) => distance(a.at, door) - distance(b.at, door))[0]
  return { stair: by?.at ?? door ?? room.mast.at, hatches }
}
