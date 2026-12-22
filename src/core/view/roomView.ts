/**
 * lane/room, 2026-12-20: prototype 1's zone room in the first-person frame (src/contract/room.ts). Branch home/room-art,
 * 2026-12-22: its real look, laid by roomPieces.ts and named there (ART). Absent `BreachLevel.room` and `rooms` every function
 * here gives nothing, so a night without `&room=1` or `&rooms=1` draws as it did.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomHatch, RoomNight, RoomView } from '../../contract/room.ts'
import type { EntityView, Keycap, LampView, OpeningMoment, Vec3 } from '../../contract/view.ts'
import type { PenId } from '../../contract/ids.ts'
import { atLever, hatchInReach, watched } from '../breach/room.ts'
import { gateAt, hatchAt, machineAt, moveShare } from '../breach/rooms.ts'
import { furnitureOf } from '../breach/roomFurniture.ts'
import { hatchOfPen, inTheRoom, roomBelow } from '../breach/roomPlace.ts'
import { PLAYER } from '../data/breach.ts'
import { ALL_CLEAR, HATCH_PEEK, KEEPER_EARS, KEEPER_GATE, ROOM, ROOM_LOOK } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { TICK_HZ } from '../data/scale.ts'
import { WARNING } from '../data/look.ts'
import { CLEAR_SOUND, KEEPER_SOUND } from '../data/sound.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'
import { ART, FLOOR_Y, facingAlong, plateOf, roomDoors, roomLife, roomPieces } from './roomPieces.ts'
import * as exact from '../geom/exactMath.ts'

/**
 * Whether you are below ground under a zone's room (in a tunnel or the room, on its ladder). home/rooms: not once your eye is out from
 * under the lid, whichever way you are going.
 */
export const belowRoom = (level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): boolean =>
  b.player.underground !== null && (level.rooms === undefined ? level.room !== undefined : eyeDrop(level, b) < UNDER_LID)

/** home/rooms: the drop that puts the eye at the lid's gap (HATCH_PEEK), and the one past which the pen's ground is over it. */
const AT_LID = HATCH_PEEK.eyeMetres - PLAYER.eyeHeight
const UNDER_LID = AT_LID - 0.7

/** The eye's drop under the ground while below (the camera stands on the tunnel's floor), 0 above. home/rooms: and on the way between, on a ladder. */
export function eyeDrop(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): number {
  if (level.rooms === undefined) return level.room !== undefined && b.player.underground !== null ? FLOOR_Y : 0
  const move = b.rooms?.move
  if (move !== undefined && move.kind !== 'gate') {
    const [from, to] = move.kind === 'down' ? [0, FLOOR_Y] : move.kind === 'peek' ? [FLOOR_Y, AT_LID] : move.kind === 'back' ? [AT_LID, FLOOR_Y] : [AT_LID, 0]
    const t = moveShare(move, b.tick)
    return from + (to - from) * (move.kind === 'up' ? t : t * t * (3 - 2 * t))
  }
  return b.rooms?.peek !== undefined ? AT_LID : b.player.underground !== null ? FLOOR_Y : 0
}

/** A pen of the zone: its fence stands whole and its gate shut, whatever today's night did to it (withRoom's colliders, layZones'). */
export const zonePen = (level: BreachLevel, pen: number): boolean =>
  level.rooms === undefined ? (level.room?.hatches.some((h) => h.pen === pen) ?? false) : hatchOfPen(level, pen as PenId)?.at.fence === 'whole'

// ---------------------------------------------------------------- one zone at a time (home/rooms)

const oneMemo = new WeakMap<BreachLevel, readonly BreachLevel[]>()
/** The level with one of its zones as the prototype's one room, which every piece below is drawn for: a zone's number in, that zone's level out. */
function asOne(level: BreachLevel, zone: number): BreachLevel {
  let all = oneMemo.get(level)
  if (all === undefined) {
    const { rooms, ...rest } = level
    oneMemo.set(level, (all = (rooms ?? []).map((room) => ({ ...rest, room }))))
  }
  return all[zone]!
}
/** The state as that zone's level has it: its wheels, its hatches, and its all-clear as the prototype's lever. */
function nightOfOne(b: BreachState, zone: number): BreachState {
  const z = b.rooms!.zones[zone]!
  return { ...b, room: { ...z, lever: (z.lever * ROOM.leverSeconds) / ALL_CLEAR.seconds } }
}
/** A zone's pieces under names of its own. */
const named = (zone: number, pieces: readonly EntityView[]): EntityView[] => pieces.map((e) => ({ ...e, key: `zone${zone}:${e.key}` }))
const insideMemo = new WeakMap<BreachLevel, EntityView[]>()

/**
 * home/rooms: what of the zones is drawn this tick: above, the hatches, keeper's gates and masts near enough to be seen (ROOM_LOOK.seenMetres);
 * below, the zone you are under, whole. A mast's lamp burns once its all-clear is signalled.
 */
function zonesEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const under = hatchOfPen(level, b.player.underground)
  const below = belowRoom(level, b)
  // Under the lid the block and the lid are round your own head.
  const lid = b.rooms!.peek ?? (b.rooms!.move?.kind === 'gate' ? undefined : b.rooms!.move)
  return level.rooms!.flatMap((room, z) => {
    if (below && under?.zone !== z) return []
    const one = asOne(level, z)
    const out: EntityView[] = []
    if (below) {
      let inside = insideMemo.get(one)
      if (inside === undefined) insideMemo.set(one, (inside = named(z, roomScenery(one).filter((e) => e.key !== 'room:mast'))))
      out.push(...inside)
    }
    const moving = roomEntities(one, nightOfOne(b, z)).filter((e) => {
      const m = /^room:(hatch|wicket|glass|panel)(?::(\d+))?$/.exec(e.key)
      if (m === null) return true
      if (m[1] === 'panel') return below
      const h = room.hatches[Number(m[2])]!
      if (m[1] === 'wicket' && h.fence === 'broken') return false
      if (m[1] === 'hatch' && lid !== undefined && lid.zone === z && lid.hatch === Number(m[2]) && !below) return false
      return below ? m[1] !== 'wicket' : distance(m[1] === 'wicket' ? h.gate.at : h.at, b.player.at) <= ROOM_LOOK.seenMetres
    })
    out.push(...named(z, moving))
    // The bed and its heat lamp, in every pen whose fence stands (ZoneHatch.bed): turned so the lamp hangs in from the far side.
    if (!below) room.hatches.forEach((h, i) => { if (h.bed !== undefined && distance(h.bed, b.player.at) <= ROOM_LOOK.seenMetres) out.push(entity(`zone${z}:bed:${i}`, ART.bed, at3(h.bed, 0), { facing: facingAlong({ x: h.at.x - h.bed.x, z: h.at.z - h.bed.z }) })) })
    if (!below && distance(room.mast.at, b.player.at) <= ROOM_LOOK.seenMetres) out.push(entity(`zone${z}:mast`, ART.mast, at3(room.mast.at, 0), { variant: b.rooms!.zones[z]!.thrownAt === undefined ? 1 : 0 }))
    return out
  })
}

/**
 * The drawn fences of the zone's pens stop either side of each keeper's gate (ROOM_LOOK.wicketSpanMetres, the gate's own
 * piece of fence drawn with it). `entities` are a pen's fence pieces as firstPersonView's penEntities lays them.
 */
export function keeperGaps(level: BreachLevel, entities: readonly EntityView[]): EntityView[] {
  const gates = level.rooms === undefined ? level.room?.hatches : level.rooms.flatMap((r) => r.hatches.filter((h) => h.fence === 'whole'))
  if (gates === undefined) return [...entities]
  const half = ROOM_LOOK.wicketSpanMetres / 2
  return entities.flatMap((e) => {
    const m = /^pen:(\d+):fence:/.exec(e.key)
    if (m === null || e.length === null) return [e]
    const h = gates.find((x) => x.pen === Number(m[1]))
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

/** The all-clear's variant (keeper.clear): a bolt on the town's gate for each keeper room, which is this one's, which are drawn. */
function boltsOf(b: Pick<BreachState, 'rooms'>, night: RoomNight): number {
  const zones = b.rooms?.zones
  if (zones === undefined) return 0
  const own = Math.max(0, zones.findIndex((z) => z.hatches === night.hatches))
  return zones.length + 10 * own + 100 * zones.reduce((bits, z, i) => (i !== own && z.thrownAt !== undefined ? bits | (1 << i) : bits), 0)
}

/** What moves: the hatches (their wheel, their lid, their window from below), the keeper's gates, the all-clear. */
export function roomEntities(level: BreachLevel, b: BreachState): EntityView[] {
  if (level.rooms !== undefined && b.rooms !== undefined) return zonesEntities(level, b)
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return []
  const out: EntityView[] = []
  const below = belowRoom(level, b)
  room.hatches.forEach((h, i) => {
    const turn = Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds)
    const hatch = night.hatches[i]
    const age = hatch === undefined ? 0 : (b.tick - hatch.since) / TICK_HZ
    // A hand's width, and from the pen, with E held on, right up as you go (ROOM.ajarSeconds).
    const L = ROOM_ART.lid
    const up = !below && b.useHeld ? ease((age - L.swingsAt) / (ROOM.ajarSeconds - L.swingsAt)) : 0
    const lid = hatch?.state === 'ajar' ? { clip: 'open' as const, clipTime: L.ajar * ease(age / L.seconds) + (1 - L.ajar) * up } : { clip: 'turn' as const, clipTime: turn }
    out.push(entity(`room:hatch:${i}`, ART.hatch, at3(h.at, 0), { facing: hatchFacing(h), variant: below ? windowOf(level, b, i) : 0, ...lid }))
    const swung = night.gates[i]
    const since = swung === null || swung === undefined ? Infinity : (b.tick - swung) / TICK_HZ
    const gate = h.hold === 'out' ? { clip: 'bent' as const, clipTime: 0 } : since < KEEPER_GATE.openSeconds ? { clip: 'open' as const, clipTime: 0.6 * (1 - since / KEEPER_GATE.openSeconds) } : { clip: 'closed' as const, clipTime: 0 }
    out.push(entity(`room:wicket:${i}`, ART.wicket, at3(h.gate.at, 0), { facing: facingAlong(forward(h.gate.facing)), variant: 200 + plateOf(level, h), ...gate }))
  })
  if (below) out.push(...roomDoors(level, room, b.player.at), ...roomLife(level, room, b.tick / TICK_HZ, night.thrownAt !== undefined))
  const toWall = forward(room.lever.facing)
  const panelAt = add(room.lever.at, scale(toWall, ROOM.leverOffWallMetres - ROOM_ART.clearBack))
  const share = Math.min(1, night.lever / ROOM.leverSeconds)
  const clip = night.thrownAt !== undefined ? { clip: 'dead' as const, clipTime: (b.tick - night.thrownAt) / TICK_HZ } : share > 0 ? { clip: 'hold' as const, clipTime: share } : { clip: 'on' as const, clipTime: 0 }
  out.push(entity('room:panel', ART.clear, at3(panelAt, FLOOR_Y), { variant: boltsOf(b, night), facing: facingAlong({ x: -toWall.x, z: -toWall.z }), ...clip }))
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
  if (level.rooms !== undefined || room === undefined || night === undefined) return null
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

/** home/rooms: the heat lamps over the pens' beds; signalled, a zone's mast lamp burns white over it, as the park's do by day. Below, each lamp is its own piece's light (roomPieces.ts). */
export function roomLamps(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): LampView[] {
  if (level.rooms === undefined || belowRoom(level, b)) return []
  const beds = level.rooms.flatMap((r, z) => r.hatches.flatMap((h, i): LampView[] => (h.bed === undefined || distance(h.bed, b.player.at) > ROOM_LOOK.seenMetres ? [] : [{ key: `lamp:bed:${z}:${i}`, at: v3(h.bed.x, 0, h.bed.z), lightY: ROOM_LOOK.bedLampMetres, colour: ROOM_LOOK.bedLampColour, on: true }])))
  return beds.concat(level.rooms.flatMap((r, z) => (b.rooms?.zones[z]?.thrownAt === undefined ? [] : [{ key: `lamp:mast:${z}`, at: v3(r.mast.at.x, ROOM_LOOK.mastLampMetres, r.mast.at.z), colour: ROOM_LOOK.lampColour, on: true }])))
}

/** The frame's `room`: below or not, in the room, each hatch's turn, hand's width and glass, the lever. */
export function roomViewOf(level: BreachLevel, b: BreachState): RoomView | undefined {
  if (level.rooms !== undefined && b.rooms !== undefined) {
    // The zone you are under, or the one whose hatch is nearest: its pieces, as the prototype's.
    const zone = hatchOfPen(level, b.player.underground)?.zone ?? level.rooms.reduce((best, r, z) => (distance(r.mast.at, b.player.at) < distance(level.rooms![best]!.mast.at, b.player.at) ? z : best), 0)
    const one = roomViewOf(asOne(level, zone), nightOfOne(b, zone))
    if (one === undefined) return undefined
    const below = belowRoom(level, b)
    const move = b.rooms.move
    const share = move === undefined ? 0 : moveShare(move, b.tick)
    const lid = b.rooms.peek !== undefined ? 1 : move?.kind === 'peek' && !below ? 1 : move?.kind === 'back' && !below ? 1 : move?.kind === 'up' ? 1 - share : 0
    return { ...one, below, inRoom: below && inTheRoom(level.rooms[zone]!, b.player.at), at: level.rooms[zone]!.hatches.map((h) => ({ x: h.at.x, z: h.at.z })), ...(lid > 0 ? { lid } : {}) }
  }
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return undefined
  const below = belowRoom(level, b)
  return {
    below,
    inRoom: below && inTheRoom(room, b.player.at),
    hatches: room.hatches.map((_, i) => ({ turn: Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds), ajar: night.hatches[i]?.state === 'ajar', watched: watched(level, b, i) })),
    lever: { share: Math.min(1, night.lever / ROOM.leverSeconds), thrown: night.thrownAt !== undefined },
    at: room.hatches.map((h) => ({ x: h.at.x, z: h.at.z })),
  }
}

/** How high the all-clear's E stands on its face from `metres` off: on the crank's rim, and up toward the eye as you come against it, so it stays in the frame (the step-mode walk, 2026-12-20, frame 271). */
const machineKey = (metres: number): number => Math.max(ROOM_LOOK.leverKeyMetres, PLAYER.eyeHeight - 0.34 * metres)

/**
 * The room's keycaps (09 section 14 step 7: "The E key cap shows once at the wheel and once at the lever"): E held at a
 * hatch's wheel until the first wheel has been turned all the way, and E held at the lever until it is thrown. Null where
 * the room has none to show (the night's own keycaps then stand).
 */
export function roomKeycaps(level: BreachLevel, b: BreachState): Keycap[] | null {
  if (level.rooms !== undefined) return b.rooms === undefined ? null : zonesKeycaps(level, b)
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return null
  if (atLever(room, b.player) && night.thrownAt === undefined) {
    const face = add(room.lever.at, scale(forward(room.lever.facing), ROOM.leverOffWallMetres - ROOM.panel.deepMetres))
    return [{ keys: ['E'], at: v3(face.x, FLOOR_Y + machineKey(distance(face, b.player.at)), face.z), hold: true }]
  }
  // The land world: at a keepers' gate too, by its push bar, until the first has swung: a wall stands either side of it there, and nothing else says it opens.
  if (level.land !== undefined && b.player.underground === null && night.gates.every((t) => t === null)) {
    const h = room.hatches.find((x) => x.hold !== 'out' && distance(b.player.at, x.gate.at) <= KEEPER_GATE.reachMetres)
    if (h !== undefined) return [{ keys: ['E'], at: v3(h.gate.at.x, ROOM_LOOK.wheelKeyMetres, h.gate.at.z) }]
  }
  const i = b.player.underground === null ? hatchInReach(room, b.player) : -1
  if (i >= 0 && night.wheels.every((w) => w < ROOM.wheelSeconds)) {
    const h = room.hatches[i]!
    return [{ keys: ['E'], at: v3(h.at.x, ROOM_LOOK.wheelKeyMetres, h.at.z), hold: true }]
  }
  return null
}

/** Branch home/room-art: the turns the hand has made on a hatch's wheel or the all-clear's crank (ROOM_ART.grip), or null with nothing in it. */
export function roomGrip(level: BreachLevel, b: BreachState): number | null {
  const share = b.useHeld ? roomHoldShare(level, b) : null
  if (share === null) return null
  const of = b.player.underground === null ? ROOM_ART.grip.wheel : ROOM_ART.grip.crank
  return of.from + of.turns * share
}

/** The bar under the crosshair while a wheel or the lever is held part way (the night's own holds show theirs). */
export function roomHoldShare(level: BreachLevel, b: BreachState): number | null {
  if (level.rooms !== undefined && b.rooms !== undefined) {
    const z = machineAt(level, b)
    if (z !== null) return b.rooms.zones[z]!.lever > 0 ? Math.min(1, b.rooms.zones[z]!.lever / ALL_CLEAR.seconds) : null
    const x = b.player.underground === null && b.useHeld ? hatchAt(level, b.player) : null
    const w = x === null ? ROOM.wheelSeconds : b.rooms.zones[x.zone]!.wheels[x.hatch]!
    return w < ROOM.wheelSeconds ? w / ROOM.wheelSeconds : null
  }
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined || !b.useHeld) return null
  if (atLever(room, b.player) && night.thrownAt === undefined) return Math.min(1, night.lever / ROOM.leverSeconds)
  const i = b.player.underground === null ? hatchInReach(room, b.player) : -1
  const w = i >= 0 ? (night.wheels[i] ?? 0) : ROOM.wheelSeconds
  return w < ROOM.wheelSeconds ? w / ROOM.wheelSeconds : null
}

/**
 * home/rooms: E, the first time each thing is there to be done and never once it has been: at a keeper's gate, held at a hatch's wheel,
 * at the foot of a ladder and under its lid, and held at the all-clear until one has been signalled.
 */
function zonesKeycaps(level: BreachLevel, b: BreachState): Keycap[] | null {
  const rooms = b.rooms!
  const all = rooms.zones
  if (rooms.move !== undefined) return []
  // Under the lid the first time: out, or down again, where you look.
  if (rooms.peek !== undefined) {
    if (rooms.outs !== undefined) return []
    const look = forward(b.player.yaw)
    const side = { x: -look.z, z: look.x }
    const key = (k: 'E' | 'S', to: number): Keycap => ({ keys: [k], at: v3(b.player.at.x + look.x * 1.6 + side.x * to, HATCH_PEEK.eyeMetres + 0.02, b.player.at.z + look.z * 1.6 + side.z * to) })
    return [key('E', 0.22), key('S', -0.22)]
  }
  const z = machineAt(level, b)
  if (z !== null) {
    if (all.some((x) => x.thrownAt !== undefined)) return []
    const lever = level.rooms![z]!.lever
    const face = add(lever.at, scale(forward(lever.facing), ROOM.leverOffWallMetres - ROOM.panel.deepMetres))
    return [{ keys: ['E'], at: v3(face.x, FLOOR_Y + machineKey(distance(face, b.player.at)), face.z), hold: true }]
  }
  const x = hatchAt(level, b.player)
  if (x !== null && b.player.underground !== null) {
    return rooms.outs === undefined ? [{ keys: ['E'], at: v3(x.h.at.x, FLOOR_Y + PLAYER.eyeHeight + 0.25, x.h.at.z) }] : []
  }
  // A sleeper stirring at the wheel under your hands: crouched, it turns quieter (KEEPER_EARS). Until you have done it once.
  if (x !== null && rooms.quiet === undefined && b.player.stance !== 'crouch' && (all[x.zone]!.stirred[x.hatch] ?? 0) >= KEEPER_EARS.stirsAt) return [{ keys: ['C'], at: v3(x.h.at.x, ROOM_LOOK.wheelKeyMetres, x.h.at.z), hold: true }]
  if (x !== null) return all.every((n) => n.wheels.every((w) => w < ROOM.wheelSeconds)) ? [{ keys: ['E'], at: v3(x.h.at.x, ROOM_LOOK.wheelKeyMetres, x.h.at.z), hold: true }] : null
  const g = gateAt(level, b.player)
  if (g !== null && all.every((n) => n.gates.every((t) => t === null))) return [{ keys: ['E'], at: v3(g.h.gate.at.x, ROOM_LOOK.gateKeyMetres, g.h.gate.at.z) }]
  return null
}

/**
 * Branch home/room-art: what the keeper area sounds like by itself: water falling near you in a tunnel; from the bay, its
 * monitor's beat and the breath of the animal asleep in it. Moments, once a key (firstPersonView.ts).
 */
export function roomMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  if (!belowRoom(level, b)) return []
  const room = roomBelow(level, b.player)
  if (room === undefined) return []
  const p = b.player.at
  const out: OpeningMoment[] = []
  const every = (key: string, period: number, offset: number, cue: (n: number) => OpeningMoment['cue'] | null): void => {
    const n = Math.floor((seconds + offset) / period)
    if (seconds + offset - n * period >= WARNING.momentWindow) return
    const c = cue(n)
    if (c !== null) out.push({ key: `${key}:${n}`, cue: c })
  }
  const K = KEEPER_SOUND
  if (!inTheRoom(room, p)) {
    // One drop in three falls a beat late, and each from a side of its own.
    every('room:drip', K.drip.everySeconds, 0, (n) => {
      const turn = (n * 2.399963) % (2 * Math.PI)
      return n % 3 === 1 ? null : { sound: 'room.drip', at: v3(p.x + K.drip.metres * exact.cos(turn) * 0.7, FLOOR_Y, p.z + K.drip.metres * exact.sin(turn) * 0.7), volume: 1 }
    })
  }
  const bay = furnitureOf(room).find((f) => f.kind === 'bay')
  if (bay !== undefined && inTheRoom(room, p) && distance(bay.at, p) < K.monitor.metres) {
    const inside = { x: bay.at.x - bay.front.x * 2.5, z: bay.at.z - bay.front.z * 2.5 }
    every('room:monitor', K.monitor.everySeconds, 0.7, () => ({ sound: 'room.monitor', at: at3(inside, FLOOR_Y + 1.4), volume: 1 }))
    every('room:sleeper', CLEAR_SOUND.sleep.everySeconds, 1.9, () => ({ sound: 'animal.sleep', at: at3(inside, FLOOR_Y + 1.2), volume: 0.6 }))
  }
  return out
}
