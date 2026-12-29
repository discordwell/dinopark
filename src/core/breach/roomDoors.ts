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
import { distance, dot, length, scale, sub } from '../geom/vec2.ts'
import { tunnelLegs } from './roomPlace.ts'

/** How far `p` is from the way through a tunnel's bulkhead, side to side: from its sill, or `deep` metres into it. */
export function fromDoor(h: RoomHatch, p: Vec2, deep = 0): number {
  const [mouth, on] = tunnelLegs(h)[0]!
  const d = Math.max(1e-6, distance(mouth, on))
  const side = { x: -(on.z - mouth.z) / d, z: (on.x - mouth.x) / d }
  const off = Math.max(-ROOM_ART.door.half, Math.min(ROOM_ART.door.half, (p.x - mouth.x) * side.x + (p.z - mouth.z) * side.z))
  return distance(p, { x: mouth.x + side.x * off + ((on.x - mouth.x) / d) * deep, z: mouth.z + side.z * off + ((on.z - mouth.z) / d) * deep })
}

/**
 * R371, 2026-12-25 (playtest far-5: "the second time the same with nothing: dull"): the lock of the door he came by hangs on the wires he tears out, whose bolt goes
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
 * journey a door does it once. Those he has opened stay up from then on, for the night, as he left them. The same list where none is new.
 */
export function doorsLeft(room: RoomLevel, was: readonly number[] | undefined, bolted: PenId | undefined, now: DoorsNow | undefined): readonly number[] | undefined {
  if (room.hall === undefined) return undefined
  const come = room.hatches.flatMap((h, hatch) => (h.pen !== bolted && was?.includes(hatch) !== true && (now?.plates?.[hatch] ?? 0) >= 1 ? [hatch] : []))
  return come.length === 0 ? was : [...(was ?? []), ...come]
}

/** How the doors of a zone stand (RoomsNight.doors, .plates). */
export interface DoorsNow { readonly doors?: readonly number[]; readonly plates?: readonly number[] }
/** What there is about them beside where he is: the way he would go, a step of any length, and whether he runs; the pen whose door is `bolted`; the one `swung` up with nobody at it (silences.ts); those `left` up. */
export interface DoorsAsked { readonly goes?: Vec2; readonly runs?: boolean; readonly bolted?: PenId | undefined; readonly swung?: PenId | undefined; readonly left?: readonly number[] | undefined }

/** The pens whose doors he cannot go through as they stand: the one that is bolted, and every one with a plate that is not up far enough yet (ROOM_ART.door.plate). */
export function barredBy(room: RoomLevel, now: DoorsNow | undefined, bolted: PenId | undefined, left: readonly number[] | undefined): ReadonlyMap<PenId, number> {
  const up = (hatch: number): number => now?.doors?.[hatch] ?? (now?.doors === undefined && left?.includes(hatch) === true ? 1 : 0)
  return new Map(room.hatches.flatMap((h, hatch) => (h.pen === bolted ? [[h.pen, 0] as const] : h.own === undefined && up(hatch) < ROOM_ART.door.plate.through ? [[h.pen, (now?.plates?.[hatch] ?? 0) > 0 ? ROOM_ART.door.plate.stands : 0] as const] : [])))
}

/** Whether he is where his hand is on its plate, or is coming to it. */
export const atPlate = (h: RoomHatch, p: Vec2): boolean => fromDoor(h, p, ROOM_ART.door.plate.hub[1]) <= ROOM_ART.door.plate.reach

/**
 * Whether one who would go `goes` from `at` goes for the way through a door, from whichever side: straight on he comes between its frames. 583 (2026-12-27, far-11: "pen doors swing open by themselves as I creep past, three
 * times, groaning, with a sleeper in the room"): he who goes by it does not.
 */
/** Whether he goes away from a door, back the way he has come to it. */
function goesFrom(h: RoomHatch, at: Vec2, goes: Vec2 | undefined): boolean {
  if (goes === undefined || length(goes) < 1e-9) return false
  const [mouth, on] = tunnelLegs(h)[0]!, way = sub(on, mouth), out = dot(sub(at, mouth), way) / Math.max(1e-6, length(way)) - ROOM_ART.door.plate.hub[1]
  return dot(goes, way) * out > 0
}
function goesFor(h: RoomHatch, at: Vec2, goes: Vec2 | undefined): boolean {
  if (goes === undefined || length(goes) < 1e-9) return false
  const [mouth, on] = tunnelLegs(h)[0]!, way = scale(sub(on, mouth), 1 / Math.max(1e-6, distance(mouth, on))), aside = { x: way.z, z: -way.x }, step = scale(goes, 1 / length(goes)), from = sub(at, mouth)
  const off = dot(from, way) - ROOM_ART.door.plate.hub[1], ahead = off < 0 ? dot(step, way) : -dot(step, way)
  const { half, plate } = ROOM_ART.door, across = dot(from, aside)
  // Close before it whoever pushes at it means it, however aslant.
  if (Math.abs(off) <= plate.reach && Math.abs(across) <= half) return ahead > 0.3
  return ahead > 0.5 && Math.abs(across + (dot(step, aside) * Math.abs(off)) / ahead) <= half
}

/**
 * The doors of the zone you are under a tick later, with you at `at` below: how far up each is, 0 shut to 1; and each that set off, or came home, told. The one that is `bolted` stays down; one is
 * `swung` up with nobody at it (silences.ts); those `left` up stay so, and are so as you come down again. 545: every one that has a plate is pushed open first, by him who goes for it; once he has it in
 * it goes on filling while he is by it and does not go from it, and left half full it stays so. (Until 2026-12-28 only while he stood still or went straight for it: where a tunnel turns two metres behind its door he was held off the leaf at
 * the corner, aslant to it, and it filled no more: a scripted player pushed there for six hours.)
 */
export function doorsMoved(room: RoomLevel, was: DoorsNow | undefined, at: Vec2, dt: number, events: GameEvent[], { goes, runs, bolted, swung, left }: DoorsAsked = {}): Required<DoorsNow> {
  const D = ROOM_ART.door, P = D.plate, plates: number[] = []
  const doors = room.hatches.map((h, hatch) => {
    const stays = h.pen !== bolted && (h.pen === swung || left?.includes(hatch) === true)
    const up = was?.doors?.[hatch] ?? (was?.doors === undefined && stays && h.pen !== swung ? 1 : 0)
    const gap = fromDoor(h, at), had = was?.plates?.[hatch] ?? 0
    let turned = 1
    if (h.own === undefined && !stays && up === 0) {
      turned = had
      if (h.pen !== bolted && atPlate(h, at) && had < 1 && (goesFor(h, at, goes) || (had > 0 && !goesFrom(h, at, goes)))) {
        turned = Math.min(1, had + dt / (runs === true ? P.runs : P.seconds))
        // Heard as it goes in, and once.
        if (had === 0) events.push({ kind: 'doorPlate', hatch, at: h.mouth })
      }
    }
    const seconds = h.own === undefined ? P.lifts : D.seconds, means = goesFor(h, at, goes) || gap <= D.near
    const now = h.pen !== bolted && turned >= 1 && (stays || (up > 0 ? gap < D.shuts : gap <= D.opens && (h.own === undefined || means))) ? Math.min(1, up + dt / seconds) : Math.max(0, up - dt / seconds)
    if (up === 0 && now > 0) events.push({ kind: 'roomDoor', hatch, opens: true, at: h.mouth })
    else if (up > 0 && now === 0) events.push({ kind: 'roomDoor', hatch, opens: false, at: h.mouth })
    // His, that is: pushed by him, or gone up to while it stood open; what swings up in the dark is not (silences.ts), and comes down again.
    const his = had >= 1 || left?.includes(hatch) === true || (h.pen !== swung && now > 0 && gap <= D.opens && (up === 0 || means))
    plates.push(now === 0 && (up > 0 || h.pen === bolted) ? 0 : h.own === undefined && turned < 1 ? turned : his ? 1 : 0)
    return now
  })
  return { doors, plates }
}
