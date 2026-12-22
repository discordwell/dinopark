/**
 * lane/room, 2026-12-20: prototype 1's zone room in the first-person frame (src/contract/room.ts). The pieces are grey
 * STAND-INS (src/assets/room/standins.ts) named `standin.room.*`, sized as Astra's art/rooms pieces; the swap to the art is
 * the names in STAND_IN below and nothing else. Absent `BreachLevel.room` every function here gives nothing, so a night
 * without `&room=1` draws as it did.
 */
import type { AssetName } from '../../contract/asset-names.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomView } from '../../contract/room.ts'
import type { EntityView, Keycap, LampView, Vec3 } from '../../contract/view.ts'
import type { PenId } from '../../contract/ids.ts'
import { atLever, hatchInReach, watched } from '../breach/room.ts'
import { gateAt, hatchAt, machineAt, moveShare } from '../breach/rooms.ts'
import { hatchOfPen, inTheRoom, panelBox, tunnelLegs } from '../breach/roomPlace.ts'
import { PLAYER } from '../data/breach.ts'
import { ALL_CLEAR, HATCH_PEEK, KEEPER_EARS, KEEPER_GATE, ROOM, ROOM_LOOK } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'
import * as exact from '../geom/exactMath.ts'

/** STAND-IN names, one per art/rooms piece: the swap to Astra's art is a change here (zone.hatch, gate.wicket, ...). */
const STAND_IN = {
  hatch: 'standin.room.hatch',
  wicket: 'standin.room.wicket',
  floor: 'standin.room.floor',
  wall: 'standin.room.wall',
  tunnel: 'standin.room.tunnel',
  cap: 'standin.room.cap',
  ladder: 'standin.room.ladder',
  panel: 'standin.room.panel',
  mast: 'standin.room.mast',
  corner: 'standin.room.corner',
  bed: 'standin.room.bed',
  glass: 'standin.room.glass',
} as const satisfies Record<string, AssetName>

/** The room's and the tunnels' floor, world y. */
export const FLOOR_Y = -ROOM.floorDepthMetres

/** An entity's facing (local +Z turned) that looks along `dir`. */
const facingAlong = (dir: Vec2): number => exact.atan2(dir.x, dir.z)
/** The facing that lays a span's local +X along `dir`. */
const spanAlong = (dir: Vec2): number => exact.atan2(-dir.z, dir.x)
const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)
const unitTo = (a: Vec2, b: Vec2): Vec2 => scale({ x: b.x - a.x, z: b.z - a.z }, 1 / Math.max(1e-9, distance(a, b)))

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
    if (!below) room.hatches.forEach((h, i) => { if (h.bed !== undefined && distance(h.bed, b.player.at) <= ROOM_LOOK.seenMetres) out.push(entity(`zone${z}:bed:${i}`, STAND_IN.bed, at3(h.bed, 0), { facing: facingAlong({ x: h.at.x - h.bed.x, z: h.at.z - h.bed.z }) })) })
    if (!below && distance(room.mast.at, b.player.at) <= ROOM_LOOK.seenMetres) out.push(entity(`zone${z}:mast`, STAND_IN.mast, at3(room.mast.at, 0), { variant: b.rooms!.zones[z]!.thrownAt === undefined ? 1 : 0 }))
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

/** What stands still: the mast, the room's floor and walls, each tunnel with its cap and ladder. */
export function roomScenery(level: BreachLevel): EntityView[] {
  const room = level.room
  if (room === undefined) return []
  const out: EntityView[] = [entity('room:mast', STAND_IN.mast, at3(room.mast.at, 0)), entity('room:floor', STAND_IN.floor, at3(room.room.at, FLOOR_Y))]
  // The walls, in 4 m bays, open where a tunnel comes in.
  const { at: c, half } = room.room
  const sides = [
    { key: 'north', fixed: c.z - half.z, from: c.x - half.x, to: c.x + half.x, alongX: true },
    { key: 'south', fixed: c.z + half.z, from: c.x - half.x, to: c.x + half.x, alongX: true },
    { key: 'west', fixed: c.x - half.x, from: c.z - half.z, to: c.z + half.z, alongX: false },
    { key: 'east', fixed: c.x + half.x, from: c.z - half.z, to: c.z + half.z, alongX: false },
  ]
  const gap = ROOM_LOOK.tunnelWidthMetres / 2
  for (const s of sides) {
    const mouths = room.hatches
      .map((h) => (s.alongX ? { fixed: h.mouth.z, along: h.mouth.x } : { fixed: h.mouth.x, along: h.mouth.z }))
      .filter((p) => Math.abs(p.fixed - s.fixed) < 0.01)
      .map((p) => p.along)
      .sort((a, b) => a - b)
    const cuts = [s.from, ...mouths.flatMap((x) => [x - gap, x + gap]), s.to]
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!]
      if (b - a < 0.5) continue
      const mid = (a + b) / 2
      out.push(entity(`room:wall:${s.key}:${i}`, STAND_IN.wall, s.alongX ? v3(mid, FLOOR_Y, s.fixed) : v3(s.fixed, FLOOR_Y, mid), { facing: s.alongX ? 0 : Math.PI / 2, length: b - a }))
    }
  }
  room.hatches.forEach((h, i) => {
    // home/rooms: a tunnel that turns: its first leg from the mouth to the corner's edge, the corner, and the second below.
    const legs = tunnelLegs(h)
    const [start, first] = [legs[0]![0], legs[legs.length - 1]![0]]
    const mouthDir = legs.length === 1 ? null : unitTo(start, first)
    if (mouthDir !== null) {
      const half = ROOM_LOOK.tunnelWidthMetres / 2
      const upTo = { x: first.x - mouthDir.x * half, z: first.z - mouthDir.z * half }
      const on = unitTo(first, h.at)
      const f = spanAlong(mouthDir)
      out.push(entity(`room:tunnel:${i}:first`, STAND_IN.tunnel, v3((start.x + upTo.x) / 2, FLOOR_Y, (start.z + upTo.z) / 2), { facing: f, length: distance(start, upTo) }))
      out.push(entity(`room:corner:${i}`, STAND_IN.corner, at3(first, FLOOR_Y), { facing: f, variant: on.x * exact.sin(f) + on.z * exact.cos(f) > 0 ? 0 : 1 }))
    }
    const from = mouthDir === null ? h.mouth : add(first, scale(unitTo(first, h.at), ROOM_LOOK.tunnelWidthMetres / 2))
    const run = { x: h.at.x - from.x, z: h.at.z - from.z }
    const len = exact.hypot2(run.x, run.z)
    const dir = len > 0 ? { x: run.x / len, z: run.z / len } : forward(h.facing + Math.PI)
    const end = { x: h.at.x + dir.x * ROOM_LOOK.pastLadderMetres, z: h.at.z + dir.z * ROOM_LOOK.pastLadderMetres }
    const whole = len + ROOM_LOOK.pastLadderMetres
    out.push(entity(`room:tunnel:${i}`, STAND_IN.tunnel, v3((from.x + end.x) / 2, FLOOR_Y, (from.z + end.z) / 2), { facing: spanAlong(dir), length: whole }))
    out.push(entity(`room:cap:${i}`, STAND_IN.cap, at3(end, FLOOR_Y), { facing: facingAlong({ x: -dir.x, z: -dir.z }) }))
    // Over the mouth, from the tunnel's ceiling up past the room's: the room's wall stands open there for the tunnel's
    // height only (the hand's walk, 2026-12-20: through the gap above it the eye saw an animal on the ground).
    out.push(entity(`room:lintel:${i}`, STAND_IN.cap, at3(h.mouth, FLOOR_Y + ROOM_LOOK.tunnelHeightMetres), { facing: facingAlong(mouthDir ?? dir) }))
    // The ladder against the tunnel's blind end, up to the ceiling's hatch (the stand-in's 5 m scaled to the tunnel).
    out.push(entity(`room:ladder:${i}`, STAND_IN.ladder, at3(h.at, FLOOR_Y), { facing: facingAlong({ x: -dir.x, z: -dir.z }), scale: ROOM_LOOK.tunnelHeightMetres / 5 }))
  })
  return out
}

/** What moves: the hatches (their wheel and hand's width), the keeper's gates, the lever's panel, each hatch's glass from below. */
export function roomEntities(level: BreachLevel, b: BreachState): EntityView[] {
  if (level.rooms !== undefined && b.rooms !== undefined) return zonesEntities(level, b)
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return []
  const out: EntityView[] = []
  room.hatches.forEach((h, i) => {
    const turn = Math.min(1, (night.wheels[i] ?? 0) / ROOM.wheelSeconds)
    const ajar = night.hatches[i]?.state === 'ajar'
    out.push(entity(`room:hatch:${i}`, STAND_IN.hatch, at3(h.at, 0), { facing: facingAlong(forward(h.facing)), ...(ajar ? { clip: 'open', clipTime: 1 } : { clip: 'turn', clipTime: turn }) }))
    const swung = night.gates[i]
    const age = swung === null || swung === undefined ? Infinity : (b.tick - swung) / TICK_HZ
    const gate = h.hold === 'out' ? { clip: 'bent' as const, clipTime: 0 } : age < KEEPER_GATE.openSeconds ? { clip: 'open' as const, clipTime: 1 - age / KEEPER_GATE.openSeconds } : { clip: 'closed' as const, clipTime: 0 }
    out.push(entity(`room:wicket:${i}`, STAND_IN.wicket, at3(h.gate.at, 0), { facing: facingAlong(forward(h.gate.facing)), ...gate }))
    if (belowRoom(level, b)) out.push(entity(`room:glass:${i}`, STAND_IN.glass, at3(h.at, FLOOR_Y + ROOM_LOOK.tunnelHeightMetres - 0.03), { variant: watched(level, b, i) ? 1 : 0 }))
  })
  const toWall = forward(room.lever.facing)
  const panel = panelBox(room)
  const panelAt = { x: (panel.min.x + panel.max.x) / 2, z: (panel.min.z + panel.max.z) / 2 }
  const share = Math.min(1, night.lever / ROOM.leverSeconds)
  const clip = night.thrownAt !== undefined ? { clip: 'dead' as const, clipTime: 0 } : share > 0 ? { clip: 'hold' as const, clipTime: share } : { clip: 'on' as const, clipTime: 0 }
  out.push(entity('room:panel', STAND_IN.panel, at3(panelAt, FLOOR_Y), { facing: facingAlong({ x: -toWall.x, z: -toWall.z }), ...clip }))
  return out
}

/** The room's lamps and its tunnels', lit while you are below (they light the stand-ins by the look's lamp model): the nearest you. */
export function roomLamps(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): LampView[] {
  if (level.rooms !== undefined) {
    const under = belowRoom(level, b) ? hatchOfPen(level, b.player.underground) : null
    if (under !== null) return roomLamps(asOne(level, under.zone), b).map((l) => ({ ...l, key: `${l.key}:zone${under.zone}` }))
    const beds = level.rooms.flatMap((r, z) => r.hatches.flatMap((h, i): LampView[] => (h.bed === undefined || distance(h.bed, b.player.at) > ROOM_LOOK.seenMetres ? [] : [{ key: `lamp:bed:${z}:${i}`, at: v3(h.bed.x, 0, h.bed.z), lightY: ROOM_LOOK.bedLampMetres, colour: ROOM_LOOK.bedLampColour, on: true }])))
    // Signalled, the mast's lamp burns white over the zone, as the park's do by day.
    return beds.concat(level.rooms.flatMap((r, z) => (b.rooms?.zones[z]?.thrownAt === undefined ? [] : [{ key: `lamp:mast:${z}`, at: v3(r.mast.at.x, ROOM_LOOK.mastLampMetres, r.mast.at.z), colour: ROOM_LOOK.lampColour, on: true }])))
  }
  const room = level.room
  if (room === undefined || !belowRoom(level, b)) return []
  const L = ROOM_LOOK
  const { at: c, half } = room.room
  const lamps: LampView[] = []
  for (let i = 0; i < L.lampsAcross; i++)
    for (let k = 0; k < L.lampsDown; k++) {
      const x = c.x - half.x + ((i + 0.5) * 2 * half.x) / L.lampsAcross
      const z = c.z - half.z + ((k + 0.5) * 2 * half.z) / L.lampsDown
      lamps.push({ key: `lamp:room:${i}:${k}`, at: v3(x, FLOOR_Y, z), lightY: FLOOR_Y + L.lampMetres, colour: L.lampColour, on: true })
    }
  room.hatches.forEach((h, i) => {
    tunnelLegs(h).forEach(([mouth, at], k) => {
      const len = distance(at, mouth)
      for (let s = 0; s < len; s += L.tunnelEveryMetres) {
        const t = len > 0 ? s / len : 0
        lamps.push({ key: `lamp:room:tunnel:${i}:${k === 0 ? '' : `${k}:`}${s}`, at: v3(at.x + (mouth.x - at.x) * t, FLOOR_Y, at.z + (mouth.z - at.z) * t), lightY: FLOOR_Y + L.tunnelHeightMetres - 0.2, colour: L.lampColour, on: true })
      }
    })
  })
  const gap = (l: LampView): number => exact.hypot2(l.at.x - b.player.at.x, l.at.z - b.player.at.z)
  return lamps.sort((p, q) => gap(p) - gap(q)).slice(0, L.most)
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
  }
}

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
    return [{ keys: ['E'], at: v3(face.x, FLOOR_Y + ROOM_LOOK.leverKeyMetres, face.z), hold: true }]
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
