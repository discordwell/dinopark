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

/** So far from every wall. */
const CLEAR = 0.46
const boxAt = (at: Vec2, half: Vec2): Bounds => ({ min: sub(at, half), max: add(at, half) })

const earths = new WeakMap<LandBelow, Map<number, Earth>>()
/** Where the earth lies once that grate comes down: the same on every night of this ground. */
export function earthUnder(dug: LandBelow, g: LandGrate): Earth {
  let of = earths.get(dug)
  if (of === undefined) earths.set(dug, (of = new Map()))
  const had = of.get(g.cell)
  if (had !== undefined) return had
  const H = B.heap, along: Vec2 = g.northSouth ? { x: 0, z: 1 } : { x: 1, z: 0 }, across: Vec2 = { x: along.z, z: along.x }, put = (u: number, v: number): Vec2 => add(g.at, add(scale(across, u), scale(along, v))), has = (p: Vec2): boolean => floorBelow(dug, p.x, p.z) !== undefined
  // A grate may lie half over the end of its tunnel, or of the square of a crossing: the earth lies where there is floor, as near under it as that lets it.
  const reach = (s: 1 | -1): number => { let v = 0; while (v < 2 * H.along && has(put(0, s * (v + 0.05)))) v += 0.05; return s * v }, [low, high] = [reach(-1), reach(1)], long = Math.min(H.along, (high - low) / 2), fits = (half: number): number => Math.max(low + half, Math.min(high - half, 0)), mid = fits(long)
  const floors = (u: number): number => [mid - long + 0.05, mid, mid + long - 0.05].filter((v) => has(put(u, v))).length
  /** To the first place that way where the floor ends for some of the earth's length, and whether it does for all of it: a wall, and no way on. */
  const side = (s: 1 | -1): { readonly s: 1 | -1; readonly far: number; readonly wall: boolean } => { let u = 0; while (u < 4 && floors(s * (u + 0.05)) === 3) u += 0.05; return { s, far: u, wall: floors(s * (u + 0.15)) === 0 } }
  const sides = [side(1), side(-1)] as const, wide = sides[0].far + sides[1].far
  const against = sides.filter((x) => x.wall).sort((p, q) => q.far - p.far || p.s - q.s)[(g.cell as number) % 2 === 0 && sides.every((x) => x.wall) ? 1 : 0], out = Math.min(H.out, wide - H.gap)
  const spot = (p: Vec2): Spot => ({ ...p, y: floorBelow(dug, p.x, p.z) ?? g.floor })
  /** Of those the first where a raptor stands, which is a little wider than he. */
  const free = (all: readonly Vec2[]): Spot => spot(all.find((p) => [[0, CLEAR], [0, -CLEAR], [CLEAR, 0], [-CLEAR, 0], [CLEAR, CLEAR], [CLEAR, -CLEAR], [-CLEAR, CLEAR], [-CLEAR, -CLEAR]].every(([x, z]) => has({ x: p.x + x!, z: p.z + z! }))) ?? all[0]!)
  const its = ((): Earth => {
    if (against === undefined || out < 0.4) { const v = fits(H.middle), by = H.middle + PLAYER.radius + 0.05; return { box: boxAt(put(0, v), { x: H.middle, z: H.middle }), at: spot(put(0, v)), foot: free([put(by, v), put(-by, v), put(0, v + by), put(0, v - by)]), wall: null } }
    const middle = against.s * (against.far - out / 2), half = add(scale(across, out / 2), scale(along, long)), by = against.s * (against.far - out - PLAYER.radius - 0.12)
    return { box: boxAt(put(middle, mid), { x: Math.abs(half.x), z: Math.abs(half.z) }), at: spot(put(middle, mid)), foot: free([put(by, mid), put(by, mid - long / 2), put(by, mid + long / 2)]), wall: scale(across, against.s) }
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
/**
 * An animal's step round the holes in the ground it goes over: come to the edge of one it goes along that, by the side that is nearer to where it was going; and straight at it always by the same one, or it would stand where it is, to and fro.
 */
export function roundHoles(holes: readonly Hole[], from: Vec2, to: Vec2, rim: number): Vec2 {
  for (const { g } of holes) {
    const d = sub(to, g.at)
    if (exact.hypot2(d.x, d.z) >= rim) continue
    const f = sub(from, g.at), goes = sub(to, from), step = distance(from, to), was = exact.hypot2(f.x, f.z), straight = -(f.x * goes.x + f.z * goes.z) > 0.64 * was * step
    const side = straight || f.x * goes.z - f.z * goes.x <= 0 ? 1 : -1, b = exact.atan2(f.x, f.z) + (was < rim - 0.2 ? 0 : side * (step / rim)), out = was < rim ? Math.min(rim, was + Math.max(step, OFF)) : Math.max(rim, was - step)
    return add(g.at, { x: exact.sin(b) * out, z: exact.cos(b) * out })
  }
  return to
}
/** What is left of a way over the ground without the places of it that lie in a hole: nobody comes to those. */
export const wayRound = (holes: readonly Hole[], way: readonly Spot[], rim: number): readonly Spot[] => (way.some((p) => inOne(holes, p, rim)) ? way.filter((p) => !inOne(holes, p, rim)) : way)
const inOne = (holes: readonly Hole[], p: Spot, rim: number): boolean => holes.some(({ g }) => distance(g.at, p) < rim + 0.3 && Math.abs(p.y - g.top) < 1)
