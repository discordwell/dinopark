/**
 * The keeper rooms in the first-person frame (src/contract/room.ts; docs/design/round-11/rooms.md): above ground every zone's
 * hatches, keeper's gates, beds and masts that stand near enough to be seen; below it the zone you are under, whole. Their look
 * is branch home/room-art's, laid by roomPieces.ts and named there (ART). A thing stands on the ground of its place, and a
 * zone's room lies as much deeper as its lowest pen is sunk (depthUnder). A night without rooms gets nothing from here.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomHatch, RoomView, ZoneNight, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, Keycap, LampView, OpeningMoment, Vec3 } from '../../contract/view.ts'
import type { PenId } from '../../contract/ids.ts'
import { watched } from '../breach/room.ts'
import { gateAt, hatchAt, machineAt, moveShare } from '../breach/rooms.ts'
import { furnitureOf } from '../breach/roomFurniture.ts'
import { depthUnder, hatchOfPen, inTheRoom, zoneBelow } from '../breach/roomPlace.ts'
import { groundAt } from '../ground/world.ts'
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

type Rooms = Pick<BreachState, 'player' | 'rooms' | 'tick'>

/** The drop that puts the eye at the lid's gap (HATCH_PEEK), and the one past which the pen's ground is over it. */
const AT_LID = HATCH_PEEK.eyeMetres - PLAYER.eyeHeight
const UNDER_LID = AT_LID - 0.7

/** How far down a ladder the eye is, from 0 on your feet in the pen to FLOOR_Y on the tunnel's floor. */
function downTheLadder(b: Rooms): number {
  const move = b.rooms?.move
  if (move !== undefined && move.kind !== 'gate') {
    const [from, to] = move.kind === 'down' ? [0, FLOOR_Y] : move.kind === 'peek' ? [FLOOR_Y, AT_LID] : move.kind === 'back' ? [AT_LID, FLOOR_Y] : [AT_LID, 0]
    const t = moveShare(move, b.tick)
    return from + (to - from) * (move.kind === 'up' ? t : t * t * (3 - 2 * t))
  }
  return b.rooms?.peek !== undefined ? AT_LID : b.player.underground !== null ? FLOOR_Y : 0
}

/** Whether you are below ground under a zone's room: in a tunnel or the room or on its ladder, and not once your eye is out from under the lid, whichever way you are going. */
export const belowRoom = (level: BreachLevel, b: Rooms): boolean => level.rooms !== undefined && b.player.underground !== null && downTheLadder(b) < UNDER_LID

/**
 * How far the eye stands from where it would on level ground at 0, while your feet are not on it: on the floor below, as deep as the
 * zone's room lies; on a ladder; at a lid, by the ground of its pen. 0 on your feet (feetOf says how high those are).
 */
export function eyeDrop(level: BreachLevel, b: Rooms): number {
  const under = zoneBelow(level, b.player)
  if (under === undefined) return 0
  const down = downTheLadder(b)
  // Below the lid the room's own depth, above it the pen's ground: between the two, where a pen lies higher than its zone's lowest, the shaft is not seen.
  if (down < UNDER_LID) return down - depthUnder(level, under)
  const on = b.rooms!.peek ?? b.rooms!.move
  return down + groundAt(level, on === undefined ? b.player.at : level.rooms![on.zone]!.hatches[on.hatch]!.at)
}

/** A pen of a zone whose fence stands whole and its gate shut, whatever today's night did to it (layZones' colliders). */
export const zonePen = (level: BreachLevel, pen: number): boolean => {
  const h = hatchOfPen(level, pen as PenId)?.at
  return h?.fence === 'whole' && h.stall === undefined
}

/** Pieces laid for a room at ROOM.floorDepthMetres, as deep as its zone's lies. */
const sunk = (level: BreachLevel, room: ZoneRoom, pieces: readonly EntityView[]): EntityView[] => {
  const by = depthUnder(level, room)
  return by === 0 ? [...pieces] : pieces.map((e) => ({ ...e, at: { ...e.at, y: e.at.y - by } }))
}
const insideMemo = new WeakMap<ZoneRoom, EntityView[]>()

/**
 * What of the zones is drawn this tick: above, the hatches, keeper's gates, beds and masts near enough to be seen (ROOM_LOOK.seenMetres);
 * below, the zone you are under, whole. A mast's lamp burns once its all-clear is signalled.
 */
export function roomEntities(level: BreachLevel, b: BreachState): EntityView[] {
  if (level.rooms === undefined || b.rooms === undefined) return []
  const under = hatchOfPen(level, b.player.underground)
  const below = belowRoom(level, b)
  // Under the lid the block and the lid are round your own head.
  const lid = b.rooms.peek ?? (b.rooms.move?.kind === 'gate' ? undefined : b.rooms.move)
  return level.rooms.flatMap((room, z) => {
    const night = b.rooms!.zones[z]!
    const key = `zone${z}:room`
    if (below) {
      if (under?.zone !== z) return []
      let inside = insideMemo.get(room)
      if (inside === undefined) insideMemo.set(room, (inside = sunk(level, room, roomPieces(level, room, key))))
      return [...inside, ...sunk(level, room, [
        ...room.hatches.map((h, i) => hatchOf(level, b, h, night, i, key, true)),
        ...roomDoors(level, room, b.player.at, key), ...roomLife(level, room, b.tick / TICK_HZ, night.thrownAt !== undefined, key),
        allClear(b, room, night, z, key),
      ])]
    }
    const near = (p: Vec2): boolean => distance(p, b.player.at) <= ROOM_LOOK.seenMetres
    const out: EntityView[] = []
    room.hatches.forEach((h, i) => {
      if (near(h.at) && !(lid !== undefined && lid.zone === z && lid.hatch === i)) out.push(hatchOf(level, b, h, night, i, key, false))
      // A stall's half door is its house's own.
      if (h.fence !== 'broken' && h.stall === undefined && near(h.gate.at)) out.push(gateOf(level, b, h, night, i, key))
      // The bed and its heat lamp, in every pen whose fence stands (ZoneHatch.bed): turned so the lamp hangs in from the far side.
      if (h.bed !== undefined && near(h.bed)) out.push(entity(`${key}:bed:${i}`, ART.bed, at3(h.bed, groundAt(level, h.bed)), { facing: facingAlong({ x: h.at.x - h.bed.x, z: h.at.z - h.bed.z }) }))
    })
    if (near(room.mast.at)) out.push(entity(`${key}:mast`, ART.mast, at3(room.mast.at, groundAt(level, room.mast.at)), { variant: night.thrownAt === undefined ? 1 : 0 }))
    return out
  })
}

/** A hatch: its wheel, its lid; from below its underside, with what stands at its window. */
function hatchOf(level: BreachLevel, b: BreachState, h: RoomHatch, night: ZoneNight, i: number, key: string, below: boolean): EntityView {
  const turn = Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds)
  const hatch = night.hatches[i]
  const age = hatch === undefined ? 0 : (b.tick - hatch.since) / TICK_HZ
  // A hand's width, and from the pen, with E held on, right up as you go (ROOM.ajarSeconds).
  const L = ROOM_ART.lid
  const up = !below && b.useHeld ? ease((age - L.swingsAt) / (ROOM.ajarSeconds - L.swingsAt)) : 0
  const lid = hatch?.state === 'ajar' ? { clip: 'open' as const, clipTime: L.ajar * ease(age / L.seconds) + (1 - L.ajar) * up } : { clip: 'turn' as const, clipTime: turn }
  return entity(`${key}:hatch:${i}`, ART.hatch, at3(h.at, below ? 0 : groundAt(level, h.at)), { facing: hatchFacing(h), variant: below ? windowOf(b, h) : 0, ...lid })
}

/** A keeper's gate in its fence. */
function gateOf(level: BreachLevel, b: BreachState, h: RoomHatch, night: ZoneNight, i: number, key: string): EntityView {
  const swung = night.gates[i]
  const since = swung === null || swung === undefined ? Infinity : (b.tick - swung) / TICK_HZ
  const gate = h.hold === 'out' ? { clip: 'bent' as const, clipTime: 0 } : since < KEEPER_GATE.openSeconds ? { clip: 'open' as const, clipTime: 0.6 * (1 - since / KEEPER_GATE.openSeconds) } : { clip: 'closed' as const, clipTime: 0 }
  // At the foot of a sunk pen's wall, on the level of the lane that comes to it.
  return entity(`${key}:wicket:${i}`, ART.wicket, at3(h.gate.at, groundAt(level, h.gate.outside)), { facing: facingAlong(forward(h.gate.facing)), variant: 200 + plateOf(level, h), ...gate })
}

/** The all-clear at its wall, wound as far as it has been. */
function allClear(b: BreachState, room: ZoneRoom, night: ZoneNight, zone: number, key: string): EntityView {
  const toWall = forward(room.lever.facing)
  const at = add(room.lever.at, scale(toWall, ROOM.leverOffWallMetres - ROOM_ART.clearBack))
  const share = Math.min(1, night.lever / ALL_CLEAR.seconds)
  const clip = night.thrownAt !== undefined ? { clip: 'dead' as const, clipTime: (b.tick - night.thrownAt) / TICK_HZ } : share > 0 ? { clip: 'hold' as const, clipTime: share } : { clip: 'on' as const, clipTime: 0 }
  return entity(`${key}:panel`, ART.clear, at3(at, FLOOR_Y), { variant: boltsOf(b, zone), facing: facingAlong({ x: -toWall.x, z: -toWall.z }), ...clip })
}

/**
 * The drawn fences of the zone's pens stop either side of each keeper's gate (ROOM_LOOK.wicketSpanMetres, the gate's own
 * piece of fence drawn with it). `entities` are a pen's fence pieces as firstPersonView's penEntities lays them.
 */
export function keeperGaps(level: BreachLevel, entities: readonly EntityView[]): EntityView[] {
  const gates = level.rooms?.flatMap((r) => r.hatches.filter((h) => h.fence === 'whole' && h.stall === undefined))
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

/** The kinds a window shows (the hatch's underside variants): grass and rain, then a raptor, a crested one, a large one. */
const AT_WINDOW: Readonly<Record<string, number>> = { velociraptor: 2, dilophosaurus: 3 }

/** What a hatch's window shows from below: 1 grass and rain, else the animal standing nearest it (ROOM.windowMetres). */
export function windowOf(b: Pick<BreachState, 'actors'>, h: Pick<RoomHatch, 'at'>): number {
  if (!watched(h.at, b.actors)) return 1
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
function boltsOf(b: Pick<BreachState, 'rooms'>, own: number): number {
  const zones = b.rooms!.zones
  return zones.length + 10 * own + 100 * zones.reduce((bits, z, i) => (i !== own && z.thrownAt !== undefined ? bits | (1 << i) : bits), 0)
}

const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)

/** home/rooms: the heat lamps over the pens' beds; signalled, a zone's mast lamp burns white over it, as the park's do by day. Below, each lamp is its own piece's light (roomPieces.ts). */
export function roomLamps(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): LampView[] {
  if (level.rooms === undefined || belowRoom(level, b)) return []
  const beds = level.rooms.flatMap((r, z) => r.hatches.flatMap((h, i): LampView[] => (h.bed === undefined || distance(h.bed, b.player.at) > ROOM_LOOK.seenMetres ? [] : [{ key: `lamp:bed:${z}:${i}`, at: v3(h.bed.x, 0, h.bed.z), lightY: groundAt(level, h.bed) + ROOM_LOOK.bedLampMetres, colour: ROOM_LOOK.bedLampColour, on: true }])))
  return beds.concat(level.rooms.flatMap((r, z) => (b.rooms?.zones[z]?.thrownAt === undefined ? [] : [{ key: `lamp:mast:${z}`, at: v3(r.mast.at.x, groundAt(level, r.mast.at) + ROOM_LOOK.mastLampMetres, r.mast.at.z), colour: ROOM_LOOK.lampColour, on: true }])))
}

/** The frame's `room`: below or not, in the room, each hatch's turn, hand's width and glass, the all-clear: of the zone you are under, or the one whose room is nearest. */
export function roomViewOf(level: BreachLevel, b: BreachState): RoomView | undefined {
  if (level.rooms === undefined || b.rooms === undefined) return undefined
  const zone = hatchOfPen(level, b.player.underground)?.zone ?? level.rooms.reduce((best, r, z) => (distance(r.mast.at, b.player.at) < distance(level.rooms![best]!.mast.at, b.player.at) ? z : best), 0)
  const room = level.rooms[zone]!
  const night = b.rooms.zones[zone]!
  const below = belowRoom(level, b)
  const move = b.rooms.move
  const lid = b.rooms.peek !== undefined ? 1 : (move?.kind === 'peek' || move?.kind === 'back') && !below ? 1 : move?.kind === 'up' ? 1 - moveShare(move, b.tick) : 0
  return {
    below,
    inRoom: below && inTheRoom(room, b.player.at),
    deeper: depthUnder(level, room),
    hatches: room.hatches.map((h, i) => ({ turn: Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds), ajar: night.hatches[i]?.state === 'ajar', watched: watched(h.at, b.actors) })),
    lever: { share: Math.min(1, night.lever / ALL_CLEAR.seconds), thrown: night.thrownAt !== undefined },
    at: room.hatches.map((h) => ({ x: h.at.x, z: h.at.z })),
    ...(lid > 0 ? { lid } : {}),
  }
}

/** How high the all-clear's E stands on its face from `metres` off: on the crank's rim, and up toward the eye as you come against it, so it stays in the frame (the step-mode walk, 2026-12-20, frame 271). */
const machineKey = (metres: number): number => Math.max(ROOM_LOOK.leverKeyMetres, PLAYER.eyeHeight - 0.34 * metres)

/** Branch home/room-art: the turns the hand has made on a hatch's wheel or the all-clear's crank (ROOM_ART.grip), or null with nothing in it. */
export function roomGrip(level: BreachLevel, b: BreachState): number | null {
  const share = b.useHeld ? roomHoldShare(level, b) : null
  if (share === null) return null
  const of = b.player.underground === null ? ROOM_ART.grip.wheel : ROOM_ART.grip.crank
  return of.from + of.turns * share
}

/** The bar under the crosshair while a wheel or the all-clear is held part way (the night's own holds show theirs). */
export function roomHoldShare(level: BreachLevel, b: BreachState): number | null {
  if (b.rooms === undefined) return null
  const z = machineAt(level, b)
  if (z !== null) return b.rooms.zones[z]!.lever > 0 ? Math.min(1, b.rooms.zones[z]!.lever / ALL_CLEAR.seconds) : null
  const x = b.player.underground === null && b.useHeld ? hatchAt(level, b.player) : null
  const w = x === null ? ROOM.wheelSeconds : b.rooms.zones[x.zone]!.wheels[x.hatch]!
  return w < ROOM.wheelSeconds ? w / ROOM.wheelSeconds : null
}

/**
 * home/rooms: E, the first time each thing is there to be done and never once it has been: at a keeper's gate, held at a hatch's wheel,
 * at the foot of a ladder and under its lid, and held at the all-clear until one has been signalled.
 */
export function roomKeycaps(level: BreachLevel, b: BreachState): Keycap[] | null {
  if (b.rooms === undefined) return null
  const under = zoneBelow(level, b.player)
  // Each stands by its own thing, at that thing's height.
  const floor = FLOOR_Y - (under === undefined ? 0 : depthUnder(level, under))
  const rooms = b.rooms
  const all = rooms.zones
  if (rooms.move !== undefined) return []
  // Under the lid the first time: out, or down again, where you look.
  if (rooms.peek !== undefined) {
    if (rooms.outs !== undefined) return []
    const look = forward(b.player.yaw)
    const side = { x: -look.z, z: look.x }
    const key = (k: 'E' | 'S', to: number): Keycap => ({ keys: [k], at: v3(b.player.at.x + look.x * 1.6 + side.x * to, groundAt(level, b.player.at) + HATCH_PEEK.eyeMetres + 0.02, b.player.at.z + look.z * 1.6 + side.z * to) })
    return [key('E', 0.22), key('S', -0.22)]
  }
  const z = machineAt(level, b)
  if (z !== null) {
    if (all.some((x) => x.thrownAt !== undefined)) return []
    const lever = level.rooms![z]!.lever
    const face = add(lever.at, scale(forward(lever.facing), ROOM.leverOffWallMetres - ROOM.panel.deepMetres))
    return [{ keys: ['E'], at: v3(face.x, floor + machineKey(distance(face, b.player.at)), face.z), hold: true }]
  }
  const x = hatchAt(level, b.player)
  if (x !== null && b.player.underground !== null) {
    return rooms.outs === undefined ? [{ keys: ['E'], at: v3(x.h.at.x, floor + PLAYER.eyeHeight + 0.25, x.h.at.z) }] : []
  }
  // A sleeper stirring at the wheel under your hands: crouched, it turns quieter (KEEPER_EARS). Until you have done it once.
  if (x !== null && rooms.quiet === undefined && b.player.stance !== 'crouch' && (all[x.zone]!.stirred[x.hatch] ?? 0) >= KEEPER_EARS.stirsAt) return [{ keys: ['C'], at: v3(x.h.at.x, groundAt(level, x.h.at) + ROOM_LOOK.wheelKeyMetres, x.h.at.z), hold: true }]
  if (x !== null) return all.every((n) => n.wheels.every((w) => w < ROOM.wheelSeconds)) ? [{ keys: ['E'], at: v3(x.h.at.x, groundAt(level, x.h.at) + ROOM_LOOK.wheelKeyMetres, x.h.at.z), hold: true }] : null
  const g = gateAt(level, b.player)
  if (g !== null && all.every((n) => n.gates.every((t) => t === null))) return [{ keys: ['E'], at: v3(g.h.gate.at.x, groundAt(level, g.h.gate.outside) + ROOM_LOOK.gateKeyMetres, g.h.gate.at.z) }]
  return null
}

/**
 * Branch home/room-art: what the keeper area sounds like by itself: water falling near you in a tunnel; from the bay, its
 * monitor's beat and the breath of the animal asleep in it. Moments, once a key (firstPersonView.ts).
 */
export function roomMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  if (!belowRoom(level, b)) return []
  const room = zoneBelow(level, b.player)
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
