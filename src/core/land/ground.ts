/**
 * The land's ground (src/contract/land.ts) as grids: the top surface, the cut's floor and how far a point lies inside a cut.
 * One answer for the rules (where feet stand, what an edge stops, what hides what) and for the picture (the mesh is cut from
 * the same grids, src/game/scene/land.ts). Built once a LandLevel.
 */
import type { LandCrossing, LandLevel, LandPit, LandSide, LandWay } from '../../contract/land.ts'
import { LAND } from '../data/land.ts'
import { square } from '../geom/exactMath.ts'
import type { Collider } from '../geom/shapes.ts'
import type { Bounds, Vec2 } from '../geom/vec2.ts'

/** What a point's ground is, for the pace on it, the step's sound and the picture. */
export type LandSurface = keyof typeof LAND.pace | 'rock'

/** One metre or so of a cut's edge: from a to b, the floor on its left, the feet of the wall at `low` and its top at `high`. */
export interface LandEdge {
  readonly a: Vec2
  readonly b: Vec2
  readonly low: number
  readonly high: number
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
  const [i, j] = [whole(x), whole(z)]
  const [u, v] = [x - i, z - j]
  const [s, t] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)]
  const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * s
  const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * s
  return a + (b - a) * t
}

/** How far `x, z` lies from a way's middle line, and the way's height at the nearest point of it. */
export function alongWay(way: Pick<LandWay, 'at'>, x: number, z: number): { d: number; y: number } {
  let best = Infinity
  let y = way.at[0]![2]
  for (let k = 0; k + 1 < way.at.length; k++) {
    const [ax, az, ay] = way.at[k]!
    const [bx, bz, by] = way.at[k + 1]!
    const [ux, uz] = [bx - ax, bz - az]
    const l2 = ux * ux + uz * uz
    const t = l2 === 0 ? 0 : clamp(((x - ax) * ux + (z - az) * uz) / l2, 0, 1)
    const [ex, ez] = [x - ax - ux * t, z - az - uz * t]
    const d2 = ex * ex + ez * ez
    if (d2 < best) {
      best = d2
      y = ay + (by - ay) * t
    }
  }
  return { d: sqrt(best), y }
}

/** Metres outside a box with round corners (negative inside). */
function outOfBox(box: Bounds, round: number, x: number, z: number): number {
  const qx = max(box.min.x - x, x - box.max.x) + round
  const qz = max(box.min.z - z, z - box.max.z) + round
  const [ox, oz] = [max(qx, 0), max(qz, 0)]
  return sqrt(ox * ox + oz * oz) + min(max(qx, qz), 0) - round
}

/**
 * A line of points laid out for the grids' loops (a hundred lines asked at a hundred thousand nodes): four numbers a segment,
 * and the squared distance to the nearest with nothing made on the way.
 */
class Line {
  private readonly s: Float64Array
  /** The square of the last asked point's distance, the segment it is nearest and how far along it, 0 to 1. */
  d2 = 0
  segment = 0
  t = 0
  constructor(points: readonly { readonly x: number; readonly z: number }[], closed: boolean) {
    const n = closed ? points.length : points.length - 1
    this.s = new Float64Array(n * 4)
    for (let i = 0; i < n; i++) {
      const a = points[i]!
      const b = points[(i + 1) % points.length]!
      this.s.set([a.x, a.z, b.x - a.x, b.z - a.z], i * 4)
    }
  }
  ask(x: number, z: number): number {
    const { s } = this
    this.d2 = Infinity
    for (let i = 0; i < s.length; i += 4) {
      const px = x - s[i]!
      const pz = z - s[i + 1]!
      const ux = s[i + 2]!
      const uz = s[i + 3]!
      const l2 = ux * ux + uz * uz
      let t = l2 === 0 ? 0 : (px * ux + pz * uz) / l2
      t = t < 0 ? 0 : t > 1 ? 1 : t
      const ex = px - ux * t
      const ez = pz - uz * t
      const d2 = ex * ex + ez * ez
      if (d2 < this.d2) {
        this.d2 = d2
        this.segment = i / 4
        this.t = t
      }
    }
    return sqrt(this.d2)
  }
}

/** A way with its line, asked for its distance and its height there. */
interface Laid {
  readonly way: LandWay
  readonly line: Line
}
const lineOf = (way: LandWay): Laid => ({ way, line: new Line(way.at.map(([x, z]) => ({ x, z })), false) })
/** The way's height at the point of it the line was last asked for. */
const heightAt = ({ way, line }: Laid): number => {
  const a = way.at[line.segment]![2]
  return a + (way.at[line.segment + 1]![2] - a) * line.t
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

/** The ways cut down between walls. */
const walled = (w: LandWay): boolean => w.kind === 'road' || w.kind === 'steps'
/** A stream whose bed is in a sunk pen's floor (it runs lower than the cut), and not in the open. */
const inPit = (land: LandLevel, w: LandWay): boolean => w.kind === 'stream' && w.at.every(([x, z]) => land.pits.some((p) => outOfBox(p.box, p.round, x, z) < 1))

const memo = new WeakMap<LandLevel, Ground>()
/** What stands on the ground does not shape it, so lands that differ in that alone share their grids. */
const shaped = new WeakMap<LandLevel['ways'], Ground>()

export function groundOf(land: LandLevel): Ground {
  let g = memo.get(land)
  if (g === undefined) {
    const same = shaped.get(land.ways)
    g = same !== undefined && same.land.pits === land.pits && same.land.mounds === land.mounds ? { ...same, land } : build(land)
    shaped.set(land.ways, g)
    memo.set(land, g)
  }
  return g
}

/** Metres past the rim nothing of the ground is ever seen. */
const UNSEEN = 44

function build(land: LandLevel): Ground {
  const { bounds } = land
  const cols = Math.round((bounds.max.x - bounds.min.x) / LAND.step) + 1
  const rows = Math.round((bounds.max.z - bounds.min.z) / LAND.step) + 1
  const top = new Float32Array(cols * rows)
  const floor = new Float32Array(cols * rows)
  const out = new Float32Array(cols * rows)
  const cuts = land.ways.filter(walled).map(lineOf)
  const flat = land.ways.filter((w) => w.kind === 'walk' || w.kind === 'track').map(lineOf)
  const streams = land.ways.filter((w) => w.kind === 'stream')
  const open = streams.filter((w) => !inPit(land, w)).map(lineOf)
  const sunk = streams.filter((w) => inPit(land, w)).map(lineOf)
  const rimLine = new Line(land.rim, true)
  const swell = swells(land)
  const at = { x: 0, z: 0 }
  const B = LAND.bank
  const C = LAND.cliff
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i
      const x = bounds.min.x + i * LAND.step
      const z = bounds.min.z + j * LAND.step
      at.x = x
      at.z = z
      const inside = insideRim(land.rim, at)
      const past = inside ? 0 : rimLine.ask(x, z)
      if (past > UNSEEN) {
        out[k] = 99
        top[k] = C.high
        continue
      }

      // The cut: the nearest thing dug, how far out of it, and its floor there.
      let nearest = Infinity
      let bed = -LAND.cutMetres
      let pen = false
      for (const p of land.pits) {
        const d = outOfBox(p.box, p.round, x, z)
        if (d >= nearest) continue
        nearest = d
        bed = p.y
        pen = p.pen !== undefined && p.y < 0
      }
      const pitOnly = nearest
      for (const w of cuts) {
        const d = w.line.ask(x, z) - w.way.half
        // Inside a pit its floor holds; a road that runs into it only opens its wall.
        if (d < nearest) {
          nearest = d
          bed = heightAt(w)
        }
      }
      if (pitOnly < 0) for (const w of sunk) bed = min(bed, w.line.ask(x, z) * 0.35 + heightAt(w) - w.way.half * 0.35)
      if (pen && pitOnly < 0) bed += swell(x, z, pitOnly)
      out[k] = nearest
      floor[k] = bed + (nearest < 0 ? moundsAt(land, x, z, true) : 0)

      // The top: level at each way (at the way's own height), the spoil between them, the streams' beds, the rock past the rim.
      let toOpen = max(0, nearest)
      let weight = 0
      let level = 0
      if (nearest < 12) {
        const near = 0.35 + max(0, nearest)
        weight = 1 / (near * near * near)
        level = weight * max(0, bed)
      }
      for (const w of flat) {
        const d = max(0, w.line.ask(x, z) - w.way.half)
        if (d > 40) continue
        const near = 1 / ((0.35 + d) * (0.35 + d) * (0.35 + d))
        weight += near
        level += near * heightAt(w)
        toOpen = min(toOpen, d)
      }
      for (const c of land.clearings) toOpen = min(toOpen, max(0, sqrt(square(x - c.at.x) + square(z - c.at.z)) - c.radius))
      let valley = Infinity
      for (const w of open) {
        const d = w.line.ask(x, z) - w.way.half
        const y = heightAt(w)
        valley = min(valley, y + max(0, d) * LAND.streamSlope)
        toOpen = min(toOpen, max(0, d + y / LAND.streamSlope))
      }
      const base = weight === 0 ? 0 : level / weight
      const crest = B.crest + B.more * noise(x / B.every, z / B.every)
      // Rounded at its crest, so its top is walked over and not along a ridge line.
      const rise = (max(0, toOpen - B.shoulder) * B.slope) / crest
      let h = base + crest * (1 - 1 / (1 + rise + rise * rise * 1.4))
      h += moundsAt(land, x, z, false)
      if (!inside) h += min(C.high, min(past, max(0, toOpen)) * C.slope) * (0.75 + 0.25 * C.rough * noise(x / C.every, z / C.every + 31))
      top[k] = min(h, valley)
    }
  }
  const edges = edgesOf(bounds, cols, rows, top, floor, out)
  const walls: Collider[] = edges.map((e, k) => ({ id: `edge:${k}`, shape: { kind: 'wall', a: e.a, b: e.b, thickness: 0.2 }, blocksMove: true, blocksSight: false, band: { from: e.low, to: e.high } }))
  return { land, cols, rows, top, floor, out, edges, stops: [...walls, ...land.crossings.flatMap(sidesOf)] }
}

const inAPit = (land: LandLevel, p: Vec2): boolean => land.pits.some((q) => outOfBox(q.box, q.round, p.x, p.z) < 0)

/** The earth heaped here, on the floor of a cut or on the top. */
function moundsAt(land: LandLevel, x: number, z: number, cut: boolean): number {
  let h = 0
  for (const m of land.mounds) {
    const d2 = (square(x - m.at.x) + square(z - m.at.z)) / square(m.radius)
    if (d2 >= 1 || inAPit(land, m.at) !== cut) continue
    h = max(h, m.rise * square(1 - d2))
  }
  return h
}

/** The swell of a pen's floor, asked at a point `out` metres out of its wall (negative inside): none by the wall, on a round, at a place kept level, or in its stream's bed. */
function swells(land: LandLevel): (x: number, z: number, out: number) => number {
  const W = LAND.swell
  const ways = land.ways.filter((w) => w.kind === 'stream' || w.kind === 'road').map(lineOf)
  return (x, z, out) => {
    let clear = -out - 0.8
    for (const p of land.level) clear = min(clear, sqrt(square(x - p.x) + square(z - p.z)) - W.level)
    for (const w of ways) clear = min(clear, w.line.ask(x, z) - w.way.half - 0.8)
    if (clear <= 0) return 0
    const bump = max(0, noise(x / W.every + 40, z / W.every + 9) - 0.32) / 0.68
    return W.rise * bump * min(1, clear / 3.5)
  }
}

/** A crossing's two sides as walls a body cannot pass: a footbridge's rails (`deck:<id>:`), a culvert's walls (`pipe:<id>:`). */
function sidesOf(c: LandCrossing): Collider[] {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const l = sqrt(ux * ux + uz * uz)
  const n = { x: (-uz / l) * c.half, z: (ux / l) * c.half }
  return [-1, 1].map((s) => ({
    id: `${c.kind}:${c.id}:${s < 0 ? 'l' : 'r'}`,
    shape: { kind: 'wall', a: { x: c.a.x + s * n.x, z: c.a.z + s * n.z }, b: { x: c.b.x + s * n.x, z: c.b.z + s * n.z }, thickness: 0.1 },
    blocksMove: true,
    blocksSight: false,
    band: c.kind === 'deck' ? { from: c.upper, to: c.upper + LAND.railHigh } : { from: c.lower, to: c.lower + LAND.pipeHigh },
  }))
}

/** The line where `out` is 0, cell by cell, with the ground's height on each side of it; only where the wall is more than a step. */
function edgesOf(bounds: Bounds, cols: number, rows: number, top: Float32Array, floor: Float32Array, out: Float32Array): LandEdge[] {
  const edges: LandEdge[] = []
  const s = LAND.step
  for (let j = 0; j + 1 < rows; j++) {
    for (let i = 0; i + 1 < cols; i++) {
      const nodes = [j * cols + i, j * cols + i + 1, (j + 1) * cols + i + 1, (j + 1) * cols + i]
      const d = nodes.map((k) => out[k]!)
      if (d.every((v) => v < 0) || d.every((v) => v >= 0)) continue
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
        edges.push({ a: from.p, b: to.p, low, high })
      }
    }
  }
  return edges
}

// ---------------------------------------------------------------- reading it

/** The grids at a point: the top, the floor and how far out of a cut. Off the land: level ground. */
export function sampleAt(g: Ground, x: number, z: number): { top: number; floor: number; out: number } {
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

/** The height of the ground seen from above: the cut's floor in a cut, else the top. A culvert's roof counts, a footbridge does not. */
export function surfaceAt(g: Ground, x: number, z: number): number {
  const s = sampleAt(g, x, z)
  return s.out < 0 ? s.floor : s.top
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

/** Which way of a crossing feet at height `y` are on: over it, under it, or (null) no crossing here that has them. */
export function crossingAt(g: Ground, p: Vec2, y: number): { readonly over: boolean; readonly crossing: LandCrossing } | null {
  for (const c of g.land.crossings) {
    if (onCrossing(c, p.x, p.z) === null) continue
    const over = y > (c.upper + c.lower) / 2
    // Over a culvert is the path itself, and under a footbridge the ground itself.
    if (over === (c.kind === 'deck')) return { over, crossing: c }
  }
  return null
}

/** Where feet at `p` stand, for one whose feet were at height `y` a step ago. */
export function footingAt(g: Ground, p: Vec2, y: number): number {
  const on = crossingAt(g, p, y)
  if (on !== null) return on.over ? on.crossing.upper : on.crossing.lower
  return surfaceAt(g, p.x, p.z)
}

/** The feet of something put down at `p` with nothing known of where it came from. */
export const placedAt = (g: Ground, p: Vec2): number => surfaceAt(g, p.x, p.z)

/** What the ground is under feet at `p`, height `y`. */
export function surfaceKind(g: Ground, p: Vec2, y: number): LandSurface {
  const on = crossingAt(g, p, y)
  if (on !== null) return on.over ? 'planks' : 'mud'
  const { land } = g
  const thick = land.stands.some((s) => s.kind === 'thicket' && square(s.at.x - p.x) + square(s.at.z - p.z) < square(s.radius))
  if (thick) return 'thicket'
  const cut = sampleAt(g, p.x, p.z).out < 0
  let best: { gap: number; kind: LandSurface } | null = null
  for (const w of land.ways) {
    const { d, y: at } = alongWay(w, p.x, p.z)
    const gap = d - w.half
    if (w.kind === 'stream' ? gap > 0.6 : gap > 0) continue
    if (w.kind === 'stream' && Math.abs(at - y) < 1) return 'water'
    if (cut !== walled(w) && w.kind !== 'track') continue
    const kind: LandSurface = w.kind === 'walk' ? 'paving' : w.kind === 'track' ? 'earth' : 'gravel'
    if (best === null || gap < best.gap) best = { gap, kind }
  }
  if (best !== null) return best.kind
  if (!cut) return 'grass'
  const pit = land.pits.find((q) => outOfBox(q.box, q.round, p.x, p.z) < 0)
  return pit === undefined || pit.pen === undefined ? 'gravel' : 'mud'
}

/** The side of a pit an edge or a fence at `p` stands on. */
export function sideOf(pit: Pick<LandPit, 'box'>, p: Vec2): LandSide {
  const { min: lo, max: hi } = pit.box
  const gaps: [LandSide, number][] = [['north', Math.abs(p.z - lo.z)], ['south', Math.abs(p.z - hi.z)], ['west', Math.abs(p.x - lo.x)], ['east', Math.abs(p.x - hi.x)]]
  return gaps.reduce((best, g) => (g[1] < best[1] ? g : best))[0]
}
