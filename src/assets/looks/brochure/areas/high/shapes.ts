/** Squares of a grid as one shape with round corners: what was a staircase of cells from near is a pond, a wood or a field from high up. */
import type { P } from './cut.ts'

export interface Shape { readonly line: readonly P[]; readonly holes: readonly (readonly P[])[] }

const areaOf = (l: readonly P[]): number => l.reduce((n, p, i) => { const q = l[(i + 1) % l.length]!; return n + p[0] * q[1] - q[0] * p[1] }, 0) / 2
const inside = (p: P, l: readonly P[]): boolean => { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i]!, b = l[j]!; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) on = !on } return on }

/** Each corner cut round by `r`, or by as much as its sides have. */
export function round(line: readonly P[], r: number, n = 3): P[] {
  return line.flatMap((p, i) => {
    const a = line[(i + line.length - 1) % line.length]!, b = line[(i + 1) % line.length]!, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, la / 2, lb / 2)
    const from: P = [p[0] + ((a[0] - p[0]) / la) * k, p[1] + ((a[1] - p[1]) / la) * k], to: P = [p[0] + ((b[0] - p[0]) / lb) * k, p[1] + ((b[1] - p[1]) / lb) * k]
    return Array.from({ length: n + 1 }, (_, j): P => { const t = j / n, u = 1 - t; return [u * u * from[0] + 2 * u * t * p[0] + t * t * to[0], u * u * from[1] + 2 * u * t * p[1] + t * t * to[1]] })
  })
}
/** A line moved out by `by` (in, below nothing): each corner along both its sides. For lines whose sides run along the grid. */
export function wider(line: readonly P[], by: number): P[] {
  const way = areaOf(line) > 0 ? 1 : -1
  return line.map((p, i) => {
    const a = line[(i + line.length - 1) % line.length]!, b = line[(i + 1) % line.length]!, la = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1
    const n1: P = [(way * (p[1] - a[1])) / la, (-way * (p[0] - a[0])) / la], n2: P = [(way * (b[1] - p[1])) / lb, (-way * (b[0] - p[0])) / lb]
    return [p[0] + (n1[0] + n2[0]) * by, p[1] + (n1[1] + n2[1]) * by]
  })
}

/** The outlines of some cells, `x + z * wide` of a grid `cell` metres to a side, straight as they lie. Cells that touch by a corner alone are two shapes. */
export function outlines(cells: ReadonlySet<number>, wide: number, cell: number): readonly Shape[] {
  const next = new Map<number, number[]>(), W = wide + 2, add = (a: number, b: number): void => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]) }
  const has = (x: number, z: number): boolean => x >= 0 && x < wide && z >= 0 && cells.has(z * wide + x)
  for (const c of cells) {
    const x = c % wide, z = Math.floor(c / wide), k = (i: number, j: number): number => j * W + i
    if (!has(x, z - 1)) add(k(x, z), k(x + 1, z))
    if (!has(x + 1, z)) add(k(x + 1, z), k(x + 1, z + 1))
    if (!has(x, z + 1)) add(k(x + 1, z + 1), k(x, z + 1))
    if (!has(x - 1, z)) add(k(x, z + 1), k(x, z))
  }
  const loops: P[][] = []
  while (next.size) {
    const start = next.keys().next().value!, line: number[] = []
    let at = start, came = 0
    do {
      line.push(at)
      const to = next.get(at)!
      // Where four ways meet it turns into its own cell, and never over to the one across.
      const turn = (n: number): number => { const d = n - at, c = came; return d === (c === 1 ? W : c === W ? -1 : c === -1 ? -W : 1) ? 0 : 1 }
      if (to.length > 1) to.sort((p, q) => turn(q) - turn(p))
      const n = to.pop()!
      if (!to.length) next.delete(at)
      came = n - at
      at = n
    } while (at !== start && next.has(at))
    const pts = line.map((k): P => [(k % W) * cell, Math.floor(k / W) * cell])
    loops.push(pts.filter((p, i) => { const a = pts[(i + pts.length - 1) % pts.length]!, b = pts[(i + 1) % pts.length]!; return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]) }))
  }
  const outer = loops.filter((l) => areaOf(l) > 0), holes = loops.filter((l) => areaOf(l) < 0)
  return outer.map((line) => ({ line, holes: holes.filter((h) => { const [p, q] = [h[0]!, h[1]!], m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return inside(m, line) && !outer.some((o) => o !== line && Math.abs(areaOf(o)) < Math.abs(areaOf(line)) && inside(m, o)) }) }))
}
/** The same with round corners, each `by` metres wider all round. */
export const soft = (cells: ReadonlySet<number>, wide: number, cell: number, r: number, by = 0): readonly Shape[] =>
  outlines(cells, wide, cell).map((s) => ({ line: round(by ? wider(s.line, by) : s.line, r), holes: s.holes.map((h) => round(by ? wider(h, -by) : h, r)) }))

/** Water as it lies in the land and not in squares: the outline goes on by short steps, and each corner of it gives way to those beside it, the more the larger the water is. */
export function shores(cells: ReadonlySet<number>, wide: number, cell: number): readonly Shape[] {
  const eased = (line: readonly P[], times: number): P[] => {
    let pts = line.flatMap((p, i) => { const q = line[(i + 1) % line.length]!, n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / STEP)); return Array.from({ length: n }, (_, k): P => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]) })
    for (let t = 0; t < times; t++) pts = pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length]!, b = pts[(i + 1) % pts.length]!; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] })
    return pts
  }
  return outlines(cells, wide, cell).map((s) => {
    const size = Math.abs(areaOf(s.line)) / cell / cell, long = s.line.reduce((n, p, i) => { const q = s.line[(i + 1) % s.line.length]!; return n + Math.hypot(q[0] - p[0], q[1] - p[1]) / cell }, 0)
    // A stream is as long as it is thin: it is made wider first, for what is eased draws in.
    const thin = long > size * 1.3, times = size > 100 ? 60 : thin ? 9 : 5
    return { line: eased(wider(s.line, thin ? 5 : 2), times), holes: s.holes.map((h) => eased(wider(h, -2), 5)) }
  })
}
/** Metres from one corner of a shore to the next. */
const STEP = 12
/** An outline moved out by `by`, whatever way its sides run. */
export const out = (line: readonly P[], by: number): P[] => line.map((p, i) => {
  const a = line[(i + line.length - 1) % line.length]!, b = line[(i + 1) % line.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [p[0] + ((b[1] - a[1]) / l) * by, p[1] - ((b[0] - a[0]) / l) * by]
})
