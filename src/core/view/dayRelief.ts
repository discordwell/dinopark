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
  /** What is on its banks for one who walks there (R444): some of the night's own boulders, and grass where the night has thickets, each where the night has it. */
  readonly on: readonly { readonly kind: 'stone' | 'tuft'; readonly x: number; readonly y: number; readonly z: number; readonly r: number; readonly high: number; readonly yaw: number }[]
}
/** One of so many of the night's boulders, and of its thickets, stands there by day as well: by night they are a wood of cover, and by day a lawn. */
const ALSO = { stone: 7, tuft: 3 } as const
/** Not where the bank is lower than this, metres: at its foot a stone would lie in the walk. */
const UP_ON = 0.5

/** `level`: cells the heart's pieces stand on, and any other the day keeps level. */
export function reliefOf(land: LandLevel, park: Pick<FbPark, 'kind' | 'terrain' | 'decor'>, level: readonly number[] = []): Relief {
  const g = groundOf(land)
  const cols = (W * M) / STEP + 1, rows = (H * M) / STEP + 1
  // His own hedges and beds stand on level ground too: the whole square of them, and beside a walk or a lane, whose squares are level along their paving only, the spots themselves
  // and what a height reaches round them (D287: the bench far-8 set by a lane's end stood half in the bank).
  const spots = (park.decor ?? []).flatMap((p) => spotsOf(p) ?? []), whole = new Set(level), kept = new Set([...level, ...spots.map(cellOfSpot)])
  const set = new Map<number, (readonly [number, number, number, number])[]>()
  for (const s of spots) { const c = cellOfSpot(s), x = sxOf(s) * SPOT.metres, z = syOf(s) * SPOT.metres, r = SPOT.metres; set.set(c, [...(set.get(c) ?? []), [x - ROUND_SPOT, z - ROUND_SPOT, x + r + ROUND_SPOT, z + r + ROUND_SPOT]]) }
  const isWay = (c: number): boolean => park.kind[c] === KIND.path || park.kind[c] === KIND.lane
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
  const height = new Float32Array(cols * rows)
  for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
    const x = i * STEP, z = j * STEP
    const top = g.top[z * g.cols + x]!
    if (top <= LEAST) continue
    let near: number = EDGE.most
    const cx = Math.min(W - 1, Math.floor(x / M)), cy = Math.min(H - 1, Math.floor(z / M))
    for (let y = Math.max(0, cy - 1); y <= Math.min(H - 1, cy + 1); y++) for (let w = Math.max(0, cx - 1); w <= Math.min(W - 1, cx + 1); w++) {
      for (const [x0, z0, x1, z1] of flat[y * W + w]!) {
        const dx = Math.max(x0 - x, x - x1, 0), dz = Math.max(z0 - z, z - z1, 0)
        near = Math.min(near, Math.sqrt(dx * dx + dz * dz))
      }
    }
    height[j * cols + i] = Math.min(top, near * EDGE.slope)
  }
  const drops = land.haha.flatMap(({ pen, looks }) => {
    const pit = land.pits.find((p) => p.pen === pen)
    if (pit === undefined || pit.y >= 0) return []
    const { min: a, max: b } = pit.box
    const line = { north: [a.x, a.z, b.x, a.z], south: [a.x, b.z, b.x, b.z], west: [a.x, a.z, a.x, b.z], east: [b.x, a.z, b.x, b.z] } as const
    return looks.map((side) => { const [x0, z0, x1, z1] = line[side]; return { pen: pen as number, side, x0, z0, x1, z1, deep: -pit.y } })
  })
  const laid = { step: STEP, cols, rows, height, drops, on: [] }, count = { stone: 0, tuft: 0 }
  const on = land.stands.flatMap((s): Relief['on'] => {
    const kind = s.kind === 'rock' ? 'stone' : s.kind === 'thicket' ? 'tuft' : null
    if (!kind || count[kind]++ % ALSO[kind]) return []
    const y = reliefAt(laid, s.at.x, s.at.z)
    return y < UP_ON ? [] : [{ kind, x: s.at.x, y, z: s.at.z, r: s.radius, high: s.top, yaw: s.yaw }]
  })
  return { ...laid, on }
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

/** The day's scenery on it: what grows or stands on a bank at its height, and no fence where guests look in over a drop, but round the pens of `fenced`. */
export function onRelief(r: Relief, views: readonly EntityView[], fenced?: ReadonlySet<number>): readonly EntityView[] {
  const open = new Set(r.drops.flatMap((d) => (fenced?.has(d.pen) ? [] : [`pen:${d.pen}:fence:${d.side}`])))
  return views.flatMap((e) => {
    if (open.size > 0 && e.key.includes(':fence:') && open.has(e.key.replace(/(:[ab])?(:look\d+)?$/, ''))) return []
    // A wood's floor is a square of its own, 24 m across and flat: the bank goes over it. Lifted to the height of its middle it hung in the air (seen at eye height, 2026-12-27).
    if (e.asset === 'ground.forest') return [e]
    const up = e.length === null ? reliefAt(r, e.at.x, e.at.z) : 0
    return up < 0.05 ? [e] : [{ ...e, key: `${e.key}^${up.toFixed(1)}`, at: { ...e.at, y: e.at.y + up } }]
  })
}
