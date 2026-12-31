/**
 * What the day shows of the night's ground (R255, R315): the banks between what the player placed, and the drop on the guests' side of a
 * sunk pen. The heights are the land's own (src/core/land), read every STEP metres and drawn in where a path or a
 * building stands, so that everything the day lays flat stays flat. What the keepers dig for themselves (their yards and roads) is
 * left out: a lane or a yard in sight costs a pen its star, and the day may not show one that counts for nothing.
 */
import type { OwnPost } from '../../contract/ownPark.ts'
import type { LandLevel, LandSide } from '../../contract/land.ts'
import type { EntityView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { H, KIND, W, type FbPark } from '../frontback/park.ts'
import { SPOT } from '../data/scenery.ts'
import { cellOfSpot, spotsOf, sxOf, syOf } from '../frontback/pieces.ts'
import { railSquares } from '../frontback/rules.ts'
import { atan, cos, sin } from '../geom/exactMath.ts'
import { groundOf } from '../land/ground.ts'

/** Metres between two heights: the ground's own grid is of one metre, and from as high as the day looks four are as good. */
const STEP = 4
/**
 * A path is paved down the middle of its cell, so many metres in from the cell's edge. A bank begins there, and rises no faster than `slope`: the day
 * looks down at thirty degrees, and a steeper one would stand before the path behind it.
 */
const EDGE = { path: 5, slope: 0.5, most: 12 } as const
/** Metres round a spot of the garden that are level with it: from there to the next height no bank comes into it. */
const ROUND_SPOT = STEP / 2
/** Lower than this it is lawn. */
export const LEAST = 0.3

export interface Relief {
  readonly step: number
  readonly cols: number
  readonly rows: number
  /** Metres over the lawn at node (i, j). */
  readonly height: Float32Array
  /** The posts of the high land's old cable, where one stands (areas/relief.ts). */
  readonly cable?: readonly OwnPost[]
  /** The sides of sunk pens guests look in from: the wall's top edge, and how deep the floor lies. */
  readonly drops: readonly { readonly pen: number; readonly side: LandSide; readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly deep: number }[]
}
/** Not where the bank is lower than this, metres: at its foot a stone would lie in the walk. */

type Site = Pick<FbPark, 'kind' | 'terrain' | 'decor' | 'pens'>
/** How high a bank may be at a place at the most, for what lies flat round it: `level` are cells the heart's pieces stand on, and any other the day keeps level. */
function mostAt(park: Site, level: readonly number[]): (x: number, z: number) => number {
  // Along a pen the walk is paved out to the rail: the lawn came up through that paving in patches, under its beds of flowers (2026-12-31).
  // His own hedges and beds stand on level ground too: the whole square of them, and beside a walk or a lane, whose squares are level along their paving only, the spots themselves
  // and what a height reaches round them (D287: the bench far-8 set by a lane's end stood half in the bank).
  const spots = (park.decor ?? []).flatMap((p) => spotsOf(p) ?? []), whole = new Set([...level, ...railSquares(park).map((r) => r.cell)]), kept = new Set([...level, ...spots.map(cellOfSpot)])
  const set = new Map<number, (readonly [number, number, number, number])[]>()
  for (const s of spots) { const c = cellOfSpot(s), x = sxOf(s) * SPOT.metres, z = syOf(s) * SPOT.metres, r = SPOT.metres; set.set(c, [...(set.get(c) ?? []), [x - ROUND_SPOT, z - ROUND_SPOT, x + r + ROUND_SPOT, z + r + ROUND_SPOT]]) }
  // A path over water has the water beside it, and no bank: square patches of sand had lain in the lake on both sides of one (player c, 2026-12-30).
  const isWay = (c: number): boolean => (park.kind[c] === KIND.path || park.kind[c] === KIND.lane) && park.terrain[c] !== 'water'
  const isFlat = (c: number): boolean => park.kind[c] !== KIND.free || kept.has(c) || (park.terrain[c] !== 'open' && park.terrain[c] !== 'forest')
  /** Each cell's own flat ground, as boxes in metres: all of it, or a way's paving out to each neighbour it goes on in. */
  const flat = Array.from({ length: W * H }, (_, c): readonly (readonly [number, number, number, number])[] => {
    if (!isFlat(c)) return []
    const x = c % W, y = Math.floor(c / W), [x0, z0, x1, z1] = [x * M, y * M, (x + 1) * M, (y + 1) * M]
    if (!isWay(c) || whole.has(c)) return [[x0, z0, x1, z1]]
    const e = EDGE.path
    const goes = (dx: number, dy: number): number => (x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H && isFlat(c + dx + dy * W) ? 0 : e)
    return [[x0 + goes(-1, 0), z0 + e, x1 - goes(1, 0), z1 - e], [x0 + e, z0 + goes(0, -1), x1 - e, z1 - goes(0, 1)], ...(set.get(c) ?? [])]
  })
  return (x, z) => {
    let near: number = EDGE.most
    const cx = Math.min(W - 1, Math.floor(x / M)), cy = Math.min(H - 1, Math.floor(z / M))
    for (let y = Math.max(0, cy - 1); y <= Math.min(H - 1, cy + 1); y++) for (let w = Math.max(0, cx - 1); w <= Math.min(W - 1, cx + 1); w++) {
      for (const [x0, z0, x1, z1] of flat[y * W + w]!) {
        const dx = Math.max(x0 - x, x - x1, 0), dz = Math.max(z0 - z, z - z1, 0)
        near = Math.min(near, Math.sqrt(dx * dx + dz * dz))
      }
    }
    return near * EDGE.slope
  }
}
/** The ground as it was, with what stands there now on level ground: a riding trail he had just paid for lay under the old banks, out of sight, till the new ground had been worked out (a player in each of two tests, 2026-12-30). */
export function levelled(r: Relief, park: Site, level: readonly number[] = []): Relief {
  const most = mostAt(park, level)
  return { ...r, height: r.height.map((h, k) => (h === 0 ? 0 : Math.min(h, most((k % r.cols) * r.step, Math.floor(k / r.cols) * r.step)))) }
}
export function reliefOf(land: LandLevel, park: Site, level: readonly number[] = []): Relief {
  const g = groundOf(land), most = mostAt(park, level)
  const cols = (W * M) / STEP + 1, rows = (H * M) / STEP + 1
  const height = new Float32Array(cols * rows)
  for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
    const x = i * STEP, z = j * STEP, top = g.top[z * g.cols + x]!
    if (top > LEAST) height[j * cols + i] = Math.min(top, most(x, z))
  }
  const drops = land.haha.flatMap(({ pen, looks }) => {
    const pit = land.pits.find((p) => p.pen === pen)
    if (pit === undefined || pit.y >= 0) return []
    const { min: a, max: b } = pit.box
    const line = { north: [a.x, a.z, b.x, a.z], south: [a.x, b.z, b.x, b.z], west: [a.x, a.z, a.x, b.z], east: [b.x, a.z, b.x, b.z] } as const
    return looks.map((side) => { const [x0, z0, x1, z1] = line[side]; return { pen: pen as number, side, x0, z0, x1, z1, deep: -pit.y } })
  })
  return { step: STEP, cols, rows, height, drops }
}

/** A square of it: the heights of its corners round from the north-west one, and whether it is drawn folded from that one to the south-east, or the other way: along the shorter way over, so that a crest is a line and not a saw. Null where it is lawn. */
export function squareOf(r: Relief, i: number, j: number): { readonly a: number; readonly b: number; readonly c: number; readonly d: number; readonly folds: 'ac' | 'bd' } | null {
  const k = j * r.cols + i, a = r.height[k]!, b = r.height[k + r.cols]!, c = r.height[k + r.cols + 1]!, d = r.height[k + 1]!
  return Math.max(a, b, c, d) < LEAST ? null : { a, b, c, d, folds: Math.abs(a - c) < Math.abs(b - d) ? 'ac' : 'bd' }
}

/** Metres over the lawn at a place, on the very faces the day draws (game/builder/dayRelief.ts): whoever stands there neither sinks nor floats. */
export function reliefAt(r: Relief, x: number, z: number): number {
  const u = x / r.step, v = z / r.step
  const i = Math.floor(u), j = Math.floor(v)
  if (i < 0 || j < 0 || i >= r.cols - 1 || j >= r.rows - 1) return 0
  const q = squareOf(r, i, j)
  if (!q) return 0
  const { a, b, c, d } = q, s = u - i, t = v - j
  if (q.folds === 'ac') return t >= s ? a + (b - a) * t + (c - b) * s : a + (d - a) * s + (c - d) * t
  return s + t <= 1 ? a + (d - a) * s + (b - a) * t : c + (b - c) * (1 - s) + (d - c) * (1 - t)
}

/** What lies flat in the turf lies as the bank does under it. */
function leaning(r: Relief, { at: { x, z }, facing }: EntityView): Pick<EntityView, 'tilt' | 'roll'> {
  const by = 1.5, dx = (reliefAt(r, x + by, z) - reliefAt(r, x - by, z)) / (2 * by), dz = (reliefAt(r, x, z + by) - reliefAt(r, x, z - by)) / (2 * by), [s, c] = [sin(facing), cos(facing)]
  return { tilt: atan(dx * s + dz * c), roll: atan(dx * c - dz * s) }
}

/** The day's scenery on it: what grows or stands on a bank at its height, and no fence where guests look in over a drop, but round the pens of `fenced`. */
export function onRelief(r: Relief, views: readonly EntityView[], fenced?: ReadonlySet<number>): readonly EntityView[] {
  const open = new Set(r.drops.flatMap((d) => (fenced?.has(d.pen) ? [] : [`pen:${d.pen}:fence:${d.side}`])))
  return views.flatMap((e) => {
    if (open.size > 0 && e.key.includes(':fence:') && open.has(e.key.replace(/(:[ab])?(:look\d+)?$/, ''))) return []
    // A wood's floor is a square of its own, 24 m across and flat: the bank goes over it. Lifted to the height of its middle it hung in the air (seen at eye height, 2026-12-27).
    if (e.asset === 'ground.forest') return [e]
    const up = e.length === null ? reliefAt(r, e.at.x, e.at.z) : 0
    return up < 0.05 ? [e] : [{ ...e, key: `${e.key}^${up.toFixed(1)}`, at: { ...e.at, y: e.at.y + up }, ...(e.asset === 'staff.grate' ? leaning(r, e) : {}) }]
  })
}
