/**
 * Branch home/room-art, 2026-12-22: the pressure doors between a keeper room and its tunnels (ROOM_ART.door). They are pushed
 * open as you come and swing to behind you; nothing is ever held up at one, and no animal is ever below to be. How far a
 * door stands open is where you stand and nothing else, so the frame, the sound and a replayed night agree.
 */
import type { GameEvent } from '../../contract/game.ts'
import type { RoomHatch, RoomLevel } from '../../contract/room.ts'
import type { PlayerState } from '../../contract/breach.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'

/** The way out of the room at a tunnel's mouth. */
function outOf(h: RoomHatch): Vec2 {
  const to = h.bend ?? h.at
  const run = { x: to.x - h.mouth.x, z: to.z - h.mouth.z }
  const length = exact.hypot2(run.x, run.z)
  return length > 1e-6 ? { x: run.x / length, z: run.z / length } : { x: 0, z: -1 }
}

/** How far open the door at a tunnel's mouth stands with you at `p` below ground, 0 shut to 1. */
export function doorOpen(h: RoomHatch, p: Vec2): number {
  const D = ROOM_ART.door
  const dir = outOf(h)
  const [dx, dz] = [p.x - h.mouth.x, p.z - h.mouth.z]
  const off = Math.abs(dx * dir.x + dz * dir.z) + D.aside * Math.max(0, Math.abs(dz * dir.x - dx * dir.z) - D.lane)
  const t = Math.min(1, Math.max(0, (D.shut - off) / (D.shut - D.open)))
  return t * t * (3 - 2 * t)
}

/** Each door you set moving, or that came home behind you, between two ticks below. */
export function doorsMoved(room: RoomLevel, before: Pick<PlayerState, 'at' | 'underground'>, now: Pick<PlayerState, 'at' | 'underground'>, events: GameEvent[]): void {
  if (before.underground === null || now.underground === null) return
  const S = ROOM_ART.door.stirs
  room.hatches.forEach((h, hatch) => {
    const [was, is] = [doorOpen(h, before.at), doorOpen(h, now.at)]
    if (was <= S && is > S) events.push({ kind: 'roomDoor', hatch, opens: true, at: h.mouth })
    else if (was > S && is <= S) events.push({ kind: 'roomDoor', hatch, opens: false, at: h.mouth })
  })
}
