// Ways drawn on the island's ground: a ribbon along a line, the riders' path, a road's rounded corners. The island itself: isle.ts.
import type { AssetInstance } from '../../../../contract/assets.ts'
import { lookStock } from '../press.ts'
import { Cut, instance, paper, type V } from '../ink.ts'

export type Line = readonly (readonly [number, number])[]

/** A ribbon along a line: bands from `edges[0]` to the last, each in its ink. */
export function ribbon(m: Cut, line: Line, edges: readonly number[], inks: readonly string[], y: number) {
  const n = line.length
  const side = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(n - 1, i + 1)]!
    const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]
    const norm = (d: number[]): [number, number] => { const l = Math.hypot(d[0]!, d[1]!) || 1; return [d[1]! / l, -d[0]! / l] }
    const p0 = norm(i ? u : v), p1 = norm(i < n - 1 ? v : u)
    const k = 1 / Math.max(0.3, 1 + p0[0] * p1[0] + p0[1] * p1[1])
    return [(p0[0] + p1[0]) * k, (p0[1] + p1[1]) * k] as const
  })
  for (let i = 1; i < n; i++) for (let j = 1; j < edges.length; j++) {
    const at = (k: number, e: number): V => [line[k]![0] + side[k]![0] * e, y, line[k]![1] + side[k]![1] * e]
    m.quad(inks[j - 1]!, at(i - 1, edges[j - 1]!), at(i - 1, edges[j]!), at(i, edges[j]!), at(i, edges[j - 1]!))
  }
}

/** The riders' way: worn earth between two lines of white stones, turning as a horse turns. In the site's metres. */
export function bridlePath(line: Line): AssetInstance {
  const m = new Cut(lookStock('builder'))
  const way = rounded(line, 11)
  ribbon(m, way, [-5.4, -4.4, -1.6, 1.6, 4.4, 5.4], ['#8d5a2c', '#c78b4c', '#b87a3f', '#c78b4c', '#8d5a2c'], 0.13)
  let left = 5
  for (let i = 1; i < way.length; i++) {
    const [ax, az] = way[i - 1]!, [bx, bz] = way[i]!, l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l
    for (; left < l; left += 7.5) for (const s of [-1, 1]) m.box(paper, ax + ux * left + uz * 6.1 * s, 0.5, az + uz * left - ux * 6.1 * s, 1.1, 1, 1.1)
    left -= l
  }
  return instance(m.finish(false))
}

/** A line with its corners rounded, so a road turns as a road does. */
export function rounded(line: Line, r = 46): Line {
  const out: (readonly [number, number])[] = [line[0]!]
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i]!, a = line[i - 1]!, b = line[i + 1]!
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1])
    const ka = Math.min(r, la / 2) / la, kb = Math.min(r, lb / 2) / lb
    const s = [p[0] + (a[0] - p[0]) * ka, p[1] + (a[1] - p[1]) * ka] as const, e = [p[0] + (b[0] - p[0]) * kb, p[1] + (b[1] - p[1]) * kb] as const
    for (let k = 0; k <= 5; k++) {
      const t = k / 5
      out.push([(1 - t) ** 2 * s[0] + 2 * t * (1 - t) * p[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * p[1] + t * t * e[1]])
    }
  }
  out.push(line[line.length - 1]!)
  return out
}
