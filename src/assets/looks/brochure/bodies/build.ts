/** Lean to stout (notes/design/11 section 4): the same skeleton with less or more on it. Metres, before any joint is known. */
import type { Look as Traits } from '../../../../core/data/genes.ts'
import type { Cut, V } from '../ink.ts'
import { ease } from '../motion.ts'

/** How wide the barrel is at each step, of the usual one's. */
const GIRTH = [0.74, 0.88, 1, 1.15, 1.32] as const
export const girthOf = (t: Traits | undefined): number => GIRTH[(t?.build ?? 0) + 2] ?? 1

/** The barrel: wider, a little higher, and a belly that hangs. `from` and `to`, where given, are where it stops being barrel. */
export function fillTrunk(m: Cut, girth: number, mid = 0, from = Infinity, to = Infinity): void {
  if (girth === 1) return
  m.reshape(([x, y, z]): V => {
    const k = 1 + (girth - 1) * (1 - 0.8 * ease((z - from) / (to - from || 1)))
    return [x * k, mid + (y - mid) * (1 + (k - 1) * (y > mid ? 0.3 : 0.62)), z]
  })
}
/** A neck or a tail: as wide as the barrel where it leaves it, its own at its end, `reach` metres off along `axis`. */
export function fillLimb(m: Cut, girth: number, reach: number, axis: 1 | 2 = 2): void {
  if (girth === 1) return
  m.reshape((p): V => {
    const k = 1 + (girth - 1) * 0.8 * (1 - ease(p[axis] / reach))
    return axis === 2 ? [p[0] * k, p[1] * (1 + (k - 1) * 0.5), p[2]] : [p[0] * k, p[1], p[2] * k]
  })
}
/** Legs stand wider apart under a stout one and are a little thicker. */
export const legWide = (girth: number): number => 1 + (girth - 1) * 0.6
export const legApart = (girth: number): number => 1 + (girth - 1) * 0.55
