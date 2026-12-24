/**
 * Finding a line over the park for something the land lays (a walk, a track, a keepers' road, a stream): the shortest way
 * over a grid of two metres where every square has a price, wandering a little where nothing presses, then smoothed.
 */
import type { LandPoint, LandWay } from '../../../contract/land.ts'
import { noise } from '../ground.ts'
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
interface Flat { ways: number; stretches: number; of: Float64Array }
const FLAT = 6
const flats = new WeakMap<readonly unknown[], Flat>()
type Laid = Pick<LandWay, 'kind' | 'at' | 'half'>
function flatOf(ways: readonly Laid[]): Flat {
  let f = flats.get(ways)
  if (f === undefined) flats.set(ways, (f = { ways: 0, stretches: 0, of: new Float64Array(64 * FLAT) }))
  for (; f.ways < ways.length; f.ways++) {
    const { at, half, kind } = ways[f.ways]!
    for (let i = 0; kind !== 'drive' && i + 1 < at.length; i++) {
      if ((f.stretches + 1) * FLAT > f.of.length) { const more = new Float64Array(f.of.length * 2); more.set(f.of); f.of = more }
      const a = at[i]!, b = at[i + 1]!, ux = b[0] - a[0], uz = b[1] - a[1]
      f.of.set([a[0], a[1], ux, uz, ux * ux + uz * uz, half], f.stretches++ * FLAT)
    }
  }
  return f
}
/** Metres a point is out of the nearest of these ways that are cut or trod and not driven over (negative on one); `most` where none is nearer. */
export function outOfWays(ways: readonly Laid[], x: number, z: number, most = Infinity): number {
  const { of, stretches } = flatOf(ways)
  let d = most
  for (let k = 0, end = stretches * FLAT; k < end; k += FLAT) {
    const px = x - of[k]!, pz = z - of[k + 1]!, ux = of[k + 2]!, uz = of[k + 3]!, l2 = of[k + 4]!
    let t = l2 === 0 ? 0 : (px * ux + pz * uz) / l2
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const dx = px - ux * t, dz = pz - uz * t, gap = sqrt(dx * dx + dz * dz) - of[k + 5]!
    if (gap < d) d = gap
  }
  return d
}

/** The metres a point is off a line, and the point of the line nearest it. */
export function onto(at: readonly LandPoint[], p: Vec2): { readonly d: number; readonly at: LandPoint } {
  let best = Infinity
  let on = at[0]!
  for (let i = 0; i + 1 < at.length; i++) {
    const [a, b] = [at[i]!, at[i + 1]!]
    const [ux, uz] = [b[0] - a[0], b[1] - a[1]]
    const l2 = ux * ux + uz * uz
    const t = l2 === 0 ? 0 : max(0, min(1, ((p.x - a[0]) * ux + (p.z - a[1]) * uz) / l2))
    const q: LandPoint = [a[0] + ux * t, a[1] + uz * t, a[2] + (b[2] - a[2]) * t]
    const d = sqrt((p.x - q[0]) * (p.x - q[0]) + (p.z - q[1]) * (p.z - q[1]))
    if (d < best) [best, on] = [d, q]
  }
  return { d: best, at: on }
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

const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]] as const

/** The cheapest way over the squares from `from` to the nearest of `to`, both ends as given; null with none. */
export function route(t: Tiles, from: Vec2, to: readonly Vec2[], g: Going): Vec2[] | null {
  if (to.length === 0) return null
  const start = t.at(from)
  const goals = new Map(to.map((p) => [t.at(p), p] as const))
  const lo = { x: min(...to.map((p) => p.x)), z: min(...to.map((p) => p.z)) }
  const hi = { x: max(...to.map((p) => p.x)), z: max(...to.map((p) => p.z)) }
  const cost = new Map<number, number>([[start, 0]])
  const came = new Map<number, number>()
  const done = new Set<number>()
  const heap = new Heap()
  const ahead = (p: Vec2): number => {
    const dx = max(lo.x - p.x, 0, p.x - hi.x)
    const dz = max(lo.z - p.z, 0, p.z - hi.z)
    return max(dx, dz) + (Math.SQRT2 - 1) * min(dx, dz)
  }
  const wander = g.wander ?? 0
  const salt = g.salt ?? 0
  heap.push(start, ahead(from))
  while (heap.size > 0) {
    const k = heap.pop()
    if (done.has(k)) continue
    done.add(k)
    const end = goals.get(k)
    if (end !== undefined) {
      const back: Vec2[] = []
      for (let c: number | undefined = k; c !== undefined; c = came.get(c)) back.push(t.middle(c))
      back.reverse()
      back[0] = from
      if (back.length === 1) back.push(end)
      else back[back.length - 1] = end
      return back
    }
    const base = cost.get(k)!
    if (g.most !== undefined && base > g.most) return null
    const i = k % t.cols
    const j = floor(k / t.cols)
    for (const [di, dj, l] of STEPS) {
      if (i + di < 0 || j + dj < 0 || i + di >= t.cols || j + dj >= t.rows) continue
      const n = (j + dj) * t.cols + i + di
      if (done.has(n)) continue
      const p = t.middle(n)
      const clear = t.clear[n]!
      if (!goals.has(n) && clear < g.keep) continue
      if (g.within !== undefined && !goals.has(n) && !g.within(n, p)) continue
      const tight = clear < g.room ? 1 + (2.5 * (g.room - clear)) / g.room : 1
      const step = l * TILE * tight * t.laid[n]! * (1 + wander * noise(p.x / 13 + salt * 3.7, p.z / 13 + salt * 5.3)) * (g.price?.(n, p) ?? 1)
      const c = base + step
      if (c < (cost.get(n) ?? Infinity)) {
        cost.set(n, c)
        came.set(n, k)
        heap.push(n, c + ahead(p))
      }
    }
  }
  return null
}

/** A heap of squares by price; of two as cheap the one put in first. */
class Heap {
  private readonly a: { k: number; c: number; n: number }[] = []
  private count = 0
  get size(): number {
    return this.a.length
  }
  private before(p: { c: number; n: number }, q: { c: number; n: number }): boolean {
    return p.c < q.c || (p.c === q.c && p.n < q.n)
  }
  push(k: number, c: number): void {
    const { a } = this
    a.push({ k, c, n: this.count++ })
    for (let i = a.length - 1; i > 0; ) {
      const up = (i - 1) >> 1
      if (!this.before(a[i]!, a[up]!)) break
      ;[a[i], a[up]] = [a[up]!, a[i]!]
      i = up
    }
  }
  pop(): number {
    const { a } = this
    const best = a[0]!
    const last = a.pop()!
    if (a.length > 0) {
      a[0] = last
      for (let i = 0; ; ) {
        const l = 2 * i + 1
        if (l >= a.length) break
        const r = l + 1
        const c = r < a.length && this.before(a[r]!, a[l]!) ? r : l
        if (!this.before(a[c]!, a[i]!)) break
        ;[a[i], a[c]] = [a[c]!, a[i]!]
        i = c
      }
    }
    return best.k
  }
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
