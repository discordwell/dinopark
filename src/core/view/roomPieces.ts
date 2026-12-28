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
import type { RoomHatch, RoomLevel, ZoneHatch } from '../../contract/room.ts'
import type { EntityView, NameSpot, Vec3 } from '../../contract/view.ts'
import { hasDinner, leftAt } from '../breach/dinnerAt.ts'
import { furnitureOf, rightOf, sidesOf } from '../breach/roomFurniture.ts'
import { depthUnder, hallFacing, hallKind, hallPoint, tunnelLegs } from '../breach/roomPlace.ts'
import { TUBS } from '../data/halls.ts'
import { ROOM } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { SPECIES } from '../data/species.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { entity, v3 } from './parkPlan.ts'
import { DRESSES, type Dress } from '../data/dresses.ts'
import { dressesOf } from './roomDress.ts'
import { hallIndex, wallIndex } from './hallView.ts'
import { railPieces } from './trolleyView.ts'
import { footOf, mouthVariant, wayPieces } from './wayInView.ts'

/** Which art stands for each piece. */
export const ART = {
  hatch: 'zone.hatch',
  wicket: 'gate.wicket',
  mast: 'prop.mast',
  bed: 'keeper.bed',
  tunnel: 'keeper.tunnel',
  along: 'keeper.along',
  lamp: 'keeper.lamp',
  shaft: 'keeper.shaft',
  corner: 'keeper.corner',
  door: 'keeper.door',
  floor: 'keeper.hall',
  wall: 'keeper.wall',
  bay: 'keeper.bay',
  rack: 'keeper.rack',
  board: 'keeper.board',
  bench: 'keeper.bench',
  lockers: 'keeper.lockers',
  stores: 'keeper.stores',
  trolley: 'keeper.trolley',
  chest: 'keeper.chest',
} as const satisfies Record<string, AssetName>

/** The room's and the tunnels' floor, world y. */
export const FLOOR_Y = -ROOM.floorDepthMetres

/** The animals in the order of the kit's plates (its penPlateVariant: 200 and this index). */
export const PLATES: readonly SpeciesId[] = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus', 'dilophosaurus', 'velociraptor', 'tyrannosaurus']

/** The animal of a hatch's pen as its plate's index. */
export function plateOf(level: Pick<BreachLevel, 'animals'>, h: RoomHatch): number {
  const species = level.animals.find((a) => a.pen === h.pen)?.species
  return Math.max(0, species === undefined ? 0 : PLATES.indexOf(species))
}

/** A tunnel bay's variant: its kind (0 plain, 1 a valve and a fuse box, 2 the pen's sign, 3 a leak; 4 to 6 plain, of the old brick works, glazed, and plated), its pen's plate and id. The pen's name hangs on it (nameSpots). */
export const tunnelVariant = (kind: 0 | 1 | 2 | 3 | 4 | 5 | 6, plate: number, pen: number): number => kind + 10 * plate + 100 * pen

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
  // R354: an area's own hall is all its own but the board of its pens; what is not still of it is hallView.ts's.
  const dress = DRESSES.indexOf(dressOf(level, room)), hall = hallIndex(room), lined = wallIndex(room)
  const out: EntityView[] = hall === null ? [entity(`${key}:floor`, ART.floor, at3(room.room.at, FLOOR_Y), { variant: dress })] : []
  out.push(...(hall === null || lined === null ? walls(room, key, dress) : walls(room, key, lined, 'keeper.own.wall')))
  furnitureOf(room).forEach((f, i) => {
    if (f.kind === 'own') out.push(entity(`${key}:own:${i}`, 'keeper.own.piece', at3(f.at, FLOOR_Y), { facing: facingAlong(f.front), variant: 10 * hall! + f.own! }))
    else if (f.kind !== 'bay') out.push(entity(`${key}:${f.kind}`, ART[f.kind], at3(f.at, FLOOR_Y), { facing: facingAlong(f.front), variant: f.kind === 'board' || f.kind === 'chest' ? 0 : dress }))
  })
  room.hatches.forEach((h, i) => out.push(...tunnel(level, h, `${key}:tunnel:${i}`, i, room.hall !== undefined)))
  return out
}

/**
 * The tags of the board (keeper.board): so far apart, hanging so far under its rail, and the board so wide, metres. 546 (2026-12-27, far-11 at a cupboard: "it has NO BACK, one sees the OUT lamp of the wall behind through
 * it"): in a hall of eight pens they went on past their board on both sides and stood in the cupboard beside it, through its back. So many hang there so small that they all hang on it.
 */
const TAG = { apart: 0.64, rail: 2.9, hangs: 0.74, board: 3.3 } as const
export const tagSize = (pens: number): number => Math.min(1, TAG.board / (pens * TAG.apart))

/** What breathes and lights in a room: the animal asleep in its bay, a tag a pen on the board with its gate shut, or open and red where its animals are out. */
export function roomLife(level: BreachLevel, room: RoomLevel, seconds: number, key = 'room', sling: Pick<EntityView, 'clip' | 'clipTime'> | null = null, /** R435: whose own has come home to its dinner. */ home: number | null = null): EntityView[] {
  return furnitureOf(room).flatMap((f): EntityView[] => {
    const facing = facingAlong(f.front)
    if (f.kind === 'bay') return [entity(`${key}:bay`, ART.bay, at3(f.at, FLOOR_Y), { facing, variant: DRESSES.indexOf(dressOf(level, room)), ...(sling ?? { clip: 'idle' as const, clipTime: seconds % 2.5 }) })]
    if (f.kind !== 'board') return []
    const u = rightOf({ x: -f.front.x, z: -f.front.z }), size = tagSize(room.hatches.length)
    return room.hatches.map((h, i) => {
      const at = on(f.at, u, (i - (room.hatches.length - 1) / 2) * TAG.apart * size)
      return entity(`${key}:tag:${i}`, ART.board, at3(at, FLOOR_Y + TAG.rail - TAG.hangs * size), { facing, scale: size, variant: 1000 + tunnelVariant(0, plateOf(level, h), h.pen), clip: atHome(h) || (h.pen as number) === home ? 'dead' : 'on' })
    })
  })
}

/** Whether what is kept at a hatch is there, as its keepers' board and its door's lamp have it. */
const atHome = (h: RoomHatch): boolean => h.hold !== 'out'

/** What the map prints where a hatch comes up: the pen's name and its kind, or the house it lies in (far-4, 95: "the barn has no name"). */
export function doorWords(level: BreachLevel, h: Pick<ZoneHatch, 'pen' | 'at' | 'whose'>): { readonly name: string; readonly kind: string | null } {
  const house = level.paper?.houses.find((x) => x.hatch !== undefined && Math.abs(x.hatch.x - h.at.x) + Math.abs(x.hatch.z - h.at.z) < 0.5)
  const species = level.animals.find((a) => a.pen === h.pen)?.species, kind = species === undefined ? null : SPECIES[species].name
  const name = house?.name ?? level.paper?.pens.find((p) => p.id === h.pen)?.name ?? null
  // A stall's own, by its name (R370).
  const own = h.whose === undefined ? undefined : level.paper?.pens.find((p) => p.id === h.whose!.pen)?.name
  return name === null ? { name: kind ?? '', kind: null } : { name, kind: own ?? kind }
}

/** The doors of a room, each as far up as `up` says (RoomsNight.doors); the one that is `bolted` with its lamp red. */
export function roomDoors(level: BreachLevel, room: RoomLevel, up: readonly number[] | undefined, key = 'room', bolted?: number, plates?: readonly number[]): EntityView[] {
  return room.hatches.map((h, i) => {
    const { dir } = legsOf(h)[0]!
    if (h.own !== undefined) return entity(`${key}:door:${i}`, 'keeper.way.door', at3(h.mouth, FLOOR_Y), { facing: facingAlong({ x: -dir.x, z: -dir.z }), variant: mouthVariant(h), clip: 'open', clipTime: up?.[i] ?? 0 })
    return entity(`${key}:door:${i}`, ART.door, at3(h.mouth, FLOOR_Y), { facing: facingAlong({ x: -dir.x, z: -dir.z }), variant: tunnelVariant(((atHome(h) ? 0 : 1) + (h.pen === bolted ? 2 : 0)) as 0 | 1 | 2 | 3, plateOf(level, h), h.pen), ...((up?.[i] ?? 0) > 0 || (plates?.[i] ?? 0) <= 0 ? { clip: 'open', clipTime: up?.[i] ?? 0 } : { clip: 'hold', clipTime: plates![i]! }) })
  })
}

/** Where the words lie on the board over a door (keeper.door), out from the middle of its sill, metres. */
const DOOR_SIGN = { x: 0.5, y: 3.8, z: 0.14, wide: 2.1, high: 0.86 } as const

/** Where the kit has the plate of a kind (keeper.ts plateOf) over a door, on a tunnel's sign, at a corner, at the foot of a ladder and on the board: there hangs the pen's own animal (R381). Out from the piece's middle, up, off its face, and its side, metres. */
const PLATE = {
  door: [-1.08, 3.8, 0.17, 0.88], tag: [0, 0.24, 0.23, 0.46], corner: [0, 1.64, -1.44, 0.56], sign: [1.47, 1.66, -1.436, 0.78], foot: [0, 1.52, -ROOM_ART.foot.past + 0.06, 1], ladder: [-0.88, 1.78, -1.43, 0.66],
} as const
/** Every such place of every room of the night, for the plates the pens' gates wear (src/game/horror/namePlates.ts): a pen has one name, above and below and on the map. */
export function nameSpots(level: BreachLevel): NameSpot[] {
  return (level.rooms ?? []).flatMap((room) => {
    const by = depthUnder(level, room)
    const spots: NameSpot[] = []
    /** On the piece at `o` turned by `facing`: `x` to its right, `y` over its foot, `z` out of its middle; `turn`: its own face turned about. */
    const hang = (pen: number, o: Vec3, facing: number, x: number, y: number, z: number, width: number, height: number, turn = 0, door?: NameSpot['door']): void => {
      const f = facing + turn, [c, s] = [exact.cos(f), exact.sin(f)]
      spots.push({ pen, at: v3(o.x + x * c + z * s, o.y + y - by, o.z - x * s + z * c), facing: f, width, height, ...(door === undefined ? {} : { door }) })
    }
    const pens = new Map(room.hatches.map((h) => [h.pen as number, h]))
    /** The animal whose door it is: a stall's own, not the one that sleeps in it tonight. */
    const beast = (pen: number, e: EntityView, [x, y, z, side]: readonly [number, number, number, number], turn = 0, lit = true): void => {
      hang(pens.get(pen)!.whose?.pen ?? pen, e.at, e.facing, turn === Math.PI ? x : e.asset === ART.tunnel ? -x : x, y, z, side, side, turn)
      spots.push({ ...spots.pop()!, animal: { lit } })
    }
    for (const e of [...roomPieces(level, room), ...roomDoors(level, room, undefined), ...roomLife(level, room, 0)]) {
      const pen = Math.floor((e.variant ?? 0) / 100) - (e.asset === ART.board ? 10 : 0)
      if (!pens.has(pen)) continue
      if (e.asset === ART.door) {
        const home = atHome(pens.get(pen)!)
        hang(pen, e.at, e.facing, DOOR_SIGN.x, DOOR_SIGN.y, DOOR_SIGN.z, DOOR_SIGN.wide, DOOR_SIGN.high, 0, { ...doorWords(level, pens.get(pen)!), home })
        beast(pen, e, PLATE.door, 0, home)
      } else if (e.asset === ART.shaft) {
        const free = (e.variant ?? 0) % 10 === 1
        if (free) hang(pen, e.at, e.facing, 0, 2.16, -ROOM_ART.foot.past + 0.06, 1.7, 0.5); else hang(pen, e.at, e.facing, 0.88, 1.78, -1.45, 0.92, 0.28)
        beast(pen, e, free ? PLATE.foot : PLATE.ladder)
      } else if (e.asset === ART.corner) {
        hang(pen, e.at, e.facing, 0, 2.1, -1.44, 1.1, 0.27, -Math.PI / 2)
        beast(pen, e, PLATE.corner, -Math.PI / 2)
      } else if (e.asset === ART.tunnel && (e.variant ?? 0) % 10 === 2) for (const [turn, x] of [[0, -0.2], [Math.PI, 0.2]] as const) {
        hang(pen, e.at, e.facing, x, 1.66, -1.45, 1.5, 0.44, turn)
        beast(pen, e, PLATE.sign, turn)
      } else if (e.asset === ART.board && e.key.includes(':tag:')) {
        const k = e.scale, [x, y, z, side] = PLATE.tag
        hang(pen, e.at, e.facing, 0, -0.16 * k, 0.215 * k, 0.52 * k, 0.15 * k)
        beast(pen, e, [x * k, y * k, z * k, side * k])
      }
    }
    // R433: on the label of the cold tub, whose it is: the young one's that cries by it, where it is one of the player's own yard. Both its labels, as the tub has them (halls/a-hatchery.ts `cradle`).
    if (level.yard !== undefined && hallKind(room) === 'hatchery') {
      const tub = hallPoint(room, TUBS.dark), f = hallFacing(room)
      for (const turn of [0, Math.PI]) hang(-1, v3(tub.x, FLOOR_Y, tub.z), f, 0, 0.52, 0.712, 0.34, 0.14, turn, { name: level.yard.name, kind: null, home: null })
    }
    return spots
  })
}

/** The room's walls in bays, open where a tunnel comes in. */
function walls(room: RoomLevel, key: string, dress: number, asset: AssetName = ART.wall): EntityView[] {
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
      out.push(entity(`${key}:wall:${s.name}:${i}`, asset, at3(on(middle, u, (a + b) / 2), FLOOR_Y), { facing: facingAlong({ x: -s.o.x, z: -s.o.z }), length: b - a, variant: dress }))
    })
  }
  return out
}

/** The stretch of a leg that is tunnel, clear of the corner's square and of the hatch's foot, and its bays. */
function stretchOf(legs: readonly Leg[], k: number): { readonly from: number; readonly to: number; readonly bays: number } {
  const T = ROOM_ART.tunnel
  const from = k === 0 ? 0 : T.wide / 2
  const to = legs[k]!.length - (k + 1 < legs.length ? T.wide / 2 : ROOM_ART.shaft.toRoom)
  return { from, to, bays: to - from > 0.05 ? Math.max(1, Math.round((to - from) / T.bay)) : 0 }
}

/** The middle of bay `n` of a tunnel, metres from its door. */
function bayMetres(legs: readonly Leg[], n: number): number {
  let before = 0, k = 0, left = n
  for (; k < legs.length - 1 && left >= stretchOf(legs, k).bays; k++) { left -= stretchOf(legs, k).bays; before += legs[k]!.length }
  const { from, to, bays } = stretchOf(legs, k)
  return before + from + ((left + 0.5) * (to - from)) / Math.max(1, bays)
}

/**
 * What stands along each hatch's tunnel and along no other of its zone, by the number of its bay from the room: the piece of keeper.along. Nearest the pen what is
 * given to the animal over it, or what that left; nearer the room the keepers' own things, each once in a park while there are any left.
 */
const alongMemo = new WeakMap<object, ReadonlyMap<RoomHatch, ReadonlyMap<number, number>>>()
export function alongOf(level: Pick<BreachLevel, 'rooms' | 'animals' | 'bigOne'>): ReadonlyMap<RoomHatch, ReadonlyMap<number, number>> {
  const { rooms } = level
  if (rooms === undefined) return new Map()
  let all = alongMemo.get(rooms)
  if (all !== undefined) return all
  const { animals, keepers, apartMetres } = ROOM_ART.along
  const used = new Array<number>(animals + keepers).fill(0)
  const laid = new Map<RoomHatch, Map<number, number>>()
  for (const room of rooms) {
    const here = new Set<number>()
    const slots = room.hatches.map((h) => {
      const legs = legsOf(h)
      const bays = legs.reduce((n, _, k) => n + stretchOf(legs, k).bays, 0)
      const things = bays < 3 ? 0 : Math.max(1, Math.floor((bays * ROOM_ART.tunnel.bay) / apartMetres))
      laid.set(h, new Map())
      // The first from the pen is the last of these. Never in the bay with the pen's sign (1), nor two in one; R435: nor where her dinner stands, which he may push on.
      return Array.from({ length: things }, (_, i) => Math.max(2, Math.min(bays - 1, Math.round(((i + 1) * bays) / (things + 1))))).filter((n) => !hasDinner(level, room, h) || Math.abs(bayMetres(legs, n) - leftAt(h)) > ROOM_ART.tunnel.bay)
    })
    const lay = (i: number, piece: number): void => {
      const bay = slots[i]!.pop()!
      laid.get(room.hatches[i]!)!.set(bay, piece)
      here.add(piece)
      used[piece]!++
    }
    const least = (from: readonly number[]): number | undefined => from.filter((p) => !here.has(p)).sort((a, b) => used[a]! - used[b]! || a - b)[0]
    const his = (i: number): readonly number[] => { const p = plateOf(level, room.hatches[i]!); return hasDinner(level, room, room.hatches[i]!) ? [2 * p + 1] : [2 * p, 2 * p + 1] }
    // One of its own animal's for each first, then a second where there is room for it, then the keepers'.
    for (const again of [false, true]) room.hatches.forEach((_, i) => {
      const piece = least(his(i))
      if (slots[i]!.length > (again ? 1 : 0) && piece !== undefined) lay(i, piece)
    })
    // R354: on the journey the keepers' are dealt as he walks, each once in the whole night (breach/tunnelHappens.ts).
    if (room.hall !== undefined) continue
    const own = Array.from({ length: keepers }, (_, i) => animals + i)
    room.hatches.forEach((_, i) => { while (slots[i]!.length > 0) lay(i, least(own) ?? own[slots[i]!.length % keepers]!) })
  }
  alongMemo.set(rooms, (all = laid))
  return all
}

/** The middle of the bay of a tunnel nearest to `metres` from its door that has nothing along it and no sign, and the way toward its pen there. */
export function freeBay(level: Pick<BreachLevel, 'rooms' | 'animals'>, h: RoomHatch, metres: number): { readonly at: Vec2; readonly dir: Vec2 } | null {
  const legs = legsOf(h), along = alongOf(level).get(h), all = legs.reduce((sum, _, k) => sum + stretchOf(legs, k).bays, 0), found: { at: Vec2; dir: Vec2; off: number }[] = []
  let n = 0, before = 0
  legs.forEach((leg, k) => {
    const { from, to, bays } = stretchOf(legs, k)
    for (let j = 0; j < bays; j++, n++) { const m = from + ((j + 0.5) * (to - from)) / bays; if (along?.has(n) !== true && n > 1 && n < all - 1 && !(all >= ROOM_ART.tunnel.signsAgainBays && n === Math.floor(all / 2))) found.push({ at: on(leg.from, leg.dir, m), dir: leg.dir, off: Math.abs(before + m - metres) }) }
    before += leg.length
  })
  return found.length === 0 ? null : found.reduce((a, b) => (b.off < a.off ? b : a))
}

/** 463: what bay `n` of `all` is lined with, in a hall's tunnel `i`: as every keepers' way at both ends and about the sign half way; in the two stretches between, a long one is of two other makings (keeper.tunnel's 4 to 6), another two in the next. */
export function liningOf(all: number, n: number, i: number): 0 | 4 | 5 | 6 {
  if (all < ROOM_ART.tunnel.signsAgainBays) return 0
  const half = Math.floor(all / 2), first = n >= Math.round(all * 0.14) && n < half - 1, second = n > half + 1 && n < Math.round(all * 0.86)
  return first ? ((4 + (i % 3)) as 4 | 5 | 6) : second ? ((4 + ((i + 1) % 3)) as 4 | 5 | 6) : 0
}

/** One tunnel: its bays from the wall to the hatch's foot round its corner, what stands along it, its lamps, the foot itself. `i`: which of its room's. */
function tunnel(level: BreachLevel, h: RoomHatch, key: string, i: number, free: boolean): EntityView[] {
  // R402: an area's own way down is all its own.
  if (h.own !== undefined) return wayPieces(h, key)
  const out: EntityView[] = []
  const T = ROOM_ART.tunnel
  const plate = plateOf(level, h)
  const legs = legsOf(h)
  const along = alongOf(level).get(h)
  const all = legs.reduce((sum, _, k) => sum + stretchOf(legs, k).bays, 0)
  let n = 0
  legs.forEach((leg, k) => {
    const { from, to, bays } = stretchOf(legs, k)
    for (let j = 0; j < bays; j++, n++) {
      const thing = along?.get(n)
      // The pen's sign by the room, and once more half way along a long one; one leak in a zone; a valve now and then.
      const signed = n === Math.min(1, all - 1) || (all >= T.signsAgainBays && n === Math.floor(all / 2) && thing === undefined)
      // 463 (far-10, 2026-12-27: "valve wheel and fuse box come by 4 times: COPY-PASTE WALL"): the valve and its box stand once in a hall's tunnels, in the second as the leak does in the first; and a
      // long one goes through other works than the plain ones on its way (keeper.tunnel's linings), so that no stretch of it comes by twice.
      const kind = signed ? 2 : i === 0 && n === Math.min(3, all - 1) && thing === undefined ? 3 : i === 1 && n === Math.min(4, all - 1) && thing === undefined ? 1 : liningOf(all, n, i)
      const bay = (to - from) / bays
      const at = at3(on(leg.from, leg.dir, from + (j + 0.5) * bay), FLOOR_Y)
      out.push(entity(`${key}:bay:${n}`, ART.tunnel, at, { facing: spanAlong(leg.dir), length: bay, variant: tunnelVariant(kind, plate, h.pen) }))
      // On one wall and then the other.
      if (thing !== undefined) out.push(entity(`${key}:along:${n}`, ART.along, at, { facing: spanAlong(leg.dir) + (n % 2 === 0 ? Math.PI : 0), variant: thing }))
    }
    const lamps = bays === 0 ? 0 : Math.max(1, Math.round((to - from) / T.lampEvery))
    for (let j = 0; j < lamps; j++) {
      // One keepers' way has its old amber lamps, the next cold tubes; here and there one is out, but not over a thing with no light of its own.
      const over = n - bays + ((j + 0.5) * bays) / lamps
      const dark = lamps > 2 && (j + h.pen) % 5 === 3 && ![...(along ?? [])].some(([at, piece]) => Math.abs(at + 0.5 - over) < 2 && !(ROOM_ART.along.lit as readonly number[]).includes(piece))
      const lamp = dark ? 2 : i % 2
      out.push(entity(`${key}:lamp:${k}:${j}`, ART.lamp, at3(on(leg.from, leg.dir, from + ((j + 0.5) * (to - from)) / lamps), FLOOR_Y + T.high - T.lampHangs), { facing: spanAlong(leg.dir), variant: lamp }))
    }
    if (k + 1 < legs.length) {
      // The corner: come into along its +X, left toward its +Z (0) or its -Z (1).
      const next = legs[k + 1]!.dir
      const f = spanAlong(leg.dir)
      out.push(entity(`${key}:corner`, ART.corner, at3(legs[k + 1]!.from, FLOOR_Y), { facing: f, variant: tunnelVariant(next.x * exact.sin(f) + next.z * exact.cos(f) > 0 ? 0 : 1, plate, h.pen) }))
    }
  })
  out.push(shaftOf(level, h, key, 0, free))
  // R384: and the rails, where it is long enough for a trolley.
  const room = level.rooms?.find((r) => (r.hatches as readonly RoomHatch[]).includes(h))
  if (free && room !== undefined) out.push(...railPieces(room, h as ZoneHatch, key))
  return out
}

/** The foot of a hatch with its ladder and its well, up to the ground at `top` over it; `free`: a small room with the ladder standing in it (ROOM_ART.foot). */
export function shaftOf(level: BreachLevel, h: RoomHatch, key: string, top = 0, free = false): EntityView {
  if (h.own !== undefined) return footOf(h, key, top)
  const last = legsOf(h).at(-1)!.dir
  return entity(`${key}:shaft`, ART.shaft, at3(h.at, top + FLOOR_Y), { facing: facingAlong({ x: -last.x, z: -last.z }), variant: tunnelVariant(free ? 1 : 0, plateOf(level, h), h.pen) })
}
