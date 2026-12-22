/**
 * lane/room, 2026-12-20: prototype 1's zone room in the first-person frame (src/contract/room.ts). Branch home/room-art,
 * 2026-12-22: its real look, laid by roomPieces.ts and named there (ART). Absent `BreachLevel.room` every function here
 * gives nothing, so a night without `&room=1` draws as it did.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomHatch, RoomView } from '../../contract/room.ts'
import type { EntityView, Keycap, Vec3 } from '../../contract/view.ts'
import { atLever, hatchInReach, watched } from '../breach/room.ts'
import { inTheRoom, panelBox } from '../breach/roomPlace.ts'
import { KEEPER_GATE, ROOM, ROOM_LOOK } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'
import { ART, FLOOR_Y, facingAlong, plateOf, roomPieces } from './roomPieces.ts'
import * as exact from '../geom/exactMath.ts'

/** Whether you are below ground under the zone's room (in a tunnel or the room). */
export const belowRoom = (level: BreachLevel, b: Pick<BreachState, 'player'>): boolean => level.room !== undefined && b.player.underground !== null

/** The eye's drop under the ground while below (the camera stands on the tunnel's floor), 0 above. */
export const eyeDrop = (level: BreachLevel, b: Pick<BreachState, 'player'>): number => (belowRoom(level, b) ? FLOOR_Y : 0)

/** A pen of the zone: its fence stands whole and its gate shut, whatever today's night did to it (withRoom's colliders). */
export const zonePen = (level: BreachLevel, pen: number): boolean => level.room?.hatches.some((h) => h.pen === pen) ?? false

/**
 * The drawn fences of the zone's pens stop either side of each keeper's gate (ROOM_LOOK.wicketSpanMetres, the gate's own
 * piece of fence drawn with it). `entities` are a pen's fence pieces as firstPersonView's penEntities lays them.
 */
export function keeperGaps(level: BreachLevel, entities: readonly EntityView[]): EntityView[] {
  const room = level.room
  if (room === undefined) return [...entities]
  const half = ROOM_LOOK.wicketSpanMetres / 2
  return entities.flatMap((e) => {
    const m = /^pen:(\d+):fence:/.exec(e.key)
    if (m === null || e.length === null) return [e]
    const h = room.hatches.find((x) => x.pen === Number(m[1]))
    if (h === undefined) return [e]
    const alongX = Math.abs(exact.sin(e.facing)) < 0.5
    const [along, across, gAlong, gAcross] = alongX ? [e.at.x, e.at.z, h.gate.at.x, h.gate.at.z] : [e.at.z, e.at.x, h.gate.at.z, h.gate.at.x]
    if (Math.abs(across - gAcross) > 0.5 || Math.abs(gAlong - along) > e.length / 2) return [e]
    const pieces: [number, number][] = [[along - e.length / 2, gAlong - half], [gAlong + half, along + e.length / 2]]
    return pieces.filter(([a, b]) => b - a > 0.5).map(([a, b], i) => ({
      ...e,
      key: `${e.key}:keeper${i}`,
      at: alongX ? v3((a + b) / 2, e.at.y, e.at.z) : v3(e.at.x, e.at.y, (a + b) / 2),
      length: b - a,
    }))
  })
}

/** What stands still: the mast, the room's shell, each tunnel (roomPieces.ts). */
export function roomScenery(level: BreachLevel): EntityView[] {
  return level.room === undefined ? [] : roomPieces(level, level.room)
}

/** The kinds a window shows (the hatch's underside variants): grass and rain, then a raptor, a crested one, a large one. */
const AT_WINDOW: Readonly<Record<string, number>> = { velociraptor: 2, dilophosaurus: 3 }

/** What the window of hatch `i` shows from below: 1 grass and rain, else the animal standing nearest it (ROOM.windowMetres). */
export function windowOf(level: BreachLevel, b: Pick<BreachState, 'actors'>, i: number): number {
  const h = level.room?.hatches[i]
  if (h === undefined || !watched(level, b, i)) return 1
  const near = b.actors.filter((a) => a.mode !== 'dead').reduce((p, a) => (distance(a.at, h.at) < distance(p.at, h.at) ? a : p))
  return AT_WINDOW[near.kind] ?? 4
}

/** The way a hatch's wheel and slope face as drawn: toward its keeper's gate, where you come from. */
const hatchFacing = (h: RoomHatch): number => facingAlong({ x: h.gate.at.x - h.at.x, z: h.gate.at.z - h.at.z })

const ease = (t: number): number => {
  const k = Math.min(1, Math.max(0, t))
  return k * k * (3 - 2 * k)
}

/** What moves: the hatches (their wheel, their lid, their window from below), the keeper's gates, the all-clear. */
export function roomEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return []
  const out: EntityView[] = []
  const below = belowRoom(level, b)
  room.hatches.forEach((h, i) => {
    const turn = Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds)
    const hatch = night.hatches[i]
    const age = hatch === undefined ? 0 : (b.tick - hatch.since) / TICK_HZ
    const lid = hatch?.state === 'ajar' ? { clip: 'open' as const, clipTime: ROOM_ART.lid.ajar * ease(age / ROOM_ART.lid.seconds) } : { clip: 'turn' as const, clipTime: turn }
    out.push(entity(`room:hatch:${i}`, ART.hatch, at3(h.at, 0), { facing: hatchFacing(h), variant: below ? windowOf(level, b, i) : 0, ...lid }))
    const swung = night.gates[i]
    const since = swung === null || swung === undefined ? Infinity : (b.tick - swung) / TICK_HZ
    const gate = h.hold === 'out' ? { clip: 'bent' as const, clipTime: 0 } : since < KEEPER_GATE.openSeconds ? { clip: 'open' as const, clipTime: 0.6 * (1 - since / KEEPER_GATE.openSeconds) } : { clip: 'closed' as const, clipTime: 0 }
    out.push(entity(`room:wicket:${i}`, ART.wicket, at3(h.gate.at, 0), { facing: facingAlong(forward(h.gate.facing)), variant: 200 + plateOf(level, h), ...gate }))
  })
  const toWall = forward(room.lever.facing)
  const panel = panelBox(room)
  const panelAt = { x: (panel.min.x + panel.max.x) / 2, z: (panel.min.z + panel.max.z) / 2 }
  const share = Math.min(1, night.lever / ROOM.leverSeconds)
  const clip = night.thrownAt !== undefined ? { clip: 'dead' as const, clipTime: (b.tick - night.thrownAt) / TICK_HZ } : share > 0 ? { clip: 'hold' as const, clipTime: share } : { clip: 'on' as const, clipTime: 0 }
  out.push(entity('room:clear', ART.clear, at3(panelAt, FLOOR_Y), { facing: facingAlong({ x: -toWall.x, z: -toWall.z }), ...clip }))
  return out
}

/**
 * The eye on a hatch's ladder (ROOM_ART.climb), or null where you stand on your feet. From below, E at the foot opens the
 * lid a hand's width (stepRoom) and the eye climbs to its window; walking off takes it down again. Down from the pen, it
 * comes down the ladder looking up at the lid as it shuts; out into the pen, it rises past the lid. A picture only: the
 * rules hold you at the ladder's foot, or where you step off, all the while.
 */
export function ladderEye(level: BreachLevel, b: BreachState, standing: { readonly at: Vec3; readonly yaw: number; readonly pitch: number }): { readonly at: Vec3; readonly yaw: number; readonly pitch: number } | null {
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return null
  const C = ROOM_ART.climb
  const i = room.hatches.reduce((best, h, k) => (distance(h.at, b.player.at) < distance(room.hatches[best]!.at, b.player.at) ? k : best), 0)
  const h = room.hatches[i]!
  const hatch = night.hatches[i]!
  const off = distance(h.at, b.player.at)
  const age = (b.tick - hatch.since) / TICK_HZ
  const facing = hatchFacing(h)
  const [s, c] = [exact.sin(facing), exact.cos(facing)]
  const place = ([x, y, z]: readonly [number, number, number]): Vec3 => v3(h.at.x + x * c + z * s, y, h.at.z - x * s + z * c)
  const eye = place(ROOM_ART.sight.eye)
  if (!belowRoom(level, b)) {
    if (hatch.state !== 'shut' || hatch.since <= 0 || age >= C.outSeconds || off > ROOM.upStepMetres + 0.5 || (night.wheels[i] ?? 0) < ROOM.wheelSeconds) return null
    const k = 1 - ease(age / C.outSeconds)
    return k <= 0 ? null : { at: mix(standing.at, eye, k), yaw: standing.yaw, pitch: standing.pitch }
  }
  const near = 1 - ease((off - C.near) / (C.far - C.near))
  const k = near * (hatch.state === 'ajar' ? ease(age / C.upSeconds) : 1 - ease(age / C.downSeconds))
  if (k <= 0) return null
  const target = place(ROOM_ART.sight.target)
  const d = { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z }
  const yaw = exact.atan2(-d.x, -d.z)
  const pitch = exact.atan2(d.y, exact.hypot2(d.x, d.z))
  const turn = exact.atan2(exact.sin(yaw - standing.yaw), exact.cos(yaw - standing.yaw))
  const at = mix(standing.at, eye, k)
  // Hand over hand: the eye sinks a little at each rung.
  const rungs = Math.abs(exact.sin(k * 5 * Math.PI)) * C.sag
  return { at: v3(at.x, at.y - rungs, at.z), yaw: standing.yaw + turn * ease(2 * k), pitch: standing.pitch + (pitch - standing.pitch) * ease(2 * k) }
}
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => v3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)
const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)

/** The frame's `room`: below or not, in the room, each hatch's turn, hand's width and glass, the lever. */
export function roomViewOf(level: BreachLevel, b: BreachState): RoomView | undefined {
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return undefined
  const below = belowRoom(level, b)
  return {
    below,
    inRoom: below && inTheRoom(room, b.player.at),
    hatches: room.hatches.map((_, i) => ({ turn: Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds), ajar: night.hatches[i]?.state === 'ajar', watched: watched(level, b, i) })),
    lever: { share: Math.min(1, night.lever / ROOM.leverSeconds), thrown: night.thrownAt !== undefined },
  }
}

/**
 * The room's keycaps (09 section 14 step 7: "The E key cap shows once at the wheel and once at the lever"): E held at a
 * hatch's wheel until the first wheel has been turned all the way, and E held at the lever until it is thrown. Null where
 * the room has none to show (the night's own keycaps then stand).
 */
export function roomKeycaps(level: BreachLevel, b: BreachState): Keycap[] | null {
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return null
  if (atLever(room, b.player) && night.thrownAt === undefined) {
    const face = add(room.lever.at, scale(forward(room.lever.facing), ROOM.leverOffWallMetres - ROOM.panel.deepMetres))
    return [{ keys: ['E'], at: v3(face.x, FLOOR_Y + ROOM_LOOK.leverKeyMetres, face.z), hold: true }]
  }
  const i = b.player.underground === null ? hatchInReach(room, b.player) : -1
  if (i >= 0 && night.wheels.every((w) => w < ROOM.wheelSeconds)) {
    const h = room.hatches[i]!
    return [{ keys: ['E'], at: v3(h.at.x, ROOM_LOOK.wheelKeyMetres, h.at.z), hold: true }]
  }
  return null
}

/** The bar under the crosshair while a wheel or the lever is held part way (the night's own holds show theirs). */
export function roomHoldShare(level: BreachLevel, b: BreachState): number | null {
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined || !b.useHeld) return null
  if (atLever(room, b.player) && night.thrownAt === undefined) return Math.min(1, night.lever / ROOM.leverSeconds)
  const i = b.player.underground === null ? hatchInReach(room, b.player) : -1
  const w = i >= 0 ? (night.wheels[i] ?? 0) : ROOM.wheelSeconds
  return w < ROOM.wheelSeconds ? w / ROOM.wheelSeconds : null
}
