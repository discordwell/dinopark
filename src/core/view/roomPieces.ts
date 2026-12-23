/**
 * Branch home/room-art, 2026-12-22: the keeper area as a real place, for one room (src/contract/room.ts RoomLevel): what
 * stands still under the ground and in its pens, by art piece. roomView.ts calls it; a park with several rooms calls it
 * once a room with a key of its own. The hatch, the gate and the mast are the design model's, the rest the builder's: two sets
 * stood at the same places and each piece was chosen on the real screen (docs/dev/handoff/look.md).
 *
 * A tunnel leaves the room square to its wall and runs straight to its hatch, or turns one right angle on the way
 * (roomPlace.ts tunnelLegs, laid by zones.ts tunnelsOf).
 */
import type { AssetName } from '../../contract/asset-names.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { RoomHatch, RoomLevel } from '../../contract/room.ts'
import type { EntityView, Vec3 } from '../../contract/view.ts'
import { doorOpen } from '../breach/roomDoors.ts'
import { furnitureOf, rightOf, sidesOf } from '../breach/roomFurniture.ts'
import { tunnelLegs } from '../breach/roomPlace.ts'
import { ROOM } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { entity, v3 } from './parkPlan.ts'
import { DRESSES, dressesOf, type Dress } from './roomDress.ts'

/** Which art stands for each piece. */
export const ART = {
  hatch: 'zone.hatch',
  wicket: 'gate.wicket',
  mast: 'prop.mast',
  bed: 'keeper.bed',
  tunnel: 'keeper.tunnel',
  lamp: 'keeper.lamp',
  shaft: 'keeper.shaft',
  corner: 'keeper.corner',
  door: 'keeper.door',
  clear: 'keeper.clear',
  floor: 'keeper.hall',
  wall: 'keeper.wall',
  bay: 'keeper.bay',
  rack: 'keeper.rack',
  board: 'keeper.board',
  bench: 'keeper.bench',
  lockers: 'keeper.lockers',
  stores: 'keeper.stores',
  trolley: 'keeper.trolley',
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

/** One straight piece of a tunnel, from the room's side to the pen's: where it begins, its way, its length. */
interface Leg {
  readonly from: Vec2
  readonly dir: Vec2
  readonly length: number
}

/** A hatch's tunnel as its straight pieces (tunnelLegs): one, or two about its bend. */
function legsOf(h: RoomHatch): readonly Leg[] {
  return tunnelLegs(h).map(([a, b]) => {
    const run = { x: b.x - a.x, z: b.z - a.z }
    const length = exact.hypot2(run.x, run.z)
    return { from: a, dir: length > 1e-6 ? { x: run.x / length, z: run.z / length } : { x: 0, z: -1 }, length }
  })
}

/** What a room is dressed as (roomDress.ts); one that is no zone's of the level (a look tool's) as the first. */
export const dressOf = (level: BreachLevel, room: RoomLevel): Dress => dressesOf(level)[(level.rooms as readonly RoomLevel[] | undefined)?.indexOf(room) ?? -1] ?? 'calf'

/** What stands still below: the room's shell, each tunnel with its lamps and the foot of its hatch. `key` begins every key. */
export function roomPieces(level: BreachLevel, room: RoomLevel, key = 'room'): EntityView[] {
  const dress = DRESSES.indexOf(dressOf(level, room))
  const out: EntityView[] = [entity(`${key}:floor`, ART.floor, at3(room.room.at, FLOOR_Y), { variant: dress })]
  out.push(...walls(room, key, dress))
  for (const f of furnitureOf(room)) if (f.kind !== 'bay') out.push(entity(`${key}:${f.kind}`, ART[f.kind], at3(f.at, FLOOR_Y), { facing: facingAlong(f.front), variant: f.kind === 'board' ? 0 : dress }))
  room.hatches.forEach((h, i) => out.push(...tunnel(level, h, `${key}:tunnel:${i}`)))
  return out
}

/** What breathes and lights in a room: the animal asleep in its bay, a tag a pen on the board, its lamp red while that fence stands broken and the zone has not signalled. */
export function roomLife(level: BreachLevel, room: RoomLevel, seconds: number, signalled: boolean, key = 'room'): EntityView[] {
  return furnitureOf(room).flatMap((f): EntityView[] => {
    const facing = facingAlong(f.front)
    if (f.kind === 'bay') return [entity(`${key}:bay`, ART.bay, at3(f.at, FLOOR_Y), { facing, variant: DRESSES.indexOf(dressOf(level, room)), clip: 'idle', clipTime: seconds % 2.5 })]
    if (f.kind !== 'board') return []
    const u = rightOf({ x: -f.front.x, z: -f.front.z })
    return room.hatches.map((h, i) => {
      const at = on(f.at, u, (i - (room.hatches.length - 1) / 2) * 0.64)
      return entity(`${key}:tag:${i}`, ART.board, at3(at, FLOOR_Y + 2.16), { facing, variant: 1000 + tunnelVariant(0, plateOf(level, h), h.pen), clip: h.hold === 'out' && !signalled ? 'on' : 'dead' })
    })
  })
}

/** The doors of a room with you at `p` below it. */
export function roomDoors(level: BreachLevel, room: RoomLevel, p: Vec2, key = 'room'): EntityView[] {
  return room.hatches.map((h, i) => {
    const { dir } = legsOf(h)[0]!
    return entity(`${key}:door:${i}`, ART.door, at3(h.mouth, FLOOR_Y), { facing: facingAlong({ x: -dir.x, z: -dir.z }), variant: tunnelVariant(0, plateOf(level, h), h.pen), clip: 'open', clipTime: doorOpen(h, p) })
  })
}

/** The room's walls in bays, open where a tunnel comes in. */
function walls(room: RoomLevel, key: string, dress: number): EntityView[] {
  const out: EntityView[] = []
  const dirs = room.hatches.map((h) => legsOf(h)[0]!.dir)
  for (const s of sidesOf(room)) {
    const middle = on(room.room.at, s.o, s.reach)
    // Along the wall to its right as you face it from inside.
    const u = rightOf(s.o)
    const mouths = room.hatches.flatMap((h, i) => (dirs[i]!.x * s.o.x + dirs[i]!.z * s.o.z > 0.7 ? [(h.mouth.x - middle.x) * u.x + (h.mouth.z - middle.z) * u.z] : []))
    // The bay stands in the wall's place with its own glass.
    const gaps = [...mouths.map((at): [number, number] => [at - ROOM_ART.tunnel.wide / 2, at + ROOM_ART.tunnel.wide / 2]), ...furnitureOf(room).filter((f) => f.kind === 'bay' && f.wall === s.name).map((f): [number, number] => [f.from, f.to])].sort((a, b) => a[0] - b[0])
    let from = -s.long
    const pieces: [number, number][] = []
    for (const [a, b] of gaps) {
      pieces.push([from, a])
      from = b
    }
    pieces.push([from, s.long])
    pieces.forEach(([a, b], i) => {
      if (b - a < 0.05) return
      out.push(entity(`${key}:wall:${s.name}:${i}`, ART.wall, at3(on(middle, u, (a + b) / 2), FLOOR_Y), { facing: facingAlong({ x: -s.o.x, z: -s.o.z }), length: b - a, variant: dress }))
    })
  }
  return out
}

/** One tunnel: its bays from the wall to the hatch's foot round its corner, its lamps, the foot itself. */
function tunnel(level: BreachLevel, h: RoomHatch, key: string): EntityView[] {
  const out: EntityView[] = []
  const T = ROOM_ART.tunnel
  const plate = plateOf(level, h)
  const legs = legsOf(h)
  let n = 0
  legs.forEach((leg, k) => {
    // Clear of the corner's square and of the hatch's foot.
    const from = k === 0 ? 0 : T.wide / 2
    const to = leg.length - (k + 1 < legs.length ? T.wide / 2 : ROOM_ART.shaft.toRoom)
    const bays = to - from > 0.05 ? Math.max(1, Math.round((to - from) / T.bay)) : 0
    for (let i = 0; i < bays; i++, n++) {
      // The pen's sign by the room and in every fifth bay after it; a leak between them.
      const kind = n % 5 === 1 || (bays === 1 && n === 0) ? 2 : n % 5 === 3 ? 3 : n % 2 === 0 ? 0 : 1
      const bay = (to - from) / bays
      out.push(entity(`${key}:bay:${n}`, ART.tunnel, at3(on(leg.from, leg.dir, from + (i + 0.5) * bay), FLOOR_Y), { facing: spanAlong(leg.dir), length: bay, variant: tunnelVariant(kind, plate, h.pen) }))
    }
    const lamps = bays === 0 ? 0 : Math.max(1, Math.round((to - from) / T.lampEvery))
    for (let i = 0; i < lamps; i++) {
      out.push(entity(`${key}:lamp:${k}:${i}`, ART.lamp, at3(on(leg.from, leg.dir, from + ((i + 0.5) * (to - from)) / lamps), FLOOR_Y + T.high - T.lampHangs), { facing: spanAlong(leg.dir) }))
    }
    if (k + 1 < legs.length) {
      // The corner: come into along its +X, left toward its +Z (0) or its -Z (1).
      const next = legs[k + 1]!.dir
      const f = spanAlong(leg.dir)
      out.push(entity(`${key}:corner`, ART.corner, at3(legs[k + 1]!.from, FLOOR_Y), { facing: f, variant: tunnelVariant(next.x * exact.sin(f) + next.z * exact.cos(f) > 0 ? 0 : 1, plate, h.pen) }))
    }
  })
  out.push(shaftOf(level, h, key))
  return out
}

/** The foot of a hatch with its ladder and its well, up to the ground at `top` over it. */
export function shaftOf(level: BreachLevel, h: RoomHatch, key: string, top = 0): EntityView {
  const last = legsOf(h).at(-1)!.dir
  return entity(`${key}:shaft`, ART.shaft, at3(h.at, top + FLOOR_Y), { facing: facingAlong({ x: -last.x, z: -last.z }), variant: tunnelVariant(0, plateOf(level, h), h.pen) })
}
