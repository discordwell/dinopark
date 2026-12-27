/**
 * The coaster's track and what a train does on it (11 section 2b, R324). A track is a row of squares it comes to, each with a
 * way and a height; between two of them lies one piece, and there are few kinds of piece. How the track runs, where a chain has
 * to take the train and how fast it goes everywhere are worked out here from those squares alone.
 *
 * Lengths are in squares along the track from the middle of the station; a point is in squares on the plan, its height in
 * metres, a speed in metres a second. Only sums and square roots, so that every machine gets the same train.
 */
import { COASTER, COASTER_RUN, COASTER_THRILL } from '../data/coaster.ts'
import { TUNNEL } from '../data/tunnel.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { RIDES_TILL, RIDE_TICKS } from '../running/clock.ts'
import { cellOf, xOf, yOf, type CoasterStation, type FbCoaster, type TrackNode, type Turn, type Way8 } from './park.ts'

// ------------------------------------------------------------------ the pieces

/** A square's step along each of the eight ways. */
export const WAY: readonly (readonly [number, number])[] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]
export type PieceKind = 'straight' | 'bend' | 'curve' | 'shift'
/** A kind of piece from the middle of a square: where it ends and by how many eighths of a turn, right or left. */
export interface PieceShape { readonly kind: PieceKind; readonly dx: number; readonly dy: number; readonly by: number }

const both = (kind: PieceKind, dx: number, dy: number, by: number): PieceShape[] => [{ kind, dx, dy, by }, { kind, dx: -dx, dy, by: -by }]
/** Going north. */
const STRAIGHT: readonly PieceShape[] = [
  ...[1, 2, 3, 4].map((n): PieceShape => ({ kind: 'straight', dx: 0, dy: -n, by: 0 })),
  ...both('bend', 1, -2, 1), ...both('curve', 1, -1, 2), ...both('curve', 2, -2, 2), ...both('curve', 3, -3, 2), ...both('shift', 1, -3, 0), ...both('shift', 2, -4, 0),
]
/** Going north-east; the mirror swaps the two axes. */
const corner = (kind: PieceKind, dx: number, dy: number, by: number): PieceShape[] => [{ kind, dx, dy, by }, { kind, dx: -dy, dy: -dx, by: -by }]
const SLANT: readonly PieceShape[] = [
  ...[1, 2, 3].map((n): PieceShape => ({ kind: 'straight', dx: n, dy: -n, by: 0 })),
  ...corner('bend', 2, -1, 1), ...corner('curve', 2, 0, 2), ...corner('curve', 4, 0, 2), ...corner('shift', 3, -1, 0),
]
/** Every piece that can follow a train going each way. */
export const SHAPES: readonly (readonly PieceShape[])[] = Array.from({ length: 8 }, (_, way) => (way % 2 ? SLANT : STRAIGHT).map((p) => {
  let { dx, dy } = p
  for (let k = 0; k < way >> 1; k++) [dx, dy] = [-dy, dx]
  return { ...p, dx: dx + 0, dy: dy + 0 }
}))
export const turned = (way: Way8, by: number): Way8 => (((way + by) % 8) + 8) % 8 as Way8
/** Where a piece ends that is laid from `from`; the height as it was. Null off the site. */
export function endOf(from: TrackNode, p: PieceShape): TrackNode | null {
  const cell = cellOf(xOf(from.cell) + p.dx, yOf(from.cell) + p.dy)
  return cell < 0 ? null : { cell, way: turned(from.way, p.by), up: from.up }
}
/** The piece between two ends, or null where none fits. */
export function shapeOf(a: Pick<TrackNode, 'cell' | 'way'>, b: Pick<TrackNode, 'cell' | 'way'>): PieceShape | null {
  const dx = xOf(b.cell) - xOf(a.cell), dy = yOf(b.cell) - yOf(a.cell), by = turned(b.way, -a.way)
  return SHAPES[a.way]!.find((p) => p.dx === dx && p.dy === dy && turned(0, p.by) === by) ?? null
}

/** A piece's middle line as points an eighth of a square or so apart, from one end to the other, in squares from where it begins; and its length. */
interface Curve { readonly x: readonly number[]; readonly y: readonly number[]; readonly s: readonly number[]; readonly long: number }
const curves = new Map<string, Curve>()
function curveOf(way: Way8, p: PieceShape): Curve {
  const key = `${way}:${p.dx},${p.dy},${p.by}`
  let out = curves.get(key)
  if (out) return out
  const [ux, uy] = WAY[way]!, [vx, vy] = WAY[turned(way, p.by)]!
  let a: number, b: number
  if (p.by === 0) {
    // Straight on, or over to a line beside: half its length of each end's own way.
    a = b = Math.sqrt((p.dx * p.dx + p.dy * p.dy) / (ux * ux + uy * uy)) * (p.kind === 'shift' ? 0.5 : 1 / 3)
  } else {
    // Where the two ways meet, and so much of the way there as makes the arc a circle's.
    const det = ux * vy - uy * vx, k = p.kind === 'curve' ? 0.5523 : 0.64
    a = ((p.dx * vy - p.dy * vx) / det) * k
    b = ((ux * p.dy - uy * p.dx) / det) * k
  }
  const x1 = ux * a, y1 = uy * a, x2 = p.dx - vx * b, y2 = p.dy - vy * b
  const n = Math.ceil(Math.sqrt(p.dx * p.dx + p.dy * p.dy) * (p.kind === 'curve' ? 9 : 8)), x = [0], y = [0], s = [0]
  let long = 0
  for (let i = 1; i <= n; i++) {
    const t = i / n, q = 1 - t
    x.push(3 * q * q * t * x1 + 3 * q * t * t * x2 + t * t * t * p.dx)
    y.push(3 * q * q * t * y1 + 3 * q * t * t * y2 + t * t * t * p.dy)
    const ex = x[i]! - x[i - 1]!, ey = y[i]! - y[i - 1]!
    long += Math.sqrt(ex * ex + ey * ey)
    s.push(long)
  }
  curves.set(key, (out = { x, y, s, long }))
  return out
}
/** Metres over the ground of a height in steps: 0, the rails in a glass tunnel. */
export const metresOf = (up: number): number => (up === 0 ? TUNNEL.railM : up * COASTER.stepM)
export const longOf = (way: Way8, p: PieceShape): number => curveOf(way, p).long
/** A piece's middle line by itself, its height straight from one end to the other: in squares, with squares along it. */
export function lineOf(from: Pick<TrackNode, 'cell' | 'way' | 'up'>, p: PieceShape, up: number): { readonly x: number; readonly y: number; readonly s: number; readonly h: number }[] {
  const c = curveOf(from.way, p), x = xOf(from.cell) + 0.5, y = yOf(from.cell) + 0.5
  return c.s.map((s, i) => ({ x: x + c.x[i]!, y: y + c.y[i]!, s, h: metresOf(from.up) + ((metresOf(up) - metresOf(from.up)) * s) / c.long }))
}

// ------------------------------------------------------------------ the station

const RIGHT: Readonly<Record<Turn, Way8>> = { south: 2, north: 6, east: 0, west: 4 }
/** Where the train leaves a station and where it comes home to it: the two squares along its back. */
export function endsOfStation(st: Pick<CoasterStation, 'corner' | 'turn' | 'flip'>): { readonly out: TrackNode; readonly home: TrackNode } {
  const x = xOf(st.corner), y = yOf(st.corner), way = turned(RIGHT[st.turn], st.flip ? 4 : 0), [dx, dy] = WAY[way]!
  // The back row's two squares, and of them the one the way comes to first.
  const back = st.turn === 'south' ? [[x, y], [x + 1, y]] : st.turn === 'north' ? [[x, y + 1], [x + 1, y + 1]] : st.turn === 'east' ? [[x, y], [x, y + 1]] : [[x + 1, y], [x + 1, y + 1]]
  const [first, last] = (dx + dy > 0 ? back : back.reverse()) as [[number, number], [number, number]]
  const up = COASTER.up.station
  return { out: { cell: cellOf(last[0], last[1]), way, up }, home: { cell: cellOf(first[0], first[1]), way, up } }
}
export const sameEnd = (a: TrackNode, b: TrackNode): boolean => a.cell === b.cell && a.way === b.way && a.up === b.up

// ------------------------------------------------------------------ how it runs

/** A point of a track, and the train there. */
export interface TrackPoint {
  readonly x: number
  readonly y: number
  readonly s: number
  /** Metres over the ground, and how they change: metres a metre. */
  readonly h: number
  readonly slope: number
  /** One over the radius it bends by, in metres, to the right more than nothing; and how it bends up and down. */
  readonly bend: number
  readonly crest: number
  /** The piece it is of: `track[piece]` is where that ends; -1 in the station. */
  readonly piece: number
  /** In a glass tunnel (R351). */
  readonly glass?: true
  /** Metres a second. */
  readonly v: number
  /** Ticks since the train set out. */
  readonly t: number
}
export interface PieceRun { readonly shape: PieceShape; readonly from: TrackNode; readonly to: TrackNode; /** Its first point and its last. */ readonly a: number; readonly b: number; readonly long: number; /** A chain takes the train over it. */ readonly chain: boolean; readonly fastest: number }
export interface TrackRun {
  readonly points: readonly TrackPoint[]
  readonly pieces: readonly PieceRun[]
  readonly long: number
  /** The track comes home. */
  readonly whole: boolean
  /** Ticks from the station round to it again, the stand not counted. */
  readonly ticks: number
  readonly fastest: number
  readonly highest: number
}

type Laid = Pick<FbCoaster, 'station' | 'track'>
/** Slopes at the ends of the pieces, so that the track rises and falls smoothly and never higher or lower than its ends. */
function slopesOf(ups: readonly number[], longs: readonly number[], home: boolean, level?: (node: number) => boolean): number[] {
  const d = longs.map((l, i) => (ups[i + 1]! - ups[i]!) / l), out = [0]
  for (let i = 1; i < ups.length; i++) {
    const a = d[i - 1]!, b = d[i]
    if (b === undefined) { out.push(home || level?.(i) ? 0 : a); continue }
    if (a * b <= 0 || level?.(i)) { out.push(0); continue }
    const la = longs[i - 1]!, lb = longs[i]!, wa = 2 * lb + la, wb = lb + 2 * la
    out.push((wa + wb) / (wa / a + wb / b))
  }
  return out
}

const HEAD = (v: number): number => (v * v) / (2 * COASTER_RUN.g)
interface P { x: number; y: number; s: number; h: number; slope: number; crest: number; piece: number; glass?: true }
/** Where a track runs from its first end on, `s0` squares along; null where two ends have no piece between them. */
function pathOf(nodes: readonly TrackNode[], s0: number, flatEnd: boolean, flatStart = true): { readonly at: P[]; readonly shapes: PieceShape[]; readonly curve: Curve[]; readonly spans: { a: number; b: number }[] } | null {
  const shapes: PieceShape[] = [], curve: Curve[] = [], at: P[] = [], spans: { a: number; b: number }[] = []
  for (let i = 1; i < nodes.length; i++) {
    const p = shapeOf(nodes[i - 1]!, nodes[i]!)
    if (!p) return null
    shapes.push(p)
    curve.push(curveOf(nodes[i - 1]!.way, p))
  }
  const ups = nodes.map((n) => metresOf(n.up)), slope = slopesOf(ups, curve.map((c) => c.long * M), flatEnd, nodes.some((n) => n.glass) ? (i) => nodes[i]!.glass !== nodes[i + 1]?.glass : undefined)
  if (!flatStart && curve[0]) slope[0] = (ups[1]! - ups[0]!) / (curve[0].long * M)
  let s = s0
  curve.forEach((c, k) => {
    const x0 = xOf(nodes[k]!.cell) + 0.5, y0 = yOf(nodes[k]!.cell) + 0.5, l = c.long * M, a = ups[k]!, b = ups[k + 1]!, ma = slope[k]! * l, mb = slope[k + 1]! * l, from = at.length - 1
    for (let i = 1; i < c.s.length; i++) {
      const t = c.s[i]! / c.long, t2 = t * t, t3 = t2 * t
      at.push({
        x: x0 + c.x[i]!, y: y0 + c.y[i]!, s: s + c.s[i]!, piece: k,
        h: a * (2 * t3 - 3 * t2 + 1) + ma * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + mb * (t3 - t2),
        slope: (a * (6 * t2 - 6 * t) + ma * (3 * t2 - 4 * t + 1) + b * (6 * t - 6 * t2) + mb * (3 * t2 - 2 * t)) / l,
        crest: (a * (12 * t - 6) + ma * (6 * t - 4) + b * (6 - 12 * t) + mb * (6 * t - 2)) / (l * l),
        ...(nodes[k + 1]!.glass ? { glass: true as const } : {}),
      })
    }
    s += c.long
    spans.push({ a: from, b: at.length - 1 })
  })
  return { at, shapes, curve, spans }
}
/** The far half of a track that has a gap in it, from where it begins to the station: only where it runs, for no train comes there yet. */
export function restOf(station: CoasterStation, after: readonly TrackNode[]): readonly TrackPoint[] {
  const path = pathOf(after, 0, true, false), first = after[0]
  if (!path || !first) return []
  return [{ x: xOf(first.cell) + 0.5, y: yOf(first.cell) + 0.5, s: 0, h: metresOf(first.up), slope: 0, crest: 0, piece: 0 }, ...path.at, ...homeHalf(station, path.at.at(-1)?.s ?? 0)].map((p) => ({ ...p, bend: 0, v: 0, t: 0 }))
}
/** A stretch of a track that lies on the ground: its points, and which piece runs from where to where among them. */
export interface Stretch { readonly points: readonly TrackPoint[]; readonly pieces: readonly { readonly i: number; readonly a: number; readonly b: number }[] }
/** A track some of whose ends lie beyond the edge of the ground (`cell` -1), as far as it lies on it: a whole one is one stretch. Such a track is no run, and nothing at all was drawn of it (D294). */
export function stretchesOf({ station, track }: Laid): readonly Stretch[] {
  const nodes = [endsOfStation(station).out, ...track], out: Stretch[] = []
  for (let from = 0; from < nodes.length;) {
    let to = from
    while (to + 1 < nodes.length && nodes[to + 1]!.cell >= 0 && nodes[to]!.cell >= 0) to++
    const first = nodes[from]!, path = to > from ? pathOf(nodes.slice(from, to + 1), 0, false) : null
    if (path) out.push({
      points: [{ x: xOf(first.cell) + 0.5, y: yOf(first.cell) + 0.5, s: 0, h: metresOf(first.up), slope: 0, crest: 0, piece: 0 }, ...path.at].map((p) => ({ ...p, bend: 0, v: 0, t: 0 })),
      pieces: path.spans.map((q, k) => ({ i: from + k, a: q.a + 1, b: q.b + 1 })),
    })
    from = to + 1
  }
  return out
}
/** Home is the square before the one it left from: its half goes on to the middle between them. */
function homeHalf(station: CoasterStation, s: number): P[] {
  const { out } = endsOfStation(station), [ux, uy] = WAY[out.way]!, ox = xOf(out.cell) + 0.5, oy = yOf(out.cell) + 0.5
  return [1, 2, 3, 4].map((i) => ({ x: ox - ux * (1 - i / 8), y: oy - uy * (1 - i / 8), s: s + i / 8, h: out.up * COASTER.stepM, slope: 0, crest: 0, piece: -1 }))
}

/**
 * The track from the middle of the station along `track`, and a train let go on it. A track that is not whole runs as far as it
 * is laid. Null where two ends have no piece between them.
 */
export function runOf({ station, track }: Laid): TrackRun | null {
  const { out, home } = endsOfStation(station), R = COASTER_RUN
  const nodes = [out, ...track], whole = track.length > 0 && sameEnd(track.at(-1)!, home), path = pathOf(nodes, 0.5, whole)
  if (!path) return null
  const { shapes, curve } = path, [ux, uy] = WAY[out.way]!, ox = xOf(out.cell) + 0.5, oy = yOf(out.cell) + 0.5
  // Out of the middle of the station, along the pieces, and home.
  const at: P[] = [0, 1, 2, 3, 4].map((i) => ({ x: ox - ux * (0.5 - i / 8), y: oy - uy * (0.5 - i / 8), s: i / 8, h: out.up * COASTER.stepM, slope: 0, crest: 0, piece: -1 }))
  const spans = path.spans.map((q) => ({ a: q.a + at.length, b: q.b + at.length }))
  at.push(...path.at)
  if (whole) at.push(...homeHalf(station, at.at(-1)!.s))
  const long = at.at(-1)!.s

  // Three points of the plan, and the circle through them.
  const bends = at.map((p, i) => {
    const a = at[i - 1], b = at[i + 1]
    if (!a || !b) return 0
    const x1 = p.x - a.x, y1 = p.y - a.y, x2 = b.x - p.x, y2 = b.y - p.y, x3 = b.x - a.x, y3 = b.y - a.y
    const lens = Math.sqrt((x1 * x1 + y1 * y1) * (x2 * x2 + y2 * y2) * (x3 * x3 + y3 * y3)), bend = lens > 0 ? (2 * (x1 * y2 - y1 * x2)) / lens / M : 0
    return bend < 1e-4 && bend > -1e-4 ? 0 : bend
  })
  // How fast: what height gives and the rails eat; a piece on which the train would come to a stand has a chain.
  const head = new Float64Array(at.length).fill(HEAD(R.chain)), chained: boolean[] = []
  const roll = (a: number, b: number, floor: number, most: number): number => {
    let low = Infinity
    for (let i = a + 1; i <= b; i++) {
      const d = (at[i]!.s - at[i - 1]!.s) * M, was = head[i - 1]!
      const free = was + at[i - 1]!.h - at[i]!.h - (R.rubs + R.drag * was * 2 * R.g) * d
      low = Math.min(low, free)
      head[i] = Math.min(Math.max(free, floor), most)
    }
    return low
  }
  for (const [k, q] of spans.entries()) {
    // A brake holds the train, from a little before its piece, to what the curve there bears (D380).
    let most = Infinity
    if (nodes[k + 1]!.brake) {
      let tight = 0
      for (let i = q.a + 1; i < q.b; i++) tight = Math.max(tight, Math.abs(bends[i]!))
      if (tight > 0) most = Math.max(HEAD(R.chain), (COASTER_THRILL.rough * R.held) / (2 * tight))
      for (let i = q.a; i >= 0; i--) {
        const here = most + ((at[q.a]!.s - at[i]!.s) * M * R.brakes) / R.g
        if (head[i]! <= here) break
        head[i] = here
      }
    }
    const chain = roll(q.a, q.b, HEAD(R.least), most) < HEAD(R.least) - 1e-9
    chained.push(chain)
    if (chain) roll(q.a, q.b, HEAD(R.chain), most)
  }
  // It is braked as it comes home.
  if (whole) for (let i = at.length - 1; i >= 0; i--) {
    const most = HEAD(R.chain * 0.6) + ((long - at[i]!.s) * M * R.brakes) / R.g
    if (head[i]! > most) head[i] = most
    else if (long - at[i]!.s > 3) break
  }
  const points: TrackPoint[] = []
  let t = 0, fastest = 0, highest = 0
  at.forEach((p, i) => {
    const v = Math.sqrt(2 * R.g * head[i]!), was = points[i - 1]
    if (was) t += (((p.s - was.s) * M) / (((v + was.v) / 2) * R.faster)) * 10
    fastest = Math.max(fastest, v)
    highest = Math.max(highest, p.h)
    points.push({ ...p, bend: bends[i]!, v, t })
  })
  const pieces = spans.map((q, k): PieceRun => {
    let top = 0
    for (let i = q.a; i <= q.b; i++) top = Math.max(top, points[i]!.v)
    return { shape: shapes[k]!, from: nodes[k]!, to: nodes[k + 1]!, a: q.a, b: q.b, long: curve[k]!.long, chain: chained[k]!, fastest: top }
  })
  return { points, pieces, long, whole, ticks: Math.max(1, Math.round(t)), fastest, highest }
}

/** A curve the train takes too fast: which piece it is, where along the track it is worst, and by how many kilometres an hour (D380). */
export interface Rough { readonly piece: number; readonly at: number; readonly over: number }
export const roughIn = ({ points, pieces }: Pick<TrackRun, 'points' | 'pieces'>): readonly Rough[] => pieces.flatMap((q, piece): Rough[] => {
  let most = 0, at = q.a
  for (let i = q.a + 1; i < q.b; i++) { const p = points[i]!, g = (p.v * p.v * Math.abs(p.bend)) / COASTER_RUN.g; if (g > most) { most = g; at = i } }
  if (most <= COASTER_THRILL.rough) return []
  const p = points[at]!
  return [{ piece, at: p.s, over: (p.v - Math.sqrt((COASTER_THRILL.rough * COASTER_RUN.g) / Math.abs(p.bend))) * 3.6 }]
})
/** The same track with a brake on that piece, or without the one it has. */
export const brakedAt = (track: readonly TrackNode[], piece: number, on: boolean): readonly TrackNode[] =>
  track.map((n, i) => { if (i !== piece) return n; const { brake: _, ...bare } = n; return on ? { ...bare, brake: true } : bare })
/** And with one on every curve it takes too fast, from the first on: each slows what comes after it. */
export function brakedAll(station: CoasterStation, track: readonly TrackNode[]): readonly TrackNode[] {
  let out = track
  for (let n = 0; n < track.length; n++) {
    const run = runOf({ station, track: out }), first = run && roughIn(run).find((r) => !out[r.piece]!.brake)
    if (!first) break
    out = brakedAt(out, first.piece, true)
  }
  return out
}

const runs = new WeakMap<readonly TrackNode[], TrackRun | null>()
/** `runOf`, remembered by its track: a coaster's never changes under it, and every change of the hand's is a new one. */
export function runFor(c: Laid): TrackRun | null {
  let r = runs.get(c.track)
  if (r === undefined) runs.set(c.track, (r = runOf(c)))
  return r
}

/** The point of a run where `of` (its `s` or its `t`) comes to `x`, between the two it lies between. */
function between(run: TrackRun, of: 's' | 't', x: number): TrackPoint {
  const { points } = run
  let a = 0, b = points.length - 1
  if (x <= points[0]![of]) return points[0]!
  if (x >= points[b]![of]) return points[b]!
  while (b - a > 1) { const m = (a + b) >> 1; if (points[m]![of] <= x) a = m; else b = m }
  const p = points[a]!, q = points[b]!, k = (x - p[of]) / Math.max(1e-9, q[of] - p[of]), mix = (u: number, w: number): number => u + (w - u) * k
  return { x: mix(p.x, q.x), y: mix(p.y, q.y), s: mix(p.s, q.s), h: mix(p.h, q.h), slope: mix(p.slope, q.slope), bend: mix(p.bend, q.bend), crest: mix(p.crest, q.crest), piece: q.piece, v: mix(p.v, q.v), t: mix(p.t, q.t) }
}
export const pointAt = (run: TrackRun, s: number): TrackPoint => between(run, 's', s)
export const pointAtTick = (run: TrackRun, t: number): TrackPoint => between(run, 't', t)

// ------------------------------------------------------------------ its trains

/** Ticks from one time a train sets out to the next time it does. */
export const roundOf = (run: TrackRun): number => run.ticks + COASTER_RUN.standTicks
/** Trains a track has room for: each far enough behind the one before that the station is clear for it. */
export const trainsMost = (run: TrackRun): number => Math.max(1, Math.min(COASTER_RUN.trainsMost, Math.floor(roundOf(run) / (COASTER_RUN.standTicks + COASTER_RUN.apart))))
/** A train's day: the tick of the rides' day its first round begins at, with the stand before it, and how many it goes. */
interface TrainDay { readonly from: number; readonly rounds: number }
/**
 * The day of all of them, told from its end: the last is home at RIDES_TILL, the others a share of a round before it each, and so
 * back to the morning. Nobody is there in the first hours; in the evening a train too few is people sent home.
 */
function trainDays(run: TrackRun, trains: number): readonly TrainDay[] {
  const round = roundOf(run), gap = round / trains, last = RIDES_TILL - round, from = last > 0 ? last - Math.floor(last / gap) * gap : 0
  return Array.from({ length: trains }, (_, k) => { const own = from + k * gap; return { from: own, rounds: Math.max(k ? 0 : 1, Math.floor((last - own) / round + 1e-9) + 1) } })
}
/** The tick of the rides' day at which the last of them sets out: nobody gets on after it. */
export const lastOut = (run: TrackRun, trains: number): number => Math.max(...trainDays(run, trains).map((d) => d.from + (d.rounds - 1) * roundOf(run) + COASTER_RUN.standTicks))
/** Which of them that is. */
export const lastTrain = (run: TrackRun, trains: number): number => { const out = trainDays(run, trains).map((d) => d.from + (d.rounds - 1) * roundOf(run)); return out.indexOf(Math.max(...out)) }
/** Rounds all of them go in a day. */
export const roundsADay = (run: TrackRun, trains: number): number => trainDays(run, trains).reduce((n, d) => n + d.rounds, 0)

export interface TrainAt {
  /** It stands in the station, or behind one that does. */
  readonly stands: boolean
  /** People get on. */
  readonly boards: boolean
  /** Ticks since it came to a stand, or since it set out. */
  readonly into: number
  /** Squares along the track where its front car is, from the middle of the station; and ticks on its way there. */
  readonly s: number
}
/**
 * Train `k` at `clock`, ticks the rides have run. In the morning they stand one behind the other, the first in the station;
 * each sets out a share of a round after the one before; and in the evening they come home and stand so again.
 */
export function trainAt(run: TrackRun, trains: number, k: number, clock: number): TrainAt {
  const round = roundOf(run), { standTicks: stand, apart, queue } = COASTER_RUN, d = ((clock % RIDE_TICKS) + RIDE_TICKS) % RIDE_TICKS
  /** Behind the station by so many trains, a share of the way up to the next place. */
  const behind = (n: number): number => (n <= 0 ? 0 : run.long - n * queue)
  const days = trainDays(run, trains), { from, rounds } = days[k]!, at = d - from
  if (at < 0) {
    let n = k
    for (let j = 0; j < k; j++) n -= Math.min(1, Math.max(0, (d - days[j]!.from - stand) / (apart * 0.7)))
    return { stands: true, boards: false, into: 0, s: behind(n) }
  }
  const n = Math.floor(at / round), into = at - n * round
  let ahead = 0
  for (const [j, day] of days.entries()) if (j !== k && day.from + day.rounds * round < from + rounds * round) ahead++
  if (n < rounds) {
    if (into < stand) return { stands: true, boards: true, into, s: 0 }
    const s = pointAtTick(run, into - stand).s
    // Its last time round it stops behind those that are home already.
    return { stands: false, boards: false, into: into - stand, s: n === rounds - 1 && ahead ? Math.min(s, behind(ahead)) : s }
  }
  return { stands: true, boards: false, into: at - rounds * round, s: behind(ahead) }
}
