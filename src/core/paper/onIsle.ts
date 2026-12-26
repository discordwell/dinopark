/**
 * Where a place on one of the night's roads lies on the island's printed sheet (152: "it said I was at the side road when I was 150 m west of it"). A road out there is a
 * fifth of what it is on the sheet and its arms part once, where the printed ones part each at a corner of its own; so the ground up to its fork goes on what the printed
 * ways have in common, and each arm on the rest of its own. A place off the road lies off the printed one, on the same hand; between two arms it lies between them. It never
 * jumps: near places on the ground lie near each other on the sheet. Pure; metres of the island in and out.
 */
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { metresOf, offLine, pointAlong } from '../journey/roadLine.ts'

export interface OnIsle {
  readonly at: Vec2
  /** How much further round the sheet's road runs there than the ground's, radians, the way angles grow from east to south. */
  readonly turn: number
  /** Sheet metres for one of the ground's, over the whole of the way he is on. */
  readonly scale: number
  /** How far apart on the sheet the arms are that he stands between, metres: nothing on a road or before its fork. */
  readonly between: number
}

/** A place every few metres of an arm: on the ground, on the sheet, and by how much the one's heading is off the other's (cosine and sine). */
interface Step { readonly on: Vec2; readonly at: Vec2; readonly c: number; readonly s: number }
interface Arm { readonly steps: readonly Step[]; readonly scale: number }

/** One reads a road's direction over some way before and behind, not off the metre under one's feet. */
const LOOKS = 14

/** How far the ways run together from their first point, metres. */
export function together(ways: readonly (readonly Vec2[])[]): number {
  const first = ways[0]!
  let i = 1
  while (ways.every((w) => i < w.length && i < first.length && distance(w[i]!, first[i]!) < 0.5)) i++
  return metresOf(first.slice(0, i))
}

/** The arms of a road (`lines`, each from the gate he comes out of; `fork`, where they part) laid on the sheet's own `ways` between the same gates. */
export function armsOnIsle(lines: readonly (readonly Vec2[])[], fork: Vec2 | null, ways: readonly (readonly Vec2[])[]): readonly Arm[] {
  const shared = fork === null ? 0 : together(ways)
  return lines.map((line, i) => {
    const way = ways[i]!, long = metresOf(line), far = metresOf(way), parts = fork === null ? 0 : offLine(line, fork).along
    const onSheet = (m: number): number => (m < parts ? (m / parts) * shared : shared + ((m - parts) / Math.max(1, long - parts)) * (far - shared))
    const heading = (l: readonly Vec2[], a: number, b: number): number => { const [p, q] = [pointAlong(l, a).at, pointAlong(l, b).at]; return exact.atan2(q.z - p.z, q.x - p.x) }
    const n = Math.max(1, Math.round(long / 4))
    const steps = Array.from({ length: n + 1 }, (_, k): Step => {
      const m = (long * k) / n, [a, b] = [Math.max(0, m - LOOKS), Math.min(long, m + LOOKS)], turn = heading(way, onSheet(a), onSheet(b)) - heading(line, a, b)
      return { on: pointAlong(line, m).at, at: pointAlong(way, onSheet(m)).at, c: exact.cos(turn), s: exact.sin(turn) }
    })
    return { steps, scale: far / Math.max(1, long) }
  })
}

const weight = (d: number): number => 1 / exact.square(d * d + 1)

/** Where `p` lies on the sheet, by every step of the arms, the near ones by far the most. */
export function placeOnIsle(arms: readonly Arm[], p: Vec2): OnIsle {
  const each = arms.map(({ steps, scale }) => {
    let w = 0, x = 0, z = 0, c = 0, s = 0, near = Infinity
    for (const t of steps) {
      const dx = p.x - t.on.x, dz = p.z - t.on.z, d = exact.hypot2(dx, dz), v = weight(d)
      near = Math.min(near, d); w += v; c += v * t.c; s += v * t.s
      x += v * (t.at.x + dx * t.c - dz * t.s); z += v * (t.at.z + dx * t.s + dz * t.c)
    }
    return { x: x / w, z: z / w, c: c / w, s: s / w, scale, v: weight(near) }
  })
  const all = each.reduce((n, a) => n + a.v, 0), mean = (of: (a: (typeof each)[number]) => number): number => each.reduce((n, a) => n + of(a) * a.v, 0) / all
  const at = { x: mean((a) => a.x), z: mean((a) => a.z) }
  return { at, turn: exact.atan2(mean((a) => a.s), mean((a) => a.c)), scale: mean((a) => a.scale), between: Math.sqrt(mean((a) => exact.square(a.x - at.x) + exact.square(a.z - at.z))) }
}
