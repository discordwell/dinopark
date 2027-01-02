/**
 * The land's ground (src/contract/land.ts) as grids: the top surface, the cut's floor and how far a point lies inside a cut.
 * One answer for the rules (where feet stand, what an edge stops, what hides what) and for the picture (the mesh is cut from
 * the same grids, src/game/scene/land.ts). Built once a LandLevel.
 */
import { boxOfPiece, coverOver, floorOfPiece, tunnelAt } from './place/below.ts'
import type { PenId } from '../../contract/ids.ts'
import type { LandCrossing, LandLevel, LandPit, LandPoint, LandSide, LandStand, LandWay } from '../../contract/land.ts'
import { HEIGHTS } from '../data/ground.ts'
import { LAND, LAND_CHARACTERS } from '../data/land.ts'
import { atan2, square } from '../geom/exactMath.ts'
import { FOOTPRINTS } from '../data/footprints.ts'
import { onRectangle } from './bodies.ts'
import type { Collider } from '../geom/shapes.ts'
import type { Bounds, Spot, Vec2 } from '../geom/vec2.ts'

/** What a point's ground is, for the pace on it, the step's sound and the picture. */
export type LandSurface = keyof typeof LAND.pace | 'rock'

/** One metre or so of a cut's edge: from a to b, the floor on its left, the feet of the wall at `low` and its top at `high`. */
export interface LandEdge {
  readonly a: Vec2
  readonly b: Vec2
  readonly low: number
  readonly high: number
  /** Where a passage goes under it: how low it stands all the same to who comes up to it over that (`low` is then the passage's ceiling, as low as it is drawn). */
  readonly foot?: number
  /** It stands over a passage or an arch, and is drawn no lower than it is. */
  readonly over?: true
  /** A pen's wall: which pen's. */
  readonly pen?: PenId
}

export interface Ground {
  readonly land: LandLevel
  readonly cols: number
  readonly rows: number
  /** At node (i, j): the top's height, the cut's floor, and the metres out of the nearest cut (negative inside). */
  readonly top: Float32Array
  readonly floor: Float32Array
  readonly out: Float32Array
  readonly edges: readonly LandEdge[]
  /** The edges as walls that stop a foot (`edge:<index>`), the footbridges' rails and the culverts' sides (`<kind>:<id>:`), for the player's walk alone. */
  readonly stops: readonly Collider[]
}

const { sqrt, min, max, floor: whole } = Math
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v)

/** A number in [0, 1), any as likely as another, that a pair of whole numbers always gives. */
export function hash(i: number, j: number): number {
  let h = Math.imul(i ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(j + 0x165667b1, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Smooth noise in [0, 1), a bump every metre of its argument. */
export function noise(x: number, z: number): number {
  const i = whole(x), j = whole(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v)
  const p = hash(i, j), q = hash(i, j + 1)
  const a = p + (hash(i + 1, j) - p) * s
  const b = q + (hash(i + 1, j + 1) - q) * s
  return a + (b - a) * t
}

/** How far `x, z` lies from a way's middle line, and the way's height at the nearest point of it. */
export function alongWay(way: Pick<LandWay, 'at'>, x: number, z: number): { d: number; y: number } {
  let best = Infinity
  const { at } = way
  let y = at[0]![2]
  for (let k = 0; k + 1 < at.length; k++) {
    const a = at[k]!, b = at[k + 1]!, ax = a[0], az = a[1], ux = b[0] - ax, uz = b[1] - az, l2 = ux * ux + uz * uz
    const t = l2 === 0 ? 0 : clamp(((x - ax) * ux + (z - az) * uz) / l2, 0, 1)
    const ex = x - ax - ux * t, ez = z - az - uz * t, d2 = ex * ex + ez * ez
    if (d2 < best) {
      best = d2
      y = a[2] + (b[2] - a[2]) * t
    }
  }
  return { d: sqrt(best), y }
}

/** Whether a way of that kind, or a bridge, goes by the middle of a square: what is his by day lies there by night. `id`: only one whose name begins so. */
export const liesBy = ({ ways, crossings }: Pick<LandLevel, 'ways' | 'crossings'>, kind: LandWay['kind'], at: Vec2, id = ''): boolean =>
  ways.some((w) => w.kind === kind && w.id.startsWith(id) && alongWay(w, at.x, at.z).d < LAND.bends) || crossings.some(({ a, b }) => alongWay({ at: [[a.x, a.z, 0], [b.x, b.z, 0]] }, at.x, at.z).d < LAND.bends)

/** The boxes round some lines, four numbers each, for who asks which of them come near a place: most are out of the question by their box. Kept by the list, which does not change. */
const boxed = new WeakMap<readonly unknown[], Float64Array>()
export function boxesOf(lines: readonly Pick<LandWay, 'at'>[]): Float64Array {
  let b = boxed.get(lines)
  if (b === undefined || b.length !== lines.length * 4) {
    b = new Float64Array(lines.length * 4)
    for (let i = 0; i < lines.length; i++) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
      for (const q of lines[i]!.at) { x0 = min(x0, q[0]); z0 = min(z0, q[1]); x1 = max(x1, q[0]); z1 = max(z1, q[1]) }
      b.set([x0, z0, x1, z1], i * 4)
    }
    boxed.set(lines, b)
  }
  return b
}
/** Whether a place is more than `by` metres off the i-th of those boxes, and so of the line in it; false says nothing. */
export const offBox = (boxes: Float64Array, i: number, x: number, z: number, by: number): boolean => {
  const far = by + 1e-6
  return x < boxes[i * 4]! - far || z < boxes[i * 4 + 1]! - far || x > boxes[i * 4 + 2]! + far || z > boxes[i * 4 + 3]! + far
}

/** Metres outside a box with round corners (negative inside). */
export function outOfBox(box: Bounds, round: number, x: number, z: number): number {
  const qx = max(box.min.x - x, x - box.max.x) + round
  const qz = max(box.min.z - z, z - box.max.z) + round
  const ox = max(qx, 0), oz = max(qz, 0)
  return sqrt(ox * ox + oz * oz) + min(max(qx, qz), 0) - round
}

/** Whether a point is inside a closed line of points. */
export function insideRim(rim: readonly Vec2[], p: { readonly x: number; readonly z: number }): boolean {
  let inside = false
  for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) {
    const a = rim[i]!
    const b = rim[j]!
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside
  }
  return inside
}

/** Metres from anything level at which the spoil has reached its crest, and the ground looks no farther for a way. */
const REACH = 26
/** Farther out of a cut than this, how far no longer matters. */
const FAR = 99

/** The ways up out of the cuts: their steps, and a yard's ramp. */
export const goesUp = (w: Pick<LandWay, 'kind' | 'id'>): boolean => w.kind === 'steps' || w.id.startsWith('ramp:')
/** The lamp at the mouth of a way up (LAND.up): its post on the guests' ground, and its glass on an arm out over the cut. */
export function upLampOf(w: Pick<LandWay, 'at' | 'half'>): { readonly post: Vec2; readonly glass: Vec2 } {
  const [foot, head] = [w.at[1]!, w.at[2]!]
  const [dx, dz] = [head[0] - foot[0], head[1] - foot[1]]
  const l = sqrt(dx * dx + dz * dz)
  const { off, over } = LAND.up.lamp
  const at = (along: number, side: number): Vec2 => ({ x: foot[0] + (dx * along - dz * side) / l, z: foot[1] + (dz * along + dx * side) / l })
  // The wall's line lies just before the foot.
  return { post: at(0.3, w.half + off), glass: at(-0.2 - over, w.half * 0.6) }
}

/** The ways cut down between walls. */
export const walled = (w: Pick<LandWay, 'kind'>): boolean => w.kind === 'road' || w.kind === 'steps'
/** A stream whose bed is in a sunk pen's floor (it runs lower than the cut), and not in the open. */
const inPit = (land: LandLevel, w: LandWay): boolean => w.kind === 'stream' && w.at.every(([x, z]) => land.pits.some((p) => outOfBox(p.box, p.round, x, z) < 1))

const memo = new WeakMap<LandLevel, Ground>()
/** What stands on the ground does not shape it, so lands that differ in that alone share their grids. */
const shaped = new WeakMap<LandLevel['ways'], Ground>()

export function groundOf(land: LandLevel): Ground {
  let g = memo.get(land)
  if (g === undefined) {
    const same = shaped.get(land.ways)
    g = same !== undefined && same.land.pits === land.pits && same.land.mounds === land.mounds && same.land.ramps === land.ramps && same.land.clearings === land.clearings && same.land.below === land.below && same.land.crossings === land.crossings ? { ...same, land } : build(land)
    shaped.set(land.ways, g)
    memo.set(land, g)
  }
  return g
}

/** The ground as it goes from the worker that made it to the page (src/core/ground/made.ts). */
export type GroundPart = Omit<Ground, 'land'>
export function groundPart(land: LandLevel): GroundPart {
  const { land: _land, ...part } = groundOf(land)
  return part
}
export function groundMade(land: LandLevel, part: GroundPart): void {
  const g: Ground = { ...part, land }
  shaped.set(land.ways, g)
  memo.set(land, g)
}

/** A stretch of a line laid out for the grids' loops: where it starts, where it goes, how high it is at both ends. */
interface Stretch {
  readonly ax: number
  readonly az: number
  readonly ux: number
  readonly uz: number
  readonly l2: number
  readonly ay: number
  readonly by: number
}
const stretchesOf = (at: readonly LandPoint[]): Stretch[] => at.slice(1).map((b, i) => {
  const a = at[i]!
  const [ux, uz] = [b[0] - a[0], b[1] - a[1]]
  return { ax: a[0], az: a[1], ux, uz, l2: ux * ux + uz * uz, ay: a[2], by: b[2] }
})

/** Every node within `by` metres of a box, once each. */
function nodesNear(bounds: Bounds, cols: number, rows: number, x0: number, z0: number, x1: number, z1: number, by: number, visit: (k: number, x: number, z: number) => void): void {
  const i0 = max(0, Math.ceil(x0 - by - bounds.min.x))
  const i1 = min(cols - 1, whole(x1 + by - bounds.min.x))
  const j0 = max(0, Math.ceil(z0 - by - bounds.min.z))
  const j1 = min(rows - 1, whole(z1 + by - bounds.min.z))
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * cols + i, bounds.min.x + i, bounds.min.z + j)
}

/** How a zone's banks are made, mixed over the ground between zones. */
interface Banks {
  readonly slope: number
  readonly crest: number
  readonly more: number
  readonly every: number
  /** The share of the bank cut in steps, and of it gathered in round heaps. */
  readonly steps: number
  readonly heaps: number
}

/** The banks' make at every node, from the zones it is near: worked out every 8 metres and read between. */
function banksOver(land: LandLevel, cols: number, rows: number): (k: number, x: number, z: number) => Banks {
  const E = 8
  const { min: lo } = land.bounds
  const w = Math.ceil((cols - 1) / E) + 2
  const h = Math.ceil((rows - 1) / E) + 2
  const table = new Float64Array(w * h * KEYS.length)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x, z] = [lo.x + i * E, lo.z + j * E]
      let sum = 0
      const of = { slope: 0, crest: 0, more: 0, every: 0, steps: 0, heaps: 0 }
      const add = (b: Banks, weight: number): void => {
        sum += weight
        for (const key of KEYS) of[key] += b[key] * weight
      }
      for (const zone of land.zones) {
        const d = max(0, outOfBox(zone.box, 0, x, z))
        add(LAND_CHARACTERS[zone.character].bank, 1 / square(8 + d))
      }
      if (sum === 0) add(LAND_CHARACTERS.heaps.bank, 1)
      KEYS.forEach((key, n) => { table[(j * w + i) * KEYS.length + n] = of[key] / sum })
    }
  const read = { slope: 0, crest: 0, more: 0, every: 0, steps: 0, heaps: 0 }
  return (_, x, z) => {
    const u = (x - lo.x) / E
    const v = (z - lo.z) / E
    const i = whole(u), j = whole(v), s = u - i, t = v - j, a = (j * w + i) * 6, b = a + 6, c = a + w * 6, d = c + 6
    const mixed = (n: number): number => (table[a + n]! * (1 - s) + table[b + n]! * s) * (1 - t) + (table[c + n]! * (1 - s) + table[d + n]! * s) * t
    read.slope = mixed(0)
    read.crest = mixed(1)
    read.more = mixed(2)
    read.every = mixed(3)
    read.steps = mixed(4)
    read.heaps = mixed(5)
    return read
  }
}
const KEYS = ['slope', 'crest', 'more', 'every', 'steps', 'heaps'] as const

/** The spoil's height `out` metres from anything level, before it is shaped by `x, z`. */
function bankAt(b: Banks, out: number, x: number, z: number): number {
  const B = LAND.bank
  // On its shoulder nothing has risen yet, whatever its make.
  if (out <= B.shoulder) return 0
  const lump = noise(x / b.every, z / b.every)
  // Heaps stand apart: high where they are tipped, low between.
  const heap = b.heaps * (square(noise(x / 13 + 7, z / 13 + 3)) * 2.6 - 0.75)
  const crest = max(1.2, b.crest + b.more * lump + heap * b.crest * 0.5)
  const rise = (max(0, out - B.shoulder) * b.slope) / crest
  // Rounded at its crest, so its top is walked over and not along a ridge line.
  let h = crest * (1 - 1 / (1 + rise + rise * rise * 1.4))
  if (b.steps > 0.02) {
    // Cut in steps: a tread most of the way, then a riser a person climbs.
    const S = B.step
    const at = h / S
    const n = whole(at)
    const f = at - n
    const stepped = (n + (f < 0.55 ? f * 0.16 : 0.088 + ((f - 0.55) / 0.45) * 0.912)) * S
    h += (stepped - h) * b.steps
  }
  return h
}

function build(land: LandLevel): Ground {
  const B = LAND.bank
  const { bounds } = land
  const cols = Math.round((bounds.max.x - bounds.min.x) / LAND.step) + 1
  const rows = Math.round((bounds.max.z - bounds.min.z) / LAND.step) + 1
  const n = cols * rows
  const top = new Float32Array(n)
  const floor = new Float32Array(n)
  /** Metres out of the nearest cut, which pit it is (-1 a road's), and that cut's bed. */
  const out = new Float32Array(n).fill(FAR)
  const pit = new Int16Array(n).fill(-1)
  const deep = new Float32Array(n).fill(FAR)
  /** Metres to anything level, and the height of what is level near by. */
  const open = new Float32Array(n).fill(REACH)
  const weight = new Float32Array(n)
  const level = new Float32Array(n)
  const valley = new Float32Array(n).fill(FAR)
  const over = (box: Bounds, by: number, visit: (k: number, x: number, z: number) => void): void => nodesNear(bounds, cols, rows, box.min.x, box.min.z, box.max.x, box.max.z, by, visit)
  /** Every node within `by` of a stretch, into `near`: which, its distance to it and the stretch's height at its nearest point. How many there are. */
  const near = { k: new Int32Array(4096), d: new Float64Array(4096), y: new Float64Array(4096) }
  const along = ({ ax, az, ux, uz, l2, ay, by: end }: Stretch, by: number): number => {
    const x0 = bounds.min.x, z0 = bounds.min.z, far = by * by * (1 + 1e-9)
    const i0 = max(0, Math.ceil(min(ax, ax + ux) - by - x0)), i1 = min(cols - 1, whole(max(ax, ax + ux) + by - x0))
    const j0 = max(0, Math.ceil(min(az, az + uz) - by - z0)), j1 = min(rows - 1, whole(max(az, az + uz) + by - z0))
    const most = max(0, i1 - i0 + 1) * max(0, j1 - j0 + 1)
    if (near.k.length < most) Object.assign(near, { k: new Int32Array(most * 2), d: new Float64Array(most * 2), y: new Float64Array(most * 2) })
    const { k: ks, d: ds, y: ys } = near
    let count = 0
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = x0 + i - ax, pz = z0 + j - az
      let t = l2 === 0 ? 0 : (px * ux + pz * uz) / l2
      t = t < 0 ? 0 : t > 1 ? 1 : t
      const ex = px - ux * t, ez = pz - uz * t, d2 = ex * ex + ez * ez
      if (d2 > far) continue
      const d = sqrt(d2)
      if (d > by) continue
      ks[count] = j * cols + i
      ds[count] = d
      ys[count++] = ay + (end - ay) * t
    }
    return count
  }
  /** What is level draws the ground round it to its own height, the nearer the harder. */
  const draws = (k: number, d: number, y: number): void => {
    const by = 1 / ((0.35 + d) * (0.35 + d) * (0.35 + d))
    weight[k] = weight[k]! + by
    level[k] = level[k]! + by * y
    if (d < open[k]!) open[k] = d
  }

  // ---- the cuts: the nearest thing dug, how far out of it, and its bed there
  land.pits.forEach((p, i) => over(p.box, REACH, (k, x, z) => {
    let d = outOfBox(p.box, p.round, x, z)
    // A yard that lies against a pen: the line they share is floor, with the pen's fence on it, and no wall between them.
    if (d >= 0 && d < 0.01 && out[k]! < 0.01) d = -0.5
    if (d < out[k]!) {
      out[k] = d
      floor[k] = p.y
      pit[k] = i
    }
    if (d < 0) deep[k] = min(deep[k]!, d)
  }))
  for (const w of land.ways) if (walled(w)) for (const s of stretchesOf(w.at)) for (let q = 0, end = along(s, w.half + REACH); q < end; q++) {
    // Inside a pit its floor holds; a road that runs into it only opens its wall.
    const k = near.k[q]!, d = near.d[q]! - w.half
    if (d >= out[k]!) continue
    out[k] = d
    floor[k] = near.y[q]!
    pit[k] = -1
  }
  // A pen that is not sunk lies as high as the land round it. Often one way alone is in reach of its fence, whose height the ground had to the last metre of that reach and none beyond: a metre's step before a keepers' gate,
  // from a track 26 m off (sprawling with its gates by day, 2026-12-28). By such a pen, and in it, the height of what is far off dies away.
  const dies = 8 / (REACH * REACH * REACH)
  for (let k = 0; k < n; k++) if (out[k]! < REACH) { if (land.pits[pit[k]!]?.y === 0) weight[k] = weight[k]! + dies; else draws(k, max(0, out[k]!), max(0, floor[k]!)) }
  // A pen that stands level is level ground: guests look over its fence.
  land.pits.forEach((p) => { if (p.y === 0) over(p.box, 0, (k) => { out[k] = FAR; floor[k] = 0; pit[k] = -1; open[k] = 0 }) })

  // A ramp up to a guests' bridge lies as it is laid, whatever goes by or across it on the level: a riders' trail had one down at the average of the two, and nobody got on to its planks (2027-01-02).
  const ramp = new Uint8Array(n)
  for (const w of land.ways) if (w.id.startsWith('walk:over:')) for (const s of stretchesOf(w.at)) if (s.ay > 0 || s.by > 0) for (let q = 0, end = along(s, w.half + 0.5); q < end; q++) ramp[near.k[q]!] = 1

  // ---- the top: level at each way, the spoil between them, the streams' beds
  for (const w of land.ways) {
    if (walled(w)) continue
    if (w.kind === 'stream') {
      if (inPit(land, w)) continue
      for (const s of stretchesOf(w.at)) for (let q = 0, end = along(s, w.half + REACH); q < end; q++) {
        const k = near.k[q]!, y = near.y[q]!, o = max(0, near.d[q]! - w.half)
        valley[k] = min(valley[k]!, y + (w.deep === undefined ? o : max(-w.deep / LAND.streamSlope, near.d[q]! - w.half)) * LAND.streamSlope)
        open[k] = min(open[k]!, max(0, o + y / LAND.streamSlope))
      }
      continue
    }
    const half = w.half + (w.verge ?? 0), its = w.id.startsWith('walk:over:')
    for (const s of stretchesOf(w.at)) for (let q = 0, end = along(s, half + REACH); q < end; q++) if (its || ramp[near.k[q]!] === 0) draws(near.k[q]!, max(0, near.d[q]! - half), near.y[q]!)
  }
  for (const p of land.pads) over(p.box, REACH, (k, x, z) => draws(k, max(0, outOfBox(p.box, p.round, x, z)), 0))
  for (const c of land.clearings) over({ min: c.at, max: c.at }, c.radius + REACH, (k, x, z) => {
    const d = max(0, sqrt(square(x - c.at.x) + square(z - c.at.z)) - c.radius)
    if (d < open[k]!) open[k] = d
  })
  const banks = banksOver(land, cols, rows)
  /** The steepest each node may be under its neighbours: what a person walks up, a little more at the risers of a bank cut in steps. */
  const steepest = new Float32Array(n)
  for (let j = 0, k = 0; j < rows; j++)
    for (let i = 0; i < cols; i++, k++) {
      const x = bounds.min.x + i, z = bounds.min.z + j
      const base = weight[k] === 0 ? 0 : level[k]! / weight[k]!
      const b = banks(k, x, z)
      top[k] = min(base + bankAt(b, open[k]!, x, z), valley[k]!)
      steepest[k] = B.steepest + b.steps * 0.1
    }
  for (const m of land.mounds) if (!inAPit(land, m.at)) heap(m, false)
  const { SQRT2 } = Math
  const under = (k: number, o: number, far: number): void => {
    const most = top[o]! + steepest[k]! * far
    if (top[k]! > most && ramp[k] === 0) top[k] = most
  }
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) {
    if (i > 0) under(k, k - 1, 1)
    if (j > 0) under(k, k - cols, 1)
    if (i > 0 && j > 0) under(k, k - cols - 1, SQRT2)
    if (i + 1 < cols && j > 0) under(k, k - cols + 1, SQRT2)
  }
  for (let j = rows - 1, k = n - 1; j >= 0; j--) for (let i = cols - 1; i >= 0; i--, k--) {
    if (i + 1 < cols) under(k, k + 1, 1)
    if (j + 1 < rows) under(k, k + cols, 1)
    if (i + 1 < cols && j + 1 < rows) under(k, k + cols + 1, SQRT2)
    if (i > 0 && j + 1 < rows) under(k, k + cols - 1, SQRT2)
  }

  // ---- the cuts' floors: a pen's ground swells, a stream runs in it, earth is heaped in it, a ramp goes up out of it
  const swell = swells(land)
  for (let k = 0; k < n; k++) {
    if (deep[k]! >= 0 || pit[k]! < 0) continue
    const p = land.pits[pit[k]!]!
    if (p.pen === undefined || p.y === 0) continue
    floor[k] = floor[k]! + swell(bounds.min.x + (k % cols), bounds.min.z + whole(k / cols), out[k]!)
  }
  for (const w of land.ways) if (inPit(land, w)) for (const s of stretchesOf(w.at)) for (let q = 0, end = along(s, w.half + 10); q < end; q++) {
    const k = near.k[q]!
    if (out[k]! < 0) floor[k] = min(floor[k]!, near.d[q]! * 0.35 + near.y[q]! - w.half * 0.35)
  }
  for (const m of land.mounds) if (inAPit(land, m.at)) heap(m, true)
  for (const p of land.level) if (p.y !== undefined) over({ min: p, max: p }, 9, (k, x, z) => {
    if (out[k]! >= 0) return
    const t = clamp((sqrt(square(x - p.x) + square(z - p.z)) - 2.5) / 6.5, 0, 1)
    floor[k] = p.y! + (floor[k]! - p.y!) * t
  })
  for (const r of land.ramps) for (const s of stretchesOf([r.head, r.foot])) for (let q = 0, end = along(s, r.half + 5); q < end; q++) {
    const k = near.k[q]!
    if (out[k]! < 1.5) floor[k] = max(floor[k]!, near.y[q]! - max(0, near.d[q]! - r.half) * 0.75)
  }

  /** Earth heaped here, on the floor of a cut or on the top. */
  function heap(m: LandLevel['mounds'][number], cut: boolean): void {
    over({ min: m.at, max: m.at }, m.radius, (k, x, z) => {
      const d2 = (square(x - m.at.x) + square(z - m.at.z)) / square(m.radius)
      if (d2 >= 1 || out[k]! < 0 !== cut) return
      const h = m.rise * square(1 - d2)
      if (cut) floor[k] = floor[k]! + h
      else top[k] = min(valley[k]!, top[k]! + h * min(1, open[k]! / 3))
    })
  }

  // Over a tunnel that lies wholly under it the ground is never lower than its cover, whatever dips there: a stream's bank, the ground of a pen. Where one comes up, to a door or by a yard's ramp, it is left as it is.
  for (const t of land.below?.tunnels ?? []) over(boxOfPiece(t), 1, (k, x, z) => {
    const cut = out[k]! < 0, its = cut ? land.pits[pit[k]!] : undefined, level = !cut ? 0 : its?.pen === undefined ? -Infinity : its.y, least = floorOfPiece(t, x, z) + LAND.tunnel.high + coverOver(t.over), at = cut ? floor : top
    if (least <= level + 0.01 && at[k]! < least) at[k] = least
  })

  const passages = (land.below?.tunnels ?? []).filter((t) => !t.id.endsWith(':arch')).map((t) => ({ t, box: boxOfPiece(t) }))
  const edges = edgesOf(land, cols, rows, top, floor, out).map((e) => {
    // Where a yard's ramp goes on in its tunnel the end of the cut stands over the arch alone.
    const mouth = land.below?.mouths.find((m) => { const mid = { x: (e.a.x + e.b.x) / 2 - m.at.x, z: (e.a.z + e.b.z) / 2 - m.at.z }; return Math.abs(mid.x * m.out.x + mid.z * m.out.z) < 0.8 && Math.abs(mid.x * m.out.z) + Math.abs(mid.z * m.out.x) < m.half - 0.2 })
    return mouth === undefined ? e : { ...e, low: max(e.low, mouth.y + LAND.tunnel.high), over: true as const }
  }).flatMap((e) => {
    // And where a passage goes out under a pen's wall to its round door, the wall stands over its ceiling: its stones were drawn across it, and he walked through them (2027-01-01).
    const x = (e.a.x + e.b.x) / 2, z = (e.a.z + e.b.z) / 2, its = passages.find(({ box }) => x > box.min.x - 0.05 && x < box.max.x + 0.05 && z > box.min.z - 0.05 && z < box.max.z + 0.05)
    if (its === undefined) return [e]
    const floor = floorOfPiece(its.t, x, z), roof = floor + LAND.tunnel.high
    return e.low >= roof || e.high <= floor ? [e] : e.high - roof < 0.05 ? [] : [{ ...e, low: roof, foot: e.low, over: true as const }]
  })
  const shape = { land, cols, rows, top, floor, out }
  // What is no higher than your waist is drawn as a wall and got up on (HEIGHTS.clamber).
  const walls = edges.flatMap((e, k): Collider[] => e.high - (e.foot ?? e.low) <= HEIGHTS.clamber.metres ? [] : [{ id: `edge:${k}`, shape: { kind: 'wall', a: e.a, b: e.b, thickness: 0.2 }, blocksMove: true, blocksSight: false, band: { from: e.foot ?? e.low, to: e.high } }])
  const posts = edges.flatMap((e, k): Collider[] => {
    const at = bollardOn(land, e, () => intoTheCut(shape, e))
    return at === null ? [] : [{ id: `bollard:${k}`, shape: { kind: 'circle', center: at, radius: 0.1 }, blocksMove: true, blocksSight: false, lets: 'animal', band: { from: e.high - 0.3, to: e.high + LAND.brink.kerb + LAND.brink.high } }]
  })
  // Along a passage that climbs its wall is as high as its ceiling there: as high all along as at its upper end, it stood up out of the pen's floor beside the hump, and nothing of it was drawn (2027-01-01).
  const below = (land.below?.walls ?? []).flatMap((w, k): Collider[] => {
    const mid = { x: (w.a.x + w.b.x) / 2, z: (w.a.z + w.b.z) / 2 }, t = w.to - w.from - LAND.tunnel.high < 0.01 ? undefined : passages.find(({ box: b }) => mid.x > b.min.x - 0.02 && mid.x < b.max.x + 0.02 && mid.z > b.min.z - 0.02 && mid.z < b.max.z + 0.02)?.t
    const n = t === undefined ? 1 : max(1, Math.ceil((w.to - w.from - LAND.tunnel.high) / WALL_STEP)), on = (s: number): Vec2 => ({ x: w.a.x + (w.b.x - w.a.x) * s, z: w.a.z + (w.b.z - w.a.z) * s })
    return Array.from({ length: n }, (_, i): Collider => {
      const [a, b] = [on(i / n), on((i + 1) / n)], ys = t === undefined ? null : [floorOfPiece(t, a.x, a.z), floorOfPiece(t, b.x, b.z)]
      return { id: `below:${k}${i === 0 ? '' : `.${i}`}`, shape: { kind: 'wall', a, b, thickness: 0.1 }, blocksMove: true, blocksSight: true, band: ys === null ? { from: w.from - 0.5, to: w.to } : { from: min(...ys) - 0.5, to: max(...ys) + LAND.tunnel.high } }
    })
  })
  // A round door's leaf, and the bars the alarm let down in an arch: one goes through either by the hand's own move (breach/rooms.ts).
  const shutAt = (id: string, at: Vec2, out: Vec2, half: number, y: number, sight: boolean): Collider => ({ id, shape: { kind: 'wall', a: { x: at.x - out.z * half, z: at.z + out.x * half }, b: { x: at.x + out.z * half, z: at.z - out.x * half }, thickness: 0.12 }, blocksMove: true, blocksSight: sight, band: { from: y - 0.5, to: y + LAND.tunnel.high } })
  below.push(...(land.below?.doors ?? []).flatMap((d) => (d.open === true ? [] : [shutAt(`below:door:${d.pen}`, d.at, d.out, d.half, d.y, true)])), ...(land.below?.mouths ?? []).map((m) => shutAt(`below:bars:${m.cell}`, m.at, m.out, m.half, m.y, false)), ...(land.below?.halls ?? []).map((h, i) => shutAt(`below:hall:${i}`, h.at, h.out, h.half, h.y, true)))
  // The ring a round door shuts in, to each side of it, as far out as it is drawn (game/scene/below.ts `ring`).
  below.push(...(land.below?.doors ?? []).flatMap((d) => [-1, 1].map((s): Collider => {
    const on = (v: number): Vec2 => ({ x: d.at.x - d.out.z * v * s - d.out.x * 0.04, z: d.at.z + d.out.x * v * s - d.out.z * 0.04 })
    return { id: `below:ring:${d.pen}:${s < 0 ? 'a' : 'b'}`, shape: { kind: 'wall', a: on(d.half + 0.22), b: on(LAND.tunnel.high / 2 + LAND.tunnel.ring - 0.24), thickness: 0.4 }, blocksMove: true, blocksSight: true, band: { from: d.y, to: d.y + LAND.tunnel.high - 0.2 } }
  })))
  // Its leaf where that stands open, swung out: gone once he has shut it (breach/tide.ts goneNow). Neither goes into the ground: his tunnel runs on under them.
  below.push(...(land.below?.doors ?? []).filter((d) => d.open === true).flatMap((d) => (FOOTPRINTS['gate.round:bent'] ?? []).flatMap(([x0, x1, z0, z1], i) => onRectangle([x0, x1, z0, z1], d.at, atan2(-d.out.x, -d.out.z), 1).map((shape, k): Collider => ({ id: `below:leaf:${d.pen}:${i}.${k}`, shape, blocksMove: true, blocksSight: true, band: { from: d.y, to: d.y + LAND.tunnel.high } })))))
  return { ...shape, edges, stops: [...walls, ...posts, ...below, ...land.crossings.flatMap((c) => [...sideWalls(shape, c), ...underDeck(shape, c)]), ...land.ways.flatMap((w) => (goesUp(w) ? railsUp(shape, w) : []))] }
}

/** How much higher one length of a climbing passage's wall is than the one before, metres. */
const WALL_STEP = 0.2
const inAPit = (land: LandLevel, p: Vec2): boolean => land.pits.some((q) => q.y !== 0 && outOfBox(q.box, q.round, p.x, p.z) < 0)

/** The swell of a pen's floor, asked at a point `out` metres out of its wall (negative inside): none by the wall, at a place kept level, or in its stream's bed. */
function swells(land: LandLevel): (x: number, z: number, out: number) => number {
  const W = LAND.swell
  const inside = land.ways.filter((w) => inPit(land, w))
  return (x, z, out) => {
    let clear = -out - 0.8
    if (clear <= 0) return 0
    for (const p of land.level) {
      const dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz
      if (d2 < 150) clear = min(clear, sqrt(d2) - W.level)
    }
    for (const w of inside) clear = min(clear, alongWay(w, x, z).d - w.half - 0.8)
    if (clear <= 0) return 0
    const bump = max(0, noise(x / W.every + 40, z / W.every + 9) - 0.32) / 0.68
    return W.rise * bump * min(1, clear / 3.5)
  }
}

/** One stretch of a crossing's side: from the share `from` to the share `to` along it, on its left (-1) or its right (1); `boarded`, closed with planks to its rail, so it hides who crouches behind it. */
export interface Side {
  readonly s: -1 | 1
  readonly from: number
  readonly to: number
  readonly boarded: boolean
}

/** The sides of a footbridge as they stand: open on the banks and where another meets it, and on a long one boarded a stretch on one hand and then on the other. */
export function sidesOf(g: Shape, c: LandCrossing): readonly Side[] {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const l = sqrt(ux * ux + uz * uz)
  // Well on the other, by its sides; and of the guests' bridges, which meet square at a corner, not at its very end: the outer side of the one runs along that, and stood open over the drop (2027-01-02).
  const meets = g.land.crossings.flatMap((o) => (o === c ? [] : [less(o, 0.1, c.id.startsWith('walk:over:') ? 0.1 : 0)]))
  const B = LAND.boards
  const n = max(1, Math.round(l / 0.4))
  const out: Side[] = []
  for (const s of [-1, 1] as const) {
    const at = (t: number): { x: number; z: number } => ({ x: c.a.x + ux * t + (-uz / l) * c.half * s, z: c.a.z + uz * t + (ux / l) * c.half * s })
    let from = -1
    const kind = (i: number): 0 | 1 | 2 => {
      const p = at((i + 0.5) / n)
      if (meets.some((o) => onCrossing(o, p.x, p.z) !== null)) return 0
      const along = ((i + 0.5) / n) * l
      // Its ends lie on the banks, and are stepped on and off from any side; not where the bank has gone from beside them (two-2, 1329: off the rail's end into the lane).
      const beside = { x: p.x + (-uz / l) * 0.45 * s, z: p.z + (ux / l) * 0.45 * s }
      if ((along < B.open || along > l - B.open) && c.upper - surfaceAt(g, beside.x, beside.z) < LAND.brink.from) return 0
      return l > B.from && (along + (s > 0 ? B.every / 2 : 0)) % B.every < B.long ? 2 : 1
    }
    for (let i = 0; i < n; i++) {
      const k = kind(i)
      if (from === -1) from = i
      if (i + 1 < n && kind(i + 1) === k) continue
      if (k !== 0) out.push({ s, from: from / n, to: (i + 1) / n, boarded: k === 2 })
      from = -1
    }
  }
  return out
}

/** Those sides as walls a body cannot pass: its rails (`deck:<id>:`). */
function sideWalls(g: Shape, c: LandCrossing): Collider[] {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const l = sqrt(ux * ux + uz * uz)
  const n = { x: (-uz / l) * c.half, z: (ux / l) * c.half }
  const on = (t: number, s: number): Vec2 => ({ x: c.a.x + ux * t + s * n.x, z: c.a.z + uz * t + s * n.z })
  return sidesOf(g, c).map(({ s, from, to, boarded }, i) => ({
    id: `deck:${c.id}:${i}`,
    shape: { kind: 'wall', a: on(from, s), b: on(to, s), thickness: 0.1 },
    blocksMove: true,
    blocksSight: boarded,
    band: { from: c.upper, to: c.upper + LAND.railHigh },
  }))
}

/**
 * The trestles a long footbridge stands on, each a share of its length. None has a leg before the mouth of a way up: 415 (playtest far-9, stuck there three times with two of them coming, and bitten: "I saw the stairs and could
 * not step on them"), a leg stood a metre before the lowest step and half a metre off the wall, and whoever came along that wall ran in between. It stands a little farther along then, and where there is no room for it, not at all.
 */
export function trestlesOf(c: Pick<LandCrossing, 'a' | 'b' | 'half'>, ways: readonly LandWay[]): readonly number[] {
  const [dx, dz] = [c.b.x - c.a.x, c.b.z - c.a.z], l = sqrt(square(dx) + square(dz))
  const n = l < 11 ? 0 : whole(l / 7), M = LAND.up.mouth, ups = ways.filter(goesUp)
  const free = (t: number): boolean => [-1, 1].every((s) => ups.every((w) => {
    const p = { x: c.a.x + dx * t - (dz / l) * s * (c.half + 0.18), z: c.a.z + dz * t + (dx / l) * s * (c.half + 0.18) }, [foot, head] = [w.at[1]!, w.at[2]!], long = sqrt(square(head[0] - foot[0]) + square(head[1] - foot[1]))
    const [ux, uz] = [(head[0] - foot[0]) / long, (head[1] - foot[1]) / long], along = (p.x - foot[0]) * ux + (p.z - foot[1]) * uz, off = Math.abs((p.z - foot[1]) * ux - (p.x - foot[0]) * uz)
    return along < -M.before || along > M.in || off > w.half + M.beside
  }))
  return Array.from({ length: n }, (_, i) => (i + 1) / (n + 1)).flatMap((t) => {
    for (let k = 0; k <= 20; k++) for (const s of k === 0 ? [0] : [1, -1]) { const at = t + (s * k * 0.3) / l; if (at > 0.12 && at < 0.88 && free(at)) return [at] }
    return []
  })
}

type Shape = Pick<Ground, 'land' | 'cols' | 'rows' | 'top' | 'floor' | 'out'>

/** Under a footbridge: its trestles' legs, and its ends where the ground comes up under the planks and leaves no room to creep (`under:<id>:`). */
function underDeck(g: Shape, c: LandCrossing): Collider[] {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const l = sqrt(ux * ux + uz * uz)
  const on = (t: number, s: number): Vec2 => ({ x: c.a.x + ux * t - (uz / l) * s, z: c.a.z + uz * t + (ux / l) * s })
  const under = c.upper - LAND.deckThick
  const wall = (id: string, a: Vec2, b: Vec2): Collider => ({ id: `under:${c.id}:${id}`, shape: { kind: 'wall', a, b, thickness: 0.1 }, blocksMove: true, blocksSight: false, lets: 'animal', band: { from: c.lower - 1, to: c.upper } })
  const legs = trestlesOf(c, g.land.ways).flatMap((t, i) => [-1, 1].map((s): Collider => ({ id: `under:${c.id}:leg:${i}${s < 0 ? 'a' : 'b'}`, shape: { kind: 'circle', center: on(t, s * (c.half + 0.18)), radius: 0.16 }, blocksMove: true, blocksSight: false, band: { from: c.lower - 1, to: under } })))
  // By squares of its floor below: a wall between one that leaves room and one beside it, on ground that goes on into it, that leaves none (where a cut's edge stands, it stops you).
  const [n, m] = [max(1, Math.ceil(l / 0.4)), max(2, Math.ceil((2 * c.half) / 0.5))]
  const [dt, ds] = [1 / n, (2 * c.half) / m]
  const ground = (i: number, k: number): number => { const p = on((i + 0.5) * dt, -c.half + (k + 0.5) * ds); return surfaceAt(g, p.x, p.z) }
  const roomy = (y: number): boolean => under - y >= HEIGHTS.you.crouch
  const shut = (a: number, b: number): boolean => roomy(a) !== roomy(b) && Math.abs(a - b) < LAND.stepUp
  const out = [...legs]
  /** Each unbroken run of squares that wants a wall, `from` the first to before `to`. */
  const runs = (count: number, wants: (i: number) => boolean, lay: (from: number, to: number) => void): void => {
    for (let i = 0, from = -1; i <= count; i++) {
      const wanted = i < count && wants(i)
      if (wanted && from === -1) from = i
      if (wanted || from === -1) continue
      lay(from, i)
      from = -1
    }
  }
  for (let k = 0; k <= m; k++) runs(n, (i) => {
    // Beside it, from the bank: what is too low to creep into is met at its planks' edge, but by one high enough to step on.
    const [a, b] = [ground(i, k - 1), ground(i, k)]
    return k === 0 || k === m ? !roomy(k === 0 ? b : a) && Math.abs(a - b) < LAND.stepUp : shut(a, b)
  }, (from, to) => out.push(wall(`s${k}:${from}`, on(from * dt, -c.half + k * ds), on(to * dt, -c.half + k * ds))))
  for (let i = 1; i < n; i++) runs(m, (k) => shut(ground(i - 1, k), ground(i, k)), (from, to) => out.push(wall(`t${i}:${from}`, on(i * dt, -c.half + from * ds), on(i * dt, -c.half + to * ds))))
  // And at either end, where the bank falls aslant under it: too low to creep in, and soon too far down to step up on the planks. Met before that, by whoever is so far down that he would slip in beneath them a pace on. (Until
  // 2026-12-28 nothing stood there: he walked in under a road's bridge till his head was in the wood, and three scripted players stood there for the rest of their nights.)
  const slips = LAND.stepUp / 2
  for (const [i, t] of [[0, 0], [n - 1, 1]] as const) runs(m, (k) => !roomy(ground(i, k)) && c.upper - ground(i, k) > slips, (from, to) => {
    const e = wall(`e${t}:${from}`, on(t, -c.half + from * ds), on(t, -c.half + to * ds))
    out.push({ ...e, band: { ...e.band!, to: c.upper + LAND.stepUp - slips } })
  })
  return out
}

/** A length of rail round a way up, from one post to the next, each with the ground it stands on. */
export interface RailLength { readonly a: Spot; readonly b: Spot }

/**
 * The rails round a way up on the guests' ground (LAND.up): where one would step off that ground into its cut, or off its side. Where the two lie level (a court's steps
 * by a stream's bank) one goes on to it from beside, and no rail stands.
 */
export function railsOf(g: Shape, w: Pick<LandWay, 'at' | 'half'>): readonly RailLength[] {
  const [foot, head] = [w.at[1]!, w.at[2]!]
  const long = sqrt(square(head[0] - foot[0]) + square(head[1] - foot[1]))
  const [ux, uz] = [(head[0] - foot[0]) / long, (head[1] - foot[1]) / long]
  const n = max(2, Math.round(long / 1.9))
  return [-1, 1].flatMap((s) => {
    /** A post `k` along, and how far the ground it stands on is off the way beside it. */
    const post = (k: number): Spot & { readonly off: number } => {
      const t = 0.15 + (k * (long - 0.15)) / n
      const at = (o: number): Vec2 => ({ x: foot[0] + ux * t - uz * o, z: foot[1] + uz * t + ux * o })
      const [p, q] = [at(s * (w.half + 0.16)), at(s * (w.half + 0.56))]
      const y = surfaceAt(g, q.x, q.z)
      return { ...p, y, off: y - (foot[2] + ((head[2] - foot[2]) * t) / long) }
    }
    return Array.from({ length: n }, (_, k) => k).filter((k) => {
      const offs = [0, 0.25, 0.5, 0.75, 1].map((f) => post(k + f).off)
      return max(...offs.map(Math.abs)) > LAND.stepUp && (offs.every((o) => o > 0) || offs.every((o) => o < 0) || k === n - 1)
    }).map((k) => ({ a: post(k), b: post(k + 1) }))
  })
}

/**
 * Those rails as walls, and the ones down its two sides, which stand at the face of its own walls: where the wall is low he crept with his eyes through the rail (new-2, 2026-12-23). Out at its
 * foot they have no body: their ends made corners with the wall that held who came along it (new-1).
 */
function railsUp(g: Shape, w: LandWay): Collider[] {
  const [foot, head] = [w.at[1]!, w.at[2]!]
  const long = sqrt(square(head[0] - foot[0]) + square(head[1] - foot[1]))
  const [ux, uz] = [(head[0] - foot[0]) / long, (head[1] - foot[1]) / long]
  const rail = (id: string, a: Vec2, b: Vec2, low: number, high: number): Collider => ({ id: `rails:${w.id}:${id}`, shape: { kind: 'wall', a, b, thickness: 0.08 }, blocksMove: true, blocksSight: false, lets: 'animal', band: { from: low, to: high + LAND.up.rail } })
  // Down its sides only where the wall beside is so low that nothing else keeps him off it; and not down a court's own narrow steps, which they would shut.
  const n = Math.ceil(long / 0.8)
  const on = (m: number, o: number): Vec2 => ({ x: foot[0] + ux * m - uz * o, z: foot[1] + uz * m + ux * o })
  const y = (m: number): number => foot[2] + ((head[2] - foot[2]) * m) / long
  const inner = w.half <= 0.9 ? [] : [-1, 1].flatMap((s) => Array.from({ length: n }, (_, k) => k).flatMap((k): Collider[] => {
    const [t, u] = [(k * long) / n, ((k + 1) * long) / n], beside = on((t + u) / 2, s * (w.half + 0.56))
    if (surfaceAt(g, beside.x, beside.z) - y((t + u) / 2) > HEIGHTS.clamber.metres + 0.3) return []
    return [rail(`${s < 0 ? 'left' : 'right'}:${k}`, on(t, s * (w.half - LAND.up.inner)), on(u, s * (w.half - LAND.up.inner)), min(y(t), y(u)) - 0.2, max(y(t), y(u)))]
  }))
  return [...railsOf(g, w).map(({ a, b }, i) => rail(String(i), a, b, min(a.y, b.y) + 0.1, max(a.y, b.y))), ...inner]
}

/** The line where `out` is 0, cell by cell, with the ground's height on each side of it; only where the wall is more than a step. */
function edgesOf(land: LandLevel, cols: number, rows: number, top: Float32Array, floor: Float32Array, out: Float32Array): LandEdge[] {
  const edges: LandEdge[] = []
  const s = LAND.step
  const { bounds } = land
  const pens = land.pits.filter((p) => p.pen !== undefined && p.y < 0)
  for (let j = 0; j + 1 < rows; j++) {
    for (let i = 0; i + 1 < cols; i++) {
      const k = j * cols + i, low = out[k]! < 0
      if (out[k + 1]! < 0 === low && out[k + cols]! < 0 === low && out[k + cols + 1]! < 0 === low) continue
      const nodes = [k, k + 1, k + cols + 1, k + cols]
      const d = nodes.map((n) => out[n]!)
      const corners: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [1, 1], [0, 1]]
      // Round the cell: where a side goes from floor to top, and where from top to floor.
      const crossings: { p: Vec2; up: boolean; low: number; high: number }[] = []
      for (let e = 0; e < 4; e++) {
        const f = (e + 1) % 4
        if (d[e]! < 0 === d[f]! < 0) continue
        const t = d[e]! / (d[e]! - d[f]!)
        const mix = (g: Float32Array): number => g[nodes[e]!]! + (g[nodes[f]!]! - g[nodes[e]!]!) * t
        const [px, pz] = [corners[e]![0] + (corners[f]![0] - corners[e]![0]) * t, corners[e]![1] + (corners[f]![1] - corners[e]![1]) * t]
        crossings.push({ p: { x: bounds.min.x + (i + px) * s, z: bounds.min.z + (j + pz) * s }, up: d[e]! < 0, low: mix(floor), high: mix(top) })
      }
      // Each line runs from where the floor ends to where it begins again.
      for (let q = 0; q < crossings.length; q++) {
        const from = crossings[q]!
        if (!from.up) continue
        const to = crossings[(q + 1) % crossings.length]!
        const [low, high] = [(from.low + to.low) / 2, (from.high + to.high) / 2]
        if (high - low < LAND.stepUp) continue
        const pen = pens.find((p) => Math.abs(outOfBox(p.box, p.round, from.p.x, from.p.z)) < 0.8)?.pen
        edges.push({ a: from.p, b: to.p, low, high, ...(pen === undefined ? {} : { pen }) })
      }
    }
  }
  return edges
}

// ---------------------------------------------------------------- reading it

/** The grids at a point: the top, the floor and how far out of a cut. Off the land: level ground. */
export function sampleAt(g: Pick<Ground, 'land' | 'cols' | 'rows' | 'top' | 'floor' | 'out'>, x: number, z: number): { top: number; floor: number; out: number } {
  const { min: lo } = g.land.bounds
  const u = (x - lo.x) / LAND.step
  const v = (z - lo.z) / LAND.step
  if (!(u >= 0 && v >= 0 && u <= g.cols - 1 && v <= g.rows - 1)) return { top: 0, floor: 0, out: 99 }
  const i = min(whole(u), g.cols - 2)
  const j = min(whole(v), g.rows - 2)
  const [s, t] = [u - i, v - j]
  const k = j * g.cols + i
  const read = (a: Float32Array): number => {
    const p = a[k]! + (a[k + 1]! - a[k]!) * s
    const q = a[k + g.cols]! + (a[k + g.cols + 1]! - a[k + g.cols]!) * s
    return p + (q - p) * t
  }
  return { top: read(g.top), floor: read(g.floor), out: read(g.out) }
}

/** `sampleAt` over a net of squares `by` metres wide, asked at the middle of each: how high the ground is seen from above (`surfaceAt`), and 1 where that is the floor of a cut. */
export function surfaceOver(g: Pick<Ground, 'land' | 'cols' | 'rows' | 'top' | 'floor' | 'out'>, from: Vec2, cols: number, rows: number, by: number): { readonly height: Float32Array; readonly cut: Uint8Array } {
  const { min: lo } = g.land.bounds, height = new Float32Array(cols * rows), cut = new Uint8Array(cols * rows)
  const read = (a: Float32Array, k: number, s: number, t: number): number => {
    const p = a[k]! + (a[k + 1]! - a[k]!) * s
    const q = a[k + g.cols]! + (a[k + g.cols + 1]! - a[k + g.cols]!) * s
    return p + (q - p) * t
  }
  for (let j = 0; j < rows; j++) {
    const v = (from.z + (j + 0.5) * by - lo.z) / LAND.step
    if (!(v >= 0 && v <= g.rows - 1)) continue
    const gj = min(whole(v), g.rows - 2)
    for (let i = 0; i < cols; i++) {
      const u = (from.x + (i + 0.5) * by - lo.x) / LAND.step
      if (!(u >= 0 && u <= g.cols - 1)) continue
      const gi = min(whole(u), g.cols - 2), k = gj * g.cols + gi, low = read(g.out, k, u - gi, v - gj) < 0
      height[j * cols + i] = read(low ? g.floor : g.top, k, u - gi, v - gj)
      if (low) cut[j * cols + i] = 1
    }
  }
  return { height, cut }
}

/** The height of the ground seen from above: the cut's floor in a cut, else the top. A culvert's roof counts, a footbridge does not. */
export function surfaceAt(g: Pick<Ground, 'land' | 'cols' | 'rows' | 'top' | 'floor' | 'out'>, x: number, z: number): number {
  const s = sampleAt(g, x, z)
  return s.out < 0 ? s.floor : s.top
}

/** A crossing without so much of it to either side, and so much at either end. */
function less(c: LandCrossing, sides: number, ends: number): LandCrossing {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z], share = ends / sqrt(ux * ux + uz * uz)
  return { ...c, a: { x: c.a.x + ux * share, z: c.a.z + uz * share }, b: { x: c.b.x - ux * share, z: c.b.z - uz * share }, half: c.half - sides }
}
/** Where a point lies on a crossing: its place along it (0 to 1) and across, or null off it. */
export function onCrossing(c: LandCrossing, x: number, z: number): number | null {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const l2 = ux * ux + uz * uz
  const t = ((x - c.a.x) * ux + (z - c.a.z) * uz) / l2
  if (t < 0 || t > 1) return null
  const [ex, ez] = [x - c.a.x - ux * t, z - c.a.z - uz * t]
  return ex * ex + ez * ez <= c.half * c.half ? t : null
}

/** Whether nothing stands on a cut's edge at `p` between a foot and the drop (`pen`: whose wall it is): no fence, no bridge's end, no way up with rails of its own. */
export function openBrink(land: LandLevel, p: Vec2, pen: PenId | undefined): boolean {
  if (land.crossings.some((c) => onCrossing({ ...c, half: c.half + 0.4 }, p.x, p.z) !== null)) return false
  const boxes = boxesOf(land.ways)
  if (land.ways.some((w, i) => !offBox(boxes, i, p.x, p.z, w.half + 0.5) && goesUp(w) && alongWay(w, p.x, p.z).d < w.half + 0.5)) return false
  if (pen === undefined) return true
  const pit = land.pits.find((q) => q.pen === pen)!
  return land.haha.some((h) => h.pen === pen && h.sides.includes(sideOf(pit, p)))
}

/** The step from an edge of a cut toward its floor, a unit long. */
export function intoTheCut(g: Pick<Ground, 'land' | 'cols' | 'rows' | 'top' | 'floor' | 'out'>, e: Pick<LandEdge, 'a' | 'b'>): Vec2 {
  const [ux, uz] = [e.b.x - e.a.x, e.b.z - e.a.z]
  const l = max(1e-6, sqrt(ux * ux + uz * uz))
  const n = { x: -uz / l, z: ux / l }
  const mid = { x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 }
  return sampleAt(g, mid.x + n.x * 0.3, mid.z + n.z * 0.3).out > sampleAt(g, mid.x - n.x * 0.3, mid.z - n.z * 0.3).out ? { x: -n.x, z: -n.z } : n
}

/** Where the bollard on a length of an open drop's edge stands (LAND.brink), `toward` gives the step into the cut; null for most of them. */
export function bollardOn(land: LandLevel, e: LandEdge, toward: () => Vec2): Vec2 | null {
  const mid = { x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 }
  const run = Math.abs(e.b.x - e.a.x) > Math.abs(e.b.z - e.a.z) ? mid.x : mid.z
  if (whole(run) % LAND.brink.every !== 0 || e.high - e.low <= LAND.brink.from || !openBrink(land, mid, e.pen)) return null
  const into = toward()
  return { x: mid.x - into.x * 0.27, z: mid.z - into.z * 0.27 }
}

/** For feet at height `y` over `p` within `loose` metres of a drop (LAND.brink) that nothing stands before: the foot of its wall there. Null: none. */
export function brinkBy(g: Ground, p: Vec2, y: number): Spot | null {
  const { from, loose } = LAND.brink
  const s = sampleAt(g, p.x, p.z)
  if (s.out < 0 || s.out > loose || Math.abs(s.top - y) > 0.4 || s.top - s.floor < from) return null
  const [dx, dz] = [sampleAt(g, p.x - 0.5, p.z).out - sampleAt(g, p.x + 0.5, p.z).out, sampleAt(g, p.x, p.z - 0.5).out - sampleAt(g, p.x, p.z + 0.5).out]
  const l = sqrt(dx * dx + dz * dz)
  if (l < 1e-3) return null
  const edge = { x: p.x + (dx / l) * s.out, z: p.z + (dz / l) * s.out }
  const pen = g.land.pits.find((q) => q.pen !== undefined && q.y < 0 && Math.abs(outOfBox(q.box, q.round, edge.x, edge.z)) < 0.8)?.pen
  return openBrink(g.land, edge, pen) ? { x: edge.x + (dx / l) * 0.5, z: edge.z + (dz / l) * 0.5, y: s.floor } : null
}

/** The footbridge feet at height `y` are on; under one is the ground itself (null). */
export function crossingAt(g: Ground, p: Vec2, y: number): LandCrossing | null {
  for (const c of g.land.crossings) {
    if (onCrossing(c, p.x, p.z) === null) continue
    // On a footbridge are feet no more than a step under its planks; between them and its middle one stood under its end, where its bank rises to it, and
    // was put up through the planks (two-2, 1479).
    if (y > c.upper - LAND.stepUp) return c
  }
  return null
}

/** Where feet at `p` stand, for one whose feet were at height `y` a step ago. */
export function footingAt(g: Ground, p: Vec2, y: number): number {
  return crossingAt(g, p, y)?.upper ?? tunnelAt(g.land.below, p.x, p.z, y)?.floor ?? surfaceAt(g, p.x, p.z)
}

/** The feet of something put down at `p` with nothing known of where it came from. */
export const placedAt = (g: Ground, p: Vec2): number => surfaceAt(g, p.x, p.z)

/** What of a land is near a place: found by squares of 12 metres, so a question asked every tick does not go through the whole park. */
interface Near {
  readonly ways: readonly LandWay[]
  readonly thick: readonly LandStand[]
}
const nearMemo = new WeakMap<LandLevel, Map<number, { ways: LandWay[]; thick: LandStand[] }>>()
const NONE: Near = { ways: [], thick: [] }
const BLOCK = 12
export const isThick = (s: Pick<LandStand, 'kind'>): boolean => s.kind === 'thicket' || s.kind === 'reeds'

export function nearOf(land: LandLevel, x: number, z: number): Near {
  let blocks = nearMemo.get(land)
  const key = (i: number, j: number): number => j * 4096 + i
  if (blocks === undefined) {
    blocks = new Map()
    const at = (i: number, j: number): { ways: LandWay[]; thick: LandStand[] } => {
      let b = blocks!.get(key(i, j))
      if (b === undefined) blocks!.set(key(i, j), (b = { ways: [], thick: [] }))
      return b
    }
    const over = (x0: number, z0: number, x1: number, z1: number, visit: (b: { ways: LandWay[]; thick: LandStand[] }) => void): void => {
      for (let j = whole(z0 / BLOCK); j <= whole(z1 / BLOCK); j++) for (let i = whole(x0 / BLOCK); i <= whole(x1 / BLOCK); i++) visit(at(i, j))
    }
    for (const w of land.ways) for (let k = 0; k + 1 < w.at.length; k++) {
      const [a, b] = [w.at[k]!, w.at[k + 1]!]
      const by = w.half + 1.5
      over(min(a[0], b[0]) - by, min(a[1], b[1]) - by, max(a[0], b[0]) + by, max(a[1], b[1]) + by, (q) => { if (q.ways[q.ways.length - 1] !== w) q.ways.push(w) })
    }
    for (const s of land.stands) if (isThick(s)) over(s.at.x - s.radius, s.at.z - s.radius, s.at.x + s.radius, s.at.z + s.radius, (q) => q.thick.push(s))
    nearMemo.set(land, blocks)
  }
  return blocks.get(key(whole(x / BLOCK), whole(z / BLOCK))) ?? NONE
}

/** What the ground is under feet at `p`, height `y`. */
export function surfaceKind(g: Ground, p: Vec2, y: number): LandSurface {
  const on = crossingAt(g, p, y)
  if (on !== null) return 'planks'
  const { land } = g
  const near = nearOf(land, p.x, p.z)
  if (near.thick.some((s) => square(s.at.x - p.x) + square(s.at.z - p.z) < square(s.radius))) return 'thicket'
  const cut = sampleAt(g, p.x, p.z).out < 0
  let best: { gap: number; kind: LandSurface } | null = null
  for (const w of near.ways) {
    const { d, y: at } = alongWay(w, p.x, p.z)
    const gap = d - w.half
    if (w.kind === 'stream' ? gap > 0.6 : gap > 0) continue
    if (w.kind === 'stream' && (Math.abs(at - y) < 1 || (w.deep !== undefined && y < at))) return 'water'
    if (cut !== walled(w) || w.bare === true) continue
    const kind: LandSurface = w.kind === 'walk' ? 'paving' : w.kind === 'track' ? 'earth' : 'gravel'
    if (best === null || gap < best.gap) best = { gap, kind }
  }
  if (best !== null) return best.kind
  if (!cut) return 'grass'
  const pit = land.pits.find((q) => q.y !== 0 && outOfBox(q.box, q.round, p.x, p.z) < 0)
  return pit === undefined || pit.pen === undefined ? 'gravel' : 'mud'
}

/** Whether the guests' paving, or a crossing's planks and brick, lie at (x, z), or within `by` metres of it: nothing grows there. */
export const pavedAt = (g: Ground, x: number, z: number, by = 0): boolean =>
  nearOf(g.land, x, z).ways.some((w) => w.kind === 'walk' && alongWay(w, x, z).d < w.half + by) || g.land.crossings.some((c) => onCrossing({ ...c, half: c.half + by }, x, z) !== null)

/** The side of a pit an edge or a fence at `p` stands on. */
export function sideOf(pit: Pick<LandPit, 'box'>, p: Vec2): LandSide {
  const { min: lo, max: hi } = pit.box
  const gaps: [LandSide, number][] = [['north', Math.abs(p.z - lo.z)], ['south', Math.abs(p.z - hi.z)], ['west', Math.abs(p.x - lo.x)], ['east', Math.abs(p.x - hi.x)]]
  return gaps.reduce((best, g) => (g[1] < best[1] ? g : best))[0]
}
