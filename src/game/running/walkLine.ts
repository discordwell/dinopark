/**
 * The way of the town's last day (core/running/walkWay.ts) as a line on the ground in metres, drawn only: round its corners in a bow, and out
 * round every platform it goes past, which stands across the middle of the square before its pen. Where the town stands along it, and its lamps.
 */
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import type { WalkWay } from '../../core/running/walkWay.ts'
import { cellCentre } from '../builder/fbScene.ts'
import { standsOpen } from './eveningCrowd.ts'

const M = CELL_WORLD_METRES
interface At { readonly x: number; readonly z: number }
export interface On extends At {
  /** The way it goes on there, a metre long. */
  readonly ux: number
  readonly uz: number
}
export interface WalkLine {
  readonly long: number
  /** A place so many metres on; before its beginning and past its end it goes straight on. */
  at(s: number): On
  /** A place every STEP metres. */
  readonly dots: readonly On[]
  /** Metres from a place to the middle of the way; Infinity where that is far. */
  off(x: number, z: number): number
}
const STEP = 1.5
/** Half the way's width, in metres. */
export const HALF = 6.4
/** How far out it swings before a platform (3.5 m to either side of the square's middle), and how far to either side of it. */
const SWING = 8.6, PAST = 9
/** Metres round the way that `off` knows. */
const KNOWN = 26

/** The way from a pen's front to the pen, a metre long, along one axis. */
function toPen(p: FbPen, front: number): At {
  const side = sideOf(p), c = cellCentre(front), dx = (xOf(p.corner) + side / 2) * M - c.x, dz = (yOf(p.corner) + side / 2) * M - c.z
  return Math.abs(dx) > Math.abs(dz) ? { x: Math.sign(dx), z: 0 } : { x: 0, z: Math.sign(dz) }
}

/** A corner cut off twice over is a bow. */
function rounded(points: readonly At[], times: number): readonly At[] {
  if (times === 0 || points.length < 3) return points
  const out: At[] = [points[0]!]
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!, b = points[i + 1]!
    if (i > 0) out.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 })
    if (i < points.length - 2) out.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 })
  }
  out.push(points.at(-1)!)
  return rounded(out, times - 1)
}

export function walkLine(park: FbPark, way: WalkWay): WalkLine {
  const fronts = new Map<number, At>()
  for (const p of park.pens) {
    const { front } = penEnds(p)
    if (!way.cells.includes(front)) continue
    const to = toPen(p, front), was = fronts.get(front)
    fronts.set(front, was ? { x: was.x + to.x, z: was.z + to.z } : to)
  }
  const corners: At[] = []
  way.cells.forEach((cell, i) => {
    const c = cellCentre(cell), pen = fronts.get(cell), end = i === 0 || i === way.cells.length - 1
    if (!pen || (pen.x === 0 && pen.z === 0)) return void corners.push(c)
    const out = { x: c.x - pen.x * SWING, z: c.z - pen.z * SWING }
    // Where it begins or ends before a pen, beside that platform too: it had begun in the middle of one.
    if (end) return void corners.push(out)
    const a = cellCentre(way.cells[i - 1]!), b = cellCentre(way.cells[i + 1]!)
    // Along the fence it goes by the whole of the platform; where it turns there, by its corner.
    for (const [q, s] of [[a, -1], [b, 1]] as const) {
      const d = { x: (s * (q.x - c.x)) / M, z: (s * (q.z - c.z)) / M }
      if (Math.abs(d.x * pen.x + d.z * pen.z) < 0.5) corners.push({ x: out.x + s * d.x * PAST, z: out.z + s * d.z * PAST })
      else corners.push(out)
    }
  })
  const bow = rounded(corners.filter((p, i) => i === 0 || Math.hypot(p.x - corners[i - 1]!.x, p.z - corners[i - 1]!.z) > 0.1), 3)
  // Laid out again in steps of one length.
  const ends: number[] = [0]
  for (let i = 1; i < bow.length; i++) ends.push(ends[i - 1]! + Math.hypot(bow[i]!.x - bow[i - 1]!.x, bow[i]!.z - bow[i - 1]!.z))
  const long = ends.at(-1)!, n = Math.max(2, Math.round(long / STEP)), dots: On[] = []
  for (let k = 0, i = 1; k <= n; k++) {
    const s = (k * long) / n
    while (i < bow.length - 1 && ends[i]! < s) i++
    const a = bow[i - 1]!, b = bow[i]!, t = (s - ends[i - 1]!) / Math.max(1e-6, ends[i]! - ends[i - 1]!), l = Math.hypot(b.x - a.x, b.z - a.z) || 1
    dots.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l })
  }
  const step = long / n
  // Which dots lie near each square of KNOWN metres, for `off`.
  const near = new Map<string, On[]>()
  for (const d of dots) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = `${Math.floor(d.x / KNOWN) + i},${Math.floor(d.z / KNOWN) + j}`; const of = near.get(k); if (of) of.push(d); else near.set(k, [d]) }
  return {
    long, dots,
    at(s) {
      const k = Math.min(n - 1, Math.max(0, Math.floor(s / step))), a = dots[k]!, b = dots[k + 1]!, t = s / step - k
      const u = Math.min(1, Math.max(0, t)), ux = a.ux + (b.ux - a.ux) * u, uz = a.uz + (b.uz - a.uz) * u, l = Math.hypot(ux, uz) || 1
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, ux: ux / l, uz: uz / l }
    },
    off(x, z) {
      let least = Infinity
      for (const d of near.get(`${Math.floor(x / KNOWN)},${Math.floor(z / KNOWN)}`) ?? []) least = Math.min(least, Math.hypot(d.x - x, d.z - z))
      return least
    },
  }
}

/** Somebody of the town by the way: where, and how far along it. */
export interface Stood extends At { readonly s: number; readonly row: number }
/** Metres from one to the next in a row, from the way's edge to the first row, and from row to row; and round where the last of them stands. */
const APART = 1.9, FIRST = 2.2, ROW = 2.3, ROUND = 10
/** People in the way of nobody: not on a platform, not on another stretch of the way, and not two on one spot. */
export function townAlong(park: FbPark, line: WalkLine, stands: number, most: number): readonly Stood[] {
  const decks = park.pens.map((p) => { const { front } = penEnds(p), c = cellCentre(Math.max(0, front)), to = toPen(p, front); return { x: c.x, z: c.z, w: to.x ? 4.6 : 12.6, d: to.x ? 12.6 : 4.6 } })
  const taken = new Set<string>(), out: Stood[] = []
  const put = (x0: number, z0: number, s: number, row: number): void => {
    // Nobody stands in ranks.
    const n = out.length * 12.9 + row, x = x0 + (Math.sin(n * 78.2) * 43758.5) % 0.62, z = z0 + (Math.sin(n * 37.7) * 24634.6) % 0.62
    const key = `${Math.round(x / 1.5)},${Math.round(z / 1.5)}`
    if (taken.has(key) || line.off(x, z) < HALF + 1.4 || !standsOpen(park, x, z) || decks.some((d) => Math.abs(x - d.x) < d.w && Math.abs(z - d.z) < d.d)) return
    taken.add(key)
    out.push({ x, z, s, row })
  }
  // Three deep all along; and deeper, in bows, where the last of them stays.
  const last = line.at(stands)
  for (let row = 0; row < ROUND; row++) {
    const r = HALF + 10 + row * ROW
    for (let a = 0; a < Math.PI * 2; a += APART / r) put(last.x + Math.cos(a) * r, last.z + Math.sin(a) * r, stands, row)
  }
  for (let row = 0; row < 3; row++) for (let s = 4 + (row % 2) * (APART / 2); s < line.long - 4; s += APART) {
    const p = line.at(s), w = HALF + FIRST + row * ROW
    for (const side of [-1, 1]) put(p.x - p.uz * side * w, p.z + p.ux * side * w, s, row)
  }
  return out.length <= most ? out : out.filter((_, i) => (i * most) % out.length < most)
}

/** The lamps on both sides of it, every so many metres, where one can stand. */
export function lampsAlong(park: FbPark, line: WalkLine, every: number): readonly (At & { readonly s: number; readonly side: 1 | -1 })[] {
  const out: (At & { s: number; side: 1 | -1 })[] = []
  for (let s = every / 2; s < line.long; s += every) {
    const p = line.at(s)
    for (const side of [1, -1] as const) {
      const x = p.x - p.uz * side * (HALF + 0.9), z = p.z + p.ux * side * (HALF + 0.9)
      if (line.off(x, z) > HALF && standsOpen(park, x, z)) out.push({ x, z, s, side })
    }
  }
  return out
}
