/**
 * Finding a line over the park for something the land lays (a walk, a track, a keepers' road, a stream): the shortest way
 * over a grid of two metres where every square has a price, wandering a little where nothing presses, then smoothed.
 */
import type { LandPoint, LandWay } from '../../../contract/land.ts'
import { boxesOf, noise, offBox } from '../ground.ts'
import type { Bounds, Vec2 } from '../../geom/vec2.ts'

export const TILE = 2
const { sqrt, min, max, floor } = Math

/** The park in squares of TILE metres: how far each is from the nearest thing that stops a walk, and what else lies on it. */
export class Tiles {
  readonly cols: number
  readonly rows: number
  readonly origin: Vec2
  /** Metres to the nearest solid thing or pen, up to 12; 0 inside one. */
  readonly clear: Float32Array
  /** What the land has laid here already: a multiple of the price to cross it (1: nothing). */
  readonly laid: Float32Array
  constructor(bounds: Bounds) {
    this.origin = bounds.min
    this.cols = Math.ceil((bounds.max.x - bounds.min.x) / TILE)
    this.rows = Math.ceil((bounds.max.z - bounds.min.z) / TILE)
    this.clear = new Float32Array(this.cols * this.rows).fill(12)
    this.laid = new Float32Array(this.cols * this.rows).fill(1)
  }
  copy(): Tiles {
    const c = new Tiles({ min: this.origin, max: { x: this.origin.x + this.cols * TILE, z: this.origin.z + this.rows * TILE } })
    c.clear.set(this.clear)
    c.laid.set(this.laid)
    return c
  }
  at(p: Vec2): number {
    const i = min(this.cols - 1, max(0, floor((p.x - this.origin.x) / TILE)))
    const j = min(this.rows - 1, max(0, floor((p.z - this.origin.z) / TILE)))
    return j * this.cols + i
  }
  middle(k: number): Vec2 {
    return { x: this.origin.x + ((k % this.cols) + 0.5) * TILE, z: this.origin.z + (floor(k / this.cols) + 0.5) * TILE }
  }
  /** Every square whose middle is within `by` metres of a box. */
  over(b: Bounds, by: number, visit: (k: number, p: Vec2) => void): void {
    const i0 = max(0, floor((b.min.x - by - this.origin.x) / TILE))
    const i1 = min(this.cols - 1, floor((b.max.x + by - this.origin.x) / TILE))
    const j0 = max(0, floor((b.min.z - by - this.origin.z) / TILE))
    const j1 = min(this.rows - 1, floor((b.max.z + by - this.origin.z) / TILE))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * this.cols + i, { x: this.origin.x + (i + 0.5) * TILE, z: this.origin.z + (j + 0.5) * TILE })
  }
  /** Marks a thing that stops a walk: `gap` gives a point's metres from it. */
  solid(b: Bounds, gap: (p: Vec2) => number): void {
    this.over(b, 12, (k, p) => { this.clear[k] = min(this.clear[k]!, max(0, gap(p))) })
  }
  /** Metres each square's middle is out of the nearest of some ways (negative on one), up to `by`. */
  gapTo(ways: readonly { readonly at: readonly LandPoint[]; readonly half: number }[], by: number): Float32Array {
    const out = new Float32Array(this.cols * this.rows).fill(by)
    for (const w of ways) for (let i = 0; i + 1 < w.at.length; i++) {
      const [a, b] = [w.at[i]!, w.at[i + 1]!]
      const box = { min: { x: min(a[0], b[0]), z: min(a[1], b[1]) }, max: { x: max(a[0], b[0]), z: max(a[1], b[1]) } }
      this.over(box, w.half + by, (k, p) => { out[k] = min(out[k]!, fromSegment(a, b, p) - w.half) })
    }
    return out
  }
  /** Marks what a line of the land covers, `half` to each side: crossing it costs `price` times as much. */
  line(at: readonly LandPoint[], half: number, price: number): void {
    for (let i = 0; i + 1 < at.length; i++) {
      const [a, b] = [at[i]!, at[i + 1]!]
      const box = { min: { x: min(a[0], b[0]), z: min(a[1], b[1]) }, max: { x: max(a[0], b[0]), z: max(a[1], b[1]) } }
      this.over(box, half, (k, p) => { if (fromSegment(a, b, p) <= half) this.laid[k] = max(this.laid[k]!, price) })
    }
  }
}

export function fromSegment(a: LandPoint | readonly [number, number], b: LandPoint | readonly [number, number], p: Vec2): number {
  const ax = a[0], az = a[1], ux = b[0] - ax, uz = b[1] - az, l2 = ux * ux + uz * uz
  const t = l2 === 0 ? 0 : max(0, min(1, ((p.x - ax) * ux + (p.z - az) * uz) / l2))
  const dx = p.x - ax - ux * t, dz = p.z - az - uz * t
  return sqrt(dx * dx + dz * dz)
}

/**
 * The stretches of some ways laid out flat, for what asks how far it is from the nearest of them over and over: `fromSegment` of each, less half its width, to the last bit. Kept by the
 * list, which only ever grows while a land is dug.
 */
interface Flat { ways: number; stretches: number; of: Float64Array; readonly each: { readonly from: number; readonly to: number; readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly half: number }[] }
const FLAT = 5
const flats = new WeakMap<readonly unknown[], Flat>()
type Laid = Pick<LandWay, 'kind' | 'at' | 'half'>
function flatOf(ways: readonly Laid[]): Flat {
  let f = flats.get(ways)
  if (f === undefined) flats.set(ways, (f = { ways: 0, stretches: 0, of: new Float64Array(64 * FLAT), each: [] }))
  for (; f.ways < ways.length; f.ways++) {
    const { at, half, kind } = ways[f.ways]!, first = f.stretches
    if (kind === 'drive' || at.length < 2) continue
    for (let i = 0; i + 1 < at.length; i++) {
      if ((f.stretches + 1) * FLAT > f.of.length) { const more = new Float64Array(f.of.length * 2); more.set(f.of); f.of = more }
      const a = at[i]!, b = at[i + 1]!, ux = b[0] - a[0], uz = b[1] - a[1]
      f.of.set([a[0], a[1], ux, uz, ux * ux + uz * uz], f.stretches++ * FLAT)
    }
    const xs = at.map((q) => q[0]), zs = at.map((q) => q[1])
    f.each.push({ from: first * FLAT, to: f.stretches * FLAT, x0: min(...xs), z0: min(...zs), x1: max(...xs), z1: max(...zs), half })
  }
  return f
}
/** Metres a point is out of the nearest of these ways that are cut or trod and not driven over (negative on one); `most` where none is nearer. */
export function outOfWays(ways: readonly Laid[], x: number, z: number, most = Infinity): number {
  const { of, each } = flatOf(ways)
  let d = most
  for (let w = 0; w < each.length; w++) {
    const { from, to, x0, z0, x1, z1, half } = each[w]!
    if (max(x0 - x, x - x1, z0 - z, z - z1) - half > d + 1e-6) continue
    for (let k = from; k < to; k += FLAT) {
      const px = x - of[k]!, pz = z - of[k + 1]!, ux = of[k + 2]!, uz = of[k + 3]!, l2 = of[k + 4]!
      let t = l2 === 0 ? 0 : (px * ux + pz * uz) / l2
      t = t < 0 ? 0 : t > 1 ? 1 : t
      const dx = px - ux * t, dz = pz - uz * t, gap = sqrt(dx * dx + dz * dz) - half
      if (gap < d) d = gap
    }
  }
  return d
}

/** The metres a point is off a line, and the point of the line nearest it. */
export function onto(at: readonly LandPoint[], p: Vec2): { readonly d: number; readonly at: LandPoint } {
  let best = Infinity, near = -1, on = 0
  for (let i = 0; i + 1 < at.length; i++) {
    const a = at[i]!, b = at[i + 1]!, ux = b[0] - a[0], uz = b[1] - a[1], l2 = ux * ux + uz * uz
    const t = l2 === 0 ? 0 : max(0, min(1, ((p.x - a[0]) * ux + (p.z - a[1]) * uz) / l2))
    const dx = p.x - (a[0] + ux * t), dz = p.z - (a[1] + uz * t), d = sqrt(dx * dx + dz * dz)
    if (d < best) { best = d; near = i; on = t }
  }
  if (near === -1) return { d: best, at: at[0]! }
  const a = at[near]!, b = at[near + 1]!
  return { d: best, at: [a[0] + (b[0] - a[0]) * on, a[1] + (b[1] - a[1]) * on, a[2] + (b[2] - a[2]) * on] }
}
/** Whether a point is more than so many metres off each of some lines (`off` gives them for each; -Infinity: any will do). */
export function offAll(ways: readonly LandWay[], p: Vec2, off: (w: LandWay) => number): boolean {
  const boxes = boxesOf(ways)
  for (let i = 0; i < ways.length; i++) {
    const by = off(ways[i]!)
    if (by !== -Infinity && !offBox(boxes, i, p.x, p.z, by) && !(onto(ways[i]!.at, p).d > by)) return false
  }
  return true
}

export interface Going {
  /** The least a line keeps from anything solid, metres; `room`: what it would rather keep. */
  readonly keep: number
  readonly room: number
  /** How much it wanders, 0 none; and which of the noise's fields it wanders by. */
  readonly wander?: number
  readonly salt?: number
  /** The squares it may use (absent: all); and any further price of one. */
  readonly within?: (k: number, p: Vec2) => boolean
  readonly price?: (k: number, p: Vec2) => number
  /** Metres of price it gives up after. */
  readonly most?: number
}

/** The four squares beside one, then its four corners. */
const STEP_X = [1, -1, 0, 0, 1, 1, -1, -1] as const, STEP_Z = [0, 0, 1, -1, 1, -1, 1, -1] as const

/** The cheapest way over the squares from `from` to the nearest of `to`, both ends as given; null with none. */
export function route(t: Tiles, from: Vec2, to: readonly Vec2[], g: Going): Vec2[] | null {
  if (to.length === 0) return null
  const start = t.at(from)
  const goals = new Map(to.map((p) => [t.at(p), p] as const))
  const lo = { x: min(...to.map((p) => p.x)), z: min(...to.map((p) => p.z)) }
  const hi = { x: max(...to.map((p) => p.x)), z: max(...to.map((p) => p.z)) }
  const s = scratchFor(t.clear.length), { turn, known, kind, one, askew, cost, came, stamp, done } = s
  const ahead = (x: number, z: number): number => {
    const dx = max(lo.x - x, 0, x - hi.x)
    const dz = max(lo.z - z, 0, z - hi.z)
    return max(dx, dz) + (Math.SQRT2 - 1) * min(dx, dz)
  }
  const wander = g.wander ?? 0
  const salt = g.salt ?? 0
  /** What it is to come into a square, straight and across a corner: asked once. */
  const ask = (n: number, x: number, z: number): void => {
    known[n] = turn
    const goal = goals.has(n), clear = t.clear[n]!, p = { x, z }
    kind[n] = goal ? 2 : clear < g.keep || (g.within !== undefined && !g.within(n, p)) ? 0 : 1
    if (kind[n] === 0) return
    const tight = clear < g.room ? 1 + (2.5 * (g.room - clear)) / g.room : 1, laid = t.laid[n]!
    const off = wander === 0 ? 1 : 1 + wander * noise(x / 13 + salt * 3.7, z / 13 + salt * 5.3), price = g.price?.(n, p) ?? 1
    one[n] = TILE * tight * laid * off * price
    askew[n] = Math.SQRT2 * TILE * tight * laid * off * price
  }
  stamp[start] = turn
  cost[start] = 0
  came[start] = -1
  push(s, start, ahead(from.x, from.z))
  while (s.size > 0) {
    const k = pop(s)
    if (done[k] === turn) continue
    done[k] = turn
    const i = k % t.cols, j = (k - i) / t.cols
    if (known[k] !== turn) ask(k, t.origin.x + (i + 0.5) * TILE, t.origin.z + (j + 0.5) * TILE)
    if (kind[k] === 2) {
      const end = goals.get(k)!, back: Vec2[] = []
      for (let c = k; c !== -1; c = came[c]!) back.push(t.middle(c))
      back.reverse()
      back[0] = from
      if (back.length === 1) back.push(end)
      else back[back.length - 1] = end
      return back
    }
    const base = cost[k]!
    if (g.most !== undefined && base > g.most) return null
    for (let d = 0; d < 8; d++) {
      const ni = i + STEP_X[d]!, nj = j + STEP_Z[d]!
      if (ni < 0 || nj < 0 || ni >= t.cols || nj >= t.rows) continue
      const n = nj * t.cols + ni
      if (done[n] === turn) continue
      const x = t.origin.x + (ni + 0.5) * TILE, z = t.origin.z + (nj + 0.5) * TILE
      if (known[n] !== turn) ask(n, x, z)
      if (kind[n] === 0) continue
      const c = base + (d < 4 ? one[n]! : askew[n]!)
      if (stamp[n] === turn && !(c < cost[n]!)) continue
      stamp[n] = turn
      cost[n] = c
      came[n] = k
      push(s, n, c + ahead(x, z))
    }
  }
  return null
}

/** The search's own ground, one for every land: stamped, never cleared; and a heap of squares by price, of two as cheap the one put in first. */
interface Scratch {
  turn: number
  readonly stamp: Int32Array
  readonly done: Int32Array
  readonly known: Int32Array
  /** 0: not gone into; 1: gone over; 2: a goal. */
  readonly kind: Uint8Array
  readonly one: Float64Array
  readonly askew: Float64Array
  readonly cost: Float64Array
  readonly came: Int32Array
  size: number
  count: number
  what: Int32Array
  by: Float64Array
  nth: Int32Array
}
let scratch: Scratch | null = null
function scratchFor(n: number): Scratch {
  if (scratch === null || scratch.stamp.length < n) scratch = {
    turn: 0, stamp: new Int32Array(n), done: new Int32Array(n), known: new Int32Array(n), kind: new Uint8Array(n), one: new Float64Array(n), askew: new Float64Array(n), cost: new Float64Array(n), came: new Int32Array(n),
    size: 0, count: 0, what: new Int32Array(4096), by: new Float64Array(4096), nth: new Int32Array(4096),
  }
  scratch.turn++
  scratch.size = scratch.count = 0
  return scratch
}
function push(s: Scratch, k: number, c: number): void {
  if (s.size === s.what.length) {
    const what = new Int32Array(s.size * 2), by = new Float64Array(s.size * 2), nth = new Int32Array(s.size * 2)
    what.set(s.what)
    by.set(s.by)
    nth.set(s.nth)
    Object.assign(s, { what, by, nth })
  }
  const { what, by, nth } = s, n = s.count++
  let i = s.size++
  while (i > 0) {
    const up = (i - 1) >> 1
    // What is put in now is the last put in: of two as cheap the other stays before it.
    if (by[up]! <= c) break
    what[i] = what[up]!
    by[i] = by[up]!
    nth[i] = nth[up]!
    i = up
  }
  what[i] = k
  by[i] = c
  nth[i] = n
}
function pop(s: Scratch): number {
  const { what, by, nth } = s, best = what[0]!, size = --s.size, k = what[size]!, c = by[size]!, n = nth[size]!
  let i = 0
  for (;;) {
    let l = 2 * i + 1
    if (l >= size) break
    if (l + 1 < size && (by[l + 1]! < by[l]! || (by[l + 1] === by[l] && nth[l + 1]! < nth[l]!))) l++
    if (!(by[l]! < c || (by[l] === c && nth[l]! < n))) break
    what[i] = what[l]!
    by[i] = by[l]!
    nth[i] = nth[l]!
    i = l
  }
  what[i] = k
  by[i] = c
  nth[i] = n
  return best
}

/** A line of squares made a line a foot would tread: its needless points dropped, its corners rounded, its ends kept. */
export function smooth(points: readonly Vec2[], slack = 1.1, rounds = 2): Vec2[] {
  let line = thinned(points, slack)
  for (let r = 0; r < rounds && line.length > 2; r++) {
    const next: Vec2[] = [line[0]!]
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!]
      if (i > 0) next.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 })
      if (i + 2 < line.length) next.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 })
    }
    next.push(line[line.length - 1]!)
    line = next
  }
  return line
}

/** Points no farther than `slack` from the line without them, dropped. */
function thinned(points: readonly Vec2[], slack: number): Vec2[] {
  if (points.length <= 2) return [...points]
  const [a, b] = [points[0]!, points[points.length - 1]!]
  let far = 0
  let at = 0
  for (let i = 1; i + 1 < points.length; i++) {
    const d = fromSegment([a.x, a.z], [b.x, b.z], points[i]!)
    if (d > far) [far, at] = [d, i]
  }
  if (far <= slack) return [a, b]
  return [...thinned(points.slice(0, at + 1), slack), ...thinned(points.slice(at), slack).slice(1)]
}
