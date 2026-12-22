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
import { atLever, hatchInReach, watched } from '../breach/room.ts'
import { inTheRoom, panelBox } from '../breach/roomPlace.ts'
import { KEEPER_GATE, ROOM, ROOM_LOOK } from '../data/room.ts'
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
  glass: 'standin.room.glass',
} as const satisfies Record<string, AssetName>

/** The room's and the tunnels' floor, world y. */
export const FLOOR_Y = -ROOM.floorDepthMetres

/** An entity's facing (local +Z turned) that looks along `dir`. */
const facingAlong = (dir: Vec2): number => exact.atan2(dir.x, dir.z)
/** The facing that lays a span's local +X along `dir`. */
const spanAlong = (dir: Vec2): number => exact.atan2(-dir.z, dir.x)
const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)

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
    const run = { x: h.at.x - h.mouth.x, z: h.at.z - h.mouth.z }
    const len = exact.hypot2(run.x, run.z)
    const dir = len > 0 ? { x: run.x / len, z: run.z / len } : forward(h.facing + Math.PI)
    const end = { x: h.at.x + dir.x * ROOM_LOOK.pastLadderMetres, z: h.at.z + dir.z * ROOM_LOOK.pastLadderMetres }
    const whole = len + ROOM_LOOK.pastLadderMetres
    out.push(entity(`room:tunnel:${i}`, STAND_IN.tunnel, v3((h.mouth.x + end.x) / 2, FLOOR_Y, (h.mouth.z + end.z) / 2), { facing: spanAlong(dir), length: whole }))
    out.push(entity(`room:cap:${i}`, STAND_IN.cap, at3(end, FLOOR_Y), { facing: facingAlong({ x: -dir.x, z: -dir.z }) }))
    // Over the mouth, from the tunnel's ceiling up past the room's: the room's wall stands open there for the tunnel's
    // height only (the hand's walk, 2026-12-20: through the gap above it the eye saw an animal on the ground).
    out.push(entity(`room:lintel:${i}`, STAND_IN.cap, at3(h.mouth, FLOOR_Y + ROOM_LOOK.tunnelHeightMetres), { facing: facingAlong(dir) }))
    // The ladder against the tunnel's blind end, up to the ceiling's hatch (the stand-in's 5 m scaled to the tunnel).
    out.push(entity(`room:ladder:${i}`, STAND_IN.ladder, at3(h.at, FLOOR_Y), { facing: facingAlong({ x: -dir.x, z: -dir.z }), scale: ROOM_LOOK.tunnelHeightMetres / 5 }))
  })
  return out
}

/** What moves: the hatches (their wheel and hand's width), the keeper's gates, the lever's panel, each hatch's glass from below. */
export function roomEntities(level: BreachLevel, b: BreachState): EntityView[] {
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
export function roomLamps(level: BreachLevel, b: Pick<BreachState, 'player'>): LampView[] {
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
    const len = distance(h.at, h.mouth)
    for (let s = 0; s < len; s += L.tunnelEveryMetres) {
      const t = len > 0 ? s / len : 0
      lamps.push({ key: `lamp:room:tunnel:${i}:${s}`, at: v3(h.at.x + (h.mouth.x - h.at.x) * t, FLOOR_Y, h.at.z + (h.mouth.z - h.at.z) * t), lightY: FLOOR_Y + L.tunnelHeightMetres - 0.2, colour: L.lampColour, on: true })
    }
  })
  const gap = (l: LampView): number => exact.hypot2(l.at.x - b.player.at.x, l.at.z - b.player.at.z)
  return lamps.sort((p, q) => gap(p) - gap(q)).slice(0, L.most)
}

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
