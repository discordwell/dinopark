// The gondola's cables between its posts, one out and one home, and the arms that carry them: worked out from the rules'
// own hang (src/core/frontback/line.ts ropeAt), drawn thicker as the view widens so that a line is a line from far off.
import type { Cut, V } from '../ink.ts'

/** A post as the cable passes it: metres on the plan, the cable's height, and the way the arms turn. */
export interface HungAt { readonly x: number; readonly z: number; readonly y: number }

/** The way a cable runs past the post between two others: along the middle of the two ways, so that both cables keep their distance. */
export function wayPast(before: HungAt | null, at: HungAt, after: HungAt | null): number {
  const way = (a: HungAt, b: HungAt): [number, number] => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l] }
  const [a, b] = [before ? way(before, at) : null, after ? way(at, after) : null]
  const v = a && b ? [a[0] + b[0], a[1] + b[1]] : a ?? b ?? [0, 1]
  // Doubling back: across the way it came.
  if (Math.hypot(v[0]!, v[1]!) < 0.05) return Math.atan2(a![1], -a![0])
  return Math.atan2(v[0]!, v[1]!)
}

/** A cable through these places, one after another. */
export function run(m: Cut, ink: string, wide: number, places: readonly V[]): void {
  for (let i = 1; i < places.length; i++) m.beam(ink, places[i - 1]!, places[i]!, wide)
}
/** One span of one cable: from post to post, `high` metres over the ground at each share of the way. */
export function span(m: Cut, ink: string, wide: number, a: V, b: V, high: (t: number) => number, pieces = 9): void {
  let p: V = [a[0], high(0), a[2]]
  for (let i = 1; i <= pieces; i++) {
    const t = i / pieces, q: V = [a[0] + (b[0] - a[0]) * t, high(t), a[2] + (b[2] - a[2]) * t]
    m.beam(ink, p, q, wide)
    p = q
  }
}
