/**
 * Unit `breach-core`. The holes in the ceilings of his keepers' tunnels, where something heavy has broken in through an iron grate (breaksIn.ts): the opening is the grate's own, and under it lies the earth that came down, against a wall, with a gap beside it.
 * The ground is laid once and knows nothing of them; what is so tonight is `RoomsNight.grates`, and whoever goes by there asks here: he and the animals are kept off the edge of one and off its earth, he climbs by it, and small ones come in by it.
 */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { LandBelow, LandGrate } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GrateNight, RoomsNight } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { BREAKS_IN as B } from '../data/breaksIn.ts'
import { HEIGHTS } from '../data/ground.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Bounds, type Spot, type Vec2 } from '../geom/vec2.ts'
import { openNear } from '../ground/ways.ts'
import { below, feetOf, fitsAt, groundAt, spotOf, worldOf } from '../ground/world.ts'
import { floorBelow, halfOfGrate } from '../land/place/below.ts'

type Rooms = Pick<RoomsNight, 'grates'> | undefined

/** What lies under a grate once it has come down: the earth, its middle `at` on the floor; and where one stands beside it, clear of it. `wall`: the way to the wall it lies against; null: it lies in the middle of a crossing. */
export interface Earth { readonly box: Bounds; readonly at: Spot; readonly foot: Spot; readonly wall: Vec2 | null }
export interface Hole { readonly n: number; readonly g: LandGrate; readonly key: string; readonly opening: Bounds; readonly earth: Earth; readonly before?: true }

const boxAt = (at: Vec2, half: Vec2): Bounds => ({ min: sub(at, half), max: add(at, half) })

const earths = new WeakMap<LandBelow, Map<number, Earth>>()
/** Where the earth lies once that grate comes down: the same on every night of this ground. */
export function earthUnder(dug: LandBelow, g: LandGrate): Earth {
  let of = earths.get(dug)
  if (of === undefined) earths.set(dug, (of = new Map()))
  const had = of.get(g.cell)
  if (had !== undefined) return had
  const H = B.heap, along: Vec2 = g.northSouth ? { x: 0, z: 1 } : { x: 1, z: 0 }, across: Vec2 = { x: along.z, z: along.x }, put = (u: number, v: number): Vec2 => add(g.at, add(scale(across, u), scale(along, v)))
  const floors = (u: number): number => [-H.along, 0, H.along].filter((v) => { const p = put(u, v); return floorBelow(dug, p.x, p.z) !== undefined }).length
  /** To the first place that way where the floor ends for some of the earth's length, and whether it does for all of it: a wall, and no way on. */
  const side = (s: 1 | -1): { readonly s: 1 | -1; readonly far: number; readonly wall: boolean } => { let u = 0; while (u < 4 && floors(s * (u + 0.05)) === 3) u += 0.05; return { s, far: u, wall: floors(s * (u + 0.15)) === 0 } }
  const sides = [side(1), side(-1)] as const, wide = sides[0].far + sides[1].far
  const against = sides.filter((x) => x.wall).sort((p, q) => q.far - p.far || p.s - q.s)[(g.cell as number) % 2 === 0 && sides.every((x) => x.wall) ? 1 : 0], out = Math.min(H.out, wide - H.gap)
  const spot = (p: Vec2): Spot => ({ ...p, y: floorBelow(dug, p.x, p.z) ?? g.floor })
  const its = ((): Earth => {
    if (against === undefined || out < 0.4) { const p = put(H.middle + PLAYER.radius + 0.15, 0); return { box: boxAt(g.at, { x: H.middle, z: H.middle }), at: spot(g.at), foot: spot(p), wall: null } }
    const middle = against.s * (against.far - out / 2), half = add(scale(across, out / 2), scale(along, H.along))
    return { box: boxAt(put(middle, 0), { x: Math.abs(half.x), z: Math.abs(half.z) }), at: spot(put(middle, 0)), foot: spot(put(against.s * (against.far - out - PLAYER.radius - 0.12), 0)), wall: scale(across, against.s) }
  })()
  of.set(g.cell, its)
  return its
}

const known = new WeakMap<LandBelow, { readonly grates: readonly GrateNight[]; readonly holes: readonly Hole[] }>(), NONE: readonly Hole[] = []
/** The holes there are now. */
export function holesIn(level: Pick<BreachLevel, 'land'>, rooms: Rooms): readonly Hole[] {
  const dug = level.land?.below, grates = rooms?.grates
  if (dug === undefined || grates === undefined || !grates.some((g) => g.is === 'broken')) return NONE
  const had = known.get(dug)
  if (had !== undefined && had.grates === grates) return had.holes
  const holes = dug.grates.flatMap((g, n): Hole[] => { const its = grates.find((x) => x.cell === g.cell); return its?.is !== 'broken' ? [] : [had?.holes.find((h) => h.n === n) ?? { n, g, key: `below:hole:${g.cell}`, opening: boxAt(g.at, halfOfGrate(g)), earth: earthUnder(dug, g), ...(its.by === undefined && (its.at as number) === 0 ? { before: true as const } : {}) }] })
  // What only treads on another changes nothing here, and who has worked out a way round these goes by them still.
  const same = had !== undefined && had.holes.length === holes.length && holes.every((h, k) => h === had.holes[k]) ? had.holes : holes
  known.set(dug, { grates, holes: same })
  return same
}

const rims = new WeakMap<BreachLevel, Map<number, readonly Spot[]>>()
/** Where one stands who has come up out of a hole there: by the middle of each of its sides, where there is room for him and he comes on from there. */
export function rimOf(level: BreachLevel, g: LandGrate): readonly Spot[] {
  let of = rims.get(level)
  if (of === undefined) rims.set(level, (of = new Map()))
  let all = of.get(g.cell)
  if (all === undefined) {
    const h = halfOfGrate(g), w = worldOf(level)
    of.set(g.cell, (all = [{ x: h.x + B.off, z: 0 }, { x: -h.x - B.off, z: 0 }, { x: 0, z: h.z + B.off }, { x: 0, z: -h.z - B.off }].map((d): Spot => { const p = add(g.at, d); return { ...p, y: groundAt(level, p) } })
      .filter((p) => Math.abs(p.y - g.top) <= HEIGHTS.step * 2 && fitsAt(w, p, p.y, PLAYER.radius, HEIGHTS.you.stand) && openNear(level, 'person', p, 0.6) !== null)))
  }
  return all
}

/** What he can climb where he stands: from beside the earth up to the rim he looks to, or from the rim down beside the earth. Null: no hole is by him, or he comes out nowhere by it. */
export interface Climb { readonly hole: Hole; readonly up: boolean; readonly to: Spot; /** Where his hand goes. */ readonly hand: Spot }
export function climbAt(level: BreachLevel, rooms: Rooms, you: Pick<PlayerState, 'at' | 'feet' | 'yaw' | 'underground' | 'up' | 'jeep'>): Climb | null {
  const holes = holesIn(level, rooms)
  if (holes.length === 0 || you.underground !== null || you.up !== undefined || you.jeep !== undefined) return null
  const feet = feetOf(level, you), under = below(level, spotOf(level, you)) !== null
  for (const hole of holes) {
    if (distance(hole.g.at, you.at) > 5) continue
    const box = under ? hole.earth.box : hole.opening, on = nearest(box, you.at), rim = rimOf(level, hole.g)
    if (distance(on, you.at) > B.reach + PLAYER.radius || rim.length === 0 || (!under && Math.abs(feet - hole.g.top) > 1)) continue
    if (!under) return { hole, up: false, to: hole.earth.foot, hand: { ...on, y: hole.g.top } }
    const looks = { x: -exact.sin(you.yaw), z: -exact.cos(you.yaw) }, along = (p: Spot): number => (p.x - hole.g.at.x) * looks.x + (p.z - hole.g.at.z) * looks.z
    return { hole, up: true, to: rim.reduce((a, c) => (along(c) > along(a) + 1e-6 ? c : a)), hand: { x: hole.earth.at.x, z: hole.earth.at.z, y: hole.earth.at.y + B.heap.high * 0.8 } }
  }
  return null
}

const nearest = (b: Bounds, p: Vec2): Vec2 => ({ x: Math.max(b.min.x, Math.min(b.max.x, p.x)), z: Math.max(b.min.z, Math.min(b.max.z, p.z)) })
/** A place put out of a box by so much, over the nearest of its sides; `shut`: not over that one. */
function outOf(b: Bounds, p: Vec2, r: number, shut: Vec2 | null): Vec2 {
  const on = nearest(b, p), gap = distance(on, p)
  if (gap >= r) return p
  if (gap > 1e-6) return add(on, scale(sub(p, on), r / gap))
  const ways = ([[b.max.x - p.x, { x: 1, z: 0 }], [p.x - b.min.x, { x: -1, z: 0 }], [b.max.z - p.z, { x: 0, z: 1 }], [p.z - b.min.z, { x: 0, z: -1 }]] as const).filter(([, d]) => shut === null || d.x * shut.x + d.z * shut.z < 0.5)
  const [metres, way] = ways.reduce((x, y) => (y[0] < x[0] ? y : x))
  return add(p, scale(way, metres + r))
}

/** He where he comes to stand by the holes there are: not over one, above, nor in its earth, below. Whoever walks against either is led along it by as much of his step as it cost him, to where he gets by: below to the gap beside the earth. */
export function asideOfHoles(level: BreachLevel, rooms: Rooms, was: Vec2, player: PlayerState): PlayerState {
  const holes = holesIn(level, rooms)
  if (holes.length === 0 || player.underground !== null || player.up !== undefined || player.jeep !== undefined) return player
  const near = holes.filter((h) => distance(h.g.at, player.at) < 5)
  if (near.length === 0) return player
  const under = below(level, spotOf(level, player)) !== null, feet = feetOf(level, player)
  let { at } = player
  for (const h of near) {
    if (!under && Math.abs(feet - h.g.top) >= 1) continue
    const box = under ? h.earth.box : h.opening, wall = under ? h.earth.wall : null, out = outOf(box, at, PLAYER.radius, wall)
    if (out === at) continue
    const step = sub(at, was), long = exact.hypot2(step.x, step.z), lost = Math.min(long, distance(out, at)), turned = Math.abs(step.x) > Math.abs(step.z) ? { x: 0, z: 1 } : { x: 1, z: 0 }, middle = scale(add(box.min, box.max), 0.5)
    // Toward the gap, or to the side of it he is on already.
    const side = wall !== null && Math.abs(turned.x * wall.x + turned.z * wall.z) > 0.5 ? scale(wall, -1) : scale(turned, (out.x - middle.x) * turned.x + (out.z - middle.z) * turned.z >= 0 ? 1 : -1)
    at = lost < 1e-6 ? out : outOf(box, add(out, scale(side, lost * 0.8)), PLAYER.radius, wall)
  }
  return at === player.at ? player : { ...player, at }
}

/** The hole one is on its way through, up or down: by it, its feet under the ground there. */
export const leapsThrough = (level: BreachLevel, rooms: Rooms, a: Pick<Actor, 'at' | 'feet'>): Hole | undefined => holesIn(level, rooms).find((h) => distance(h.g.at, a.at) < 3 && a.feet! < h.g.top - 1e-3)

/** Who is over one comes off it at so many metres a tick at the least. */
const OFF = 0.15
/** An animal's step round the holes in the ground it goes over: come to the edge of one it goes along that, by the side that is nearer to where it was going. */
export function roundHoles(holes: readonly Hole[], from: Vec2, to: Vec2, rim: number): Vec2 {
  for (const { g } of holes) {
    const d = sub(to, g.at)
    if (exact.hypot2(d.x, d.z) >= rim) continue
    const f = sub(from, g.at), step = distance(from, to), a = exact.atan2(f.x, f.z), side = f.x * (to.z - from.z) - f.z * (to.x - from.x) > 0 ? -1 : 1, was = exact.hypot2(f.x, f.z), b = a + (was < rim - 0.2 ? 0 : side * (step / rim)), out = was < rim ? Math.min(rim, was + Math.max(step, OFF)) : Math.max(rim, was - step)
    return add(g.at, { x: exact.sin(b) * out, z: exact.cos(b) * out })
  }
  return to
}
