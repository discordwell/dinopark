/**
 * Branch home/room-art, 2026-12-22: the keeper area as a real place, for one room (src/contract/room.ts RoomLevel): what
 * stands still under the ground and in its pens, by art piece. roomView.ts calls it; a park with several rooms calls it
 * once a room with a key of its own. Two sets of art stand at the same places while they are compared (ART below).
 *
 * The room's walls are laid by where each tunnel really meets them: a tunnel runs straight from its mouth to its hatch at
 * any slant, so its opening in the wall is as wide as the slant makes it, a throat fills the wedge behind the opening and
 * the pressure door stands square across the tunnel behind that.
 */
import type { AssetName } from '../../contract/asset-names.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { RoomHatch, RoomLevel } from '../../contract/room.ts'
import type { EntityView, Vec3 } from '../../contract/view.ts'
import { ROOM } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { entity, v3 } from './parkPlan.ts'

/** Which art stands for each piece. */
export const ART = {
  hatch: 'zone.hatch',
  wicket: 'gate.wicket',
  mast: 'prop.mast',
  tunnel: 'zone.tunnel',
  lamp: 'zone.lamp',
  shaft: 'zone.shaft',
  clear: 'zone.clear',
  floor: 'zone.floor',
  wall: 'zone.wall',
} as const satisfies Record<string, AssetName>

/** The room's and the tunnels' floor, world y. */
export const FLOOR_Y = -ROOM.floorDepthMetres

/** The animals in the order of the kit's plates (its penPlateVariant: 200 and this index). */
export const PLATES: readonly SpeciesId[] = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus', 'dilophosaurus', 'velociraptor', 'tyrannosaurus']

/** The animal of a hatch's pen as its plate's index. */
export function plateOf(level: BreachLevel, h: RoomHatch): number {
  const species = level.animals.find((a) => a.pen === h.pen)?.species
  return Math.max(0, species === undefined ? 0 : PLATES.indexOf(species))
}

/** A tunnel bay's variant: its kind (0 and 1 plain, 2 the pen's sign, 3 a leak), its pen's plate and number. */
export const tunnelVariant = (kind: 0 | 1 | 2 | 3, plate: number, pen: number): number => kind + 10 * plate + 100 * pen

/** An entity's facing (local +Z turned) that looks along `dir`, and the one that lays its local +X along `dir`. */
export const facingAlong = (dir: Vec2): number => exact.atan2(dir.x, dir.z)
const spanAlong = (dir: Vec2): number => exact.atan2(-dir.z, dir.x)
const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)
const on = (p: Vec2, dir: Vec2, d: number): Vec2 => ({ x: p.x + dir.x * d, z: p.z + dir.z * d })

/** A tunnel as drawn: from its mouth along `dir`, its length to the ladder, the wall it goes through (outward), its slant there. */
export interface Run {
  readonly dir: Vec2
  readonly length: number
  /** Outward through the wall the mouth is in. */
  readonly out: Vec2
  /** How far the wall's opening reaches either side of the mouth, along the wall. */
  readonly half: number
  /** How far in from the mouth the tunnel stands whole on both sides (0 when it meets the wall square). */
  readonly whole: number
  /** Where its door stands, metres from the mouth. */
  readonly door: number
}

/** The run of a hatch's tunnel. */
export function runOf(room: RoomLevel, h: RoomHatch): Run {
  const run = { x: h.at.x - h.mouth.x, z: h.at.z - h.mouth.z }
  const length = exact.hypot2(run.x, run.z)
  const dir = length > 0 ? { x: run.x / length, z: run.z / length } : { x: 0, z: -1 }
  const { at: c, half } = room.room
  // The wall the mouth lies in, and of two at a corner the one the tunnel meets more squarely.
  const outs = [
    ...(Math.abs(h.mouth.x - (c.x - half.x)) < 0.01 ? [{ x: -1, z: 0 }] : []),
    ...(Math.abs(h.mouth.x - (c.x + half.x)) < 0.01 ? [{ x: 1, z: 0 }] : []),
    ...(Math.abs(h.mouth.z - (c.z - half.z)) < 0.01 ? [{ x: 0, z: -1 }] : []),
    ...(Math.abs(h.mouth.z - (c.z + half.z)) < 0.01 ? [{ x: 0, z: 1 }] : []),
  ]
  const square = (o: Vec2): number => o.x * dir.x + o.z * dir.z
  const out = outs.reduce((a, b) => (square(b) > square(a) + 1e-9 ? b : a), outs[0] ?? dir)
  const cos = Math.max(0.35, square(out))
  const tan = Math.sqrt(1 - cos * cos) / cos
  const w = ROOM_ART.tunnel.wide / 2
  const whole = w * tan
  return { dir, length, out, half: w / cos, whole, door: whole + ROOM_ART.door.inMetres }
}

/** What stands still: the mast, the room's shell, each tunnel with its lamps and the foot of its hatch. `key` begins every key. */
export function roomPieces(level: BreachLevel, room: RoomLevel, key = 'room'): EntityView[] {
  const out: EntityView[] = [entity(`${key}:mast`, ART.mast, at3(room.mast.at, 0)), entity(`${key}:floor`, ART.floor, at3(room.room.at, FLOOR_Y))]
  const runs = room.hatches.map((h) => runOf(room, h))
  out.push(...walls(room, runs, key))
  room.hatches.forEach((h, i) => out.push(...tunnel(level, h, runs[i]!, `${key}:tunnel:${i}`)))
  return out
}

/** The room's walls in bays, open where a tunnel comes in. */
function walls(room: RoomLevel, runs: readonly Run[], key: string): EntityView[] {
  const { at: c, half } = room.room
  const out: EntityView[] = []
  const sides = [
    { name: 'north', o: { x: 0, z: -1 }, reach: half.z, long: half.x },
    { name: 'south', o: { x: 0, z: 1 }, reach: half.z, long: half.x },
    { name: 'west', o: { x: -1, z: 0 }, reach: half.x, long: half.z },
    { name: 'east', o: { x: 1, z: 0 }, reach: half.x, long: half.z },
  ]
  for (const s of sides) {
    const middle = on(c, s.o, s.reach)
    // Along the wall to its right as you face it from inside.
    const u = { x: -s.o.z, z: s.o.x }
    const cuts = room.hatches.flatMap((h, i) => (runs[i]!.out.x === s.o.x && runs[i]!.out.z === s.o.z ? [{ at: (h.mouth.x - middle.x) * u.x + (h.mouth.z - middle.z) * u.z, half: runs[i]!.half }] : []))
      .sort((a, b) => a.at - b.at)
    let from = -s.long
    const pieces: [number, number][] = []
    for (const cut of cuts) {
      pieces.push([from, cut.at - cut.half])
      from = Math.max(from, cut.at + cut.half)
    }
    pieces.push([from, s.long])
    pieces.forEach(([a, b], i) => {
      if (b - a < 0.05) return
      const mid = on(middle, u, (a + b) / 2)
      out.push(entity(`${key}:wall:${s.name}:${i}`, ART.wall, at3(mid, FLOOR_Y), { facing: facingAlong({ x: -s.o.x, z: -s.o.z }), length: b - a }))
    })
  }
  return out
}

/** One tunnel: its bays from the door to the hatch's foot, its lamps, the foot itself. */
function tunnel(level: BreachLevel, h: RoomHatch, run: Run, key: string): EntityView[] {
  const out: EntityView[] = []
  const T = ROOM_ART.tunnel
  const plate = plateOf(level, h)
  const from = run.whole
  const to = run.length - ROOM_ART.shaft.toRoom
  const bays = to > from ? Math.max(1, Math.round((to - from) / T.bay)) : 0
  const bay = bays > 0 ? (to - from) / bays : 0
  for (let i = 0; i < bays; i++) {
    // The pen's sign in the bay behind the door and in every fifth after it; a leak between them.
    const kind = i % 5 === 1 || bays === 1 ? 2 : i % 5 === 3 ? 3 : i % 2 === 0 ? 0 : 1
    out.push(entity(`${key}:bay:${i}`, ART.tunnel, at3(on(h.mouth, run.dir, from + (i + 0.5) * bay), FLOOR_Y), { facing: spanAlong(run.dir), length: bay, variant: tunnelVariant(kind, plate, h.pen) }))
  }
  const lamps = Math.max(1, Math.round((to - from) / T.lampEvery))
  for (let i = 0; i < lamps && to > from; i++) {
    out.push(entity(`${key}:lamp:${i}`, ART.lamp, at3(on(h.mouth, run.dir, from + ((i + 0.5) * (to - from)) / lamps), FLOOR_Y + T.high), { facing: spanAlong(run.dir) }))
  }
  out.push(entity(`${key}:shaft`, ART.shaft, at3(h.at, FLOOR_Y), { facing: facingAlong({ x: -run.dir.x, z: -run.dir.z }), variant: tunnelVariant(0, plate, h.pen) }))
  return out
}
