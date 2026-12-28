/** Squares of the site joined to their neighbours, as lines are laid along them: the walks, the lanes, the river and the tracks (paths.ts, lanes.ts). */
import type { SiteCell } from '../../../contract/ids.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { cellAt, cellX, cellY } from '../../ids.ts'
import { pairKey, SIDES } from './site.ts'

/** Cells joined to their neighbours, and the chains they make between the cells where more or fewer than two meet. */
export class Net {
  readonly joins = new Map<number, Set<number>>()
  constructor(cells: Iterable<number>, joined: (a: number, b: number) => boolean) {
    for (const c of cells) this.joins.set(c, new Set())
    for (const c of this.joins.keys()) for (const { out } of SIDES) {
      const n = cellAt(cellX(c as SiteCell) + out.x, cellY(c as SiteCell) + out.z)
      if (n !== null && this.joins.has(n) && joined(c, n)) this.joins.get(c)!.add(n)
    }
  }
  cut(a: number, b: number): void {
    this.joins.get(a)?.delete(b)
    this.joins.get(b)?.delete(a)
  }
  has(a: number, b: number): boolean {
    return this.joins.get(a)?.has(b) ?? false
  }
  /** Every square of four cells joined all round loses one of its sides, the one `keeps` least: what is joined stays joined. */
  thin(keeps: (a: number, b: number) => number): void {
    for (const c of [...this.joins.keys()].sort((a, b) => a - b)) {
      const [x, y] = [cellX(c as SiteCell), cellY(c as SiteCell)]
      const [e, s, d] = [cellAt(x + 1, y), cellAt(x, y + 1), cellAt(x + 1, y + 1)]
      if (e === null || s === null || d === null) continue
      const sides = [[c, e], [c, s], [e, d], [s, d]] as const
      if (!sides.every(([a, b]) => this.has(a, b))) continue
      const least = sides.reduce((a, b) => (keeps(b[0], b[1]) < keeps(a[0], a[1]) ? b : a))
      this.cut(least[0], least[1])
    }
  }
  /** The squares of each part of it that hangs together. */
  parts(): number[][] {
    const seen = new Set<number>(), out: number[][] = []
    for (const c of this.joins.keys()) {
      if (seen.has(c)) continue
      const part = [c]
      seen.add(c)
      for (let i = 0; i < part.length; i++) for (const n of this.joins.get(part[i]!)!) if (!seen.has(n)) { seen.add(n); part.push(n) }
      out.push(part)
    }
    return out
  }
  chains(ends: (c: number) => boolean): number[][] {
    const out: number[][] = []
    const used = new Set<number>()
    const isEnd = (c: number): boolean => this.joins.get(c)!.size !== 2 || ends(c)
    const follow = (from: number, to: number): void => {
      if (used.has(pairKey(from, to))) return
      const chain = [from, to]
      used.add(pairKey(from, to))
      while (!isEnd(chain[chain.length - 1]!) && chain[chain.length - 1] !== from) {
        const at = chain[chain.length - 1]!
        const next = [...this.joins.get(at)!].find((n) => n !== chain[chain.length - 2])
        if (next === undefined || used.has(pairKey(at, next))) break
        used.add(pairKey(at, next))
        chain.push(next)
      }
      out.push(chain)
    }
    const cells = [...this.joins.keys()].sort((a, b) => a - b)
    for (const c of cells) if (isEnd(c)) for (const n of [...this.joins.get(c)!].sort((a, b) => a - b)) follow(c, n)
    // A ring with no end on it.
    for (const c of cells) for (const n of [...this.joins.get(c)!].sort((a, b) => a - b)) follow(c, n)
    return out
  }
}

/** Points along a line about so many metres apart, its ends among them. */
export function resampled(points: readonly Vec2[], every: number): Vec2[] {
  const out: Vec2[] = [points[0]!]
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i]!, points[i + 1]!]
    const n = Math.max(1, Math.round(distance(a, b) / every))
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })
  }
  return out
}

/** A line whose corners are rounded so many metres before and after each: between them it runs where it ran. */
export function rounded(points: readonly Vec2[], by: number): Vec2[] {
  return points.flatMap((p, i) => {
    const a = points[i - 1], b = points[i + 1]
    if (a === undefined || b === undefined) return [p]
    const toward = (q: Vec2): Vec2 => { const d = distance(p, q), t = Math.min(by, d / 2) / Math.max(1e-6, d); return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t } }
    if (Math.abs((b.x - p.x) * (p.z - a.z) - (b.z - p.z) * (p.x - a.x)) < 1e-6) return [p]
    const [from, to] = [toward(a), toward(b)], along = (t: number): Vec2 => ({ x: (1 - t) * (1 - t) * from.x + 2 * t * (1 - t) * p.x + t * t * to.x, z: (1 - t) * (1 - t) * from.z + 2 * t * (1 - t) * p.z + t * t * to.z })
    return [0, 0.25, 0.5, 0.75, 1].map(along)
  })
}
