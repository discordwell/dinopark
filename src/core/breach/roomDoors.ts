/**
 * Branch home/room-art, 2026-12-22: the pressure doors between a keeper room and its tunnels (ROOM_ART.door). They open as you come to them and come down
 * behind you; nothing is ever held up at one, and no animal is ever below to be. 2026-12-23: the leaf goes up into its bulkhead, and by the clock once you are
 * near. It had swung back along the tunnel's wall, as far as you had come: all four fresh players walked against the open leaf or stood before one a hand's
 * width open that never opened farther (two-1, 986 and 1586; two-3, 1543 to 1578; two-4, 1614 and 1629).
 */
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PenId } from '../../contract/ids.ts'
import type { RoomHatch, RoomLevel } from '../../contract/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { distance } from '../geom/vec2.ts'
import { tunnelLegs } from './roomPlace.ts'

/** How far `p` is from the way through a tunnel's bulkhead: from its sill, side to side. */
export function fromDoor(h: RoomHatch, p: Vec2): number {
  const [mouth, on] = tunnelLegs(h)[0]!
  const d = Math.max(1e-6, distance(mouth, on))
  const side = { x: -(on.z - mouth.z) / d, z: (on.x - mouth.x) / d }
  const off = Math.max(-ROOM_ART.door.half, Math.min(ROOM_ART.door.half, (p.x - mouth.x) * side.x + (p.z - mouth.z) * side.z))
  return distance(p, { x: mouth.x + side.x * off, z: mouth.z + side.z * off })
}

/**
 * R371, 2026-12-25 (playtest far-5: "the second time the same with nothing: dull"): as a siren holds, the machine takes its current from the lock of the door he came by, whose bolt goes
 * home for the night: he leaves by another, in a pen he has not seen. Never where that would leave him one way or none: a hall with so many others he can go up by keeps it. On the
 * journey alone. A pen its own tyrannosaurus is up and about in is not counted as a way.
 */
export function boltsBehind(level: Pick<BreachLevel, 'animals'>, room: RoomLevel, came: PenId): PenId | undefined {
  // R402: what hangs in an area's own way has no bolt.
  if (room.hatches.find((h) => h.pen === came)?.own !== undefined) return undefined
  const others = room.hatches.filter((h) => h.pen !== came && !(h.hold === 'held' && level.animals.find((a) => a.pen === h.pen)?.species === 'tyrannosaurus'))
  return room.hall !== undefined && others.length >= ROOM_ART.door.waysLeft ? came : undefined
}

/**
 * 2026-12-26 (playtest far-7: a hall's doors go up by themselves as he walks by and clang shut after him: "startled me each time, then became noise; it robbed the place of some fear"): on the
 * journey a door does it once. Those he has come to stay up from then on, for the night, as he left them. The same list where none is new.
 */
export function doorsLeft(room: RoomLevel, was: readonly number[] | undefined, at: Vec2, bolted: PenId | undefined): readonly number[] | undefined {
  if (room.hall === undefined) return undefined
  const come = room.hatches.flatMap((h, hatch) => (h.pen !== bolted && was?.includes(hatch) !== true && fromDoor(h, at) <= ROOM_ART.door.opens ? [hatch] : []))
  return come.length === 0 ? was : [...(was ?? []), ...come]
}

/**
 * The doors of the zone you are under a tick later, with you at `at` below: how far up each is, 0 shut to 1; and each that set off, or came home, told. The one that is `bolted` stays down; one is
 * `swung` up with nobody at it (sirens.ts); those `left` up stay so, and are so as you come down again.
 */
export function doorsMoved(room: RoomLevel, was: readonly number[] | undefined, at: Vec2, dt: number, events: GameEvent[], bolted?: PenId, swung?: PenId, left?: readonly number[]): readonly number[] {
  const D = ROOM_ART.door
  return room.hatches.map((h, hatch) => {
    const up = was?.[hatch] ?? (was === undefined && h.pen !== bolted && left?.includes(hatch) === true ? 1 : 0)
    const gap = fromDoor(h, at)
    const now = h.pen !== bolted && (h.pen === swung || left?.includes(hatch) === true || gap <= D.opens || (up > 0 && gap < D.shuts)) ? Math.min(1, up + dt / D.seconds) : Math.max(0, up - dt / D.seconds)
    if (up === 0 && now > 0) events.push({ kind: 'roomDoor', hatch, opens: true, at: h.mouth })
    else if (up > 0 && now === 0) events.push({ kind: 'roomDoor', hatch, opens: false, at: h.mouth })
    return now
  })
}
