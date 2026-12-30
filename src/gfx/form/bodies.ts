/** Which corners of a cut are one place, and which of its triangles hang together, corner on corner: the bodies it is a heap of. By numbers alone, for a cut may have a quarter of a million corners. */

/** Corners this close are one: so many to a metre. */
const WELD = 2048

/** Of each corner, the first one at the same place. */
export function weld(p: Float32Array): Int32Array {
  const n = p.length / 3, same = new Int32Array(n), bits = Math.max(4, Math.ceil(Math.log2(n * 2 + 1))), table = new Int32Array(1 << bits).fill(-1), mask = (1 << bits) - 1, q = new Int32Array(n * 3)
  for (let i = 0; i < n * 3; i++) q[i] = Math.round(p[i]! * WELD)
  for (let i = 0; i < n; i++) {
    const x = q[3 * i]!, y = q[3 * i + 1]!, z = q[3 * i + 2]!
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)
    h = (h ^ (h >>> 15)) & mask
    for (;;) {
      const at = table[h]!
      if (at < 0) { table[h] = i; same[i] = i; break }
      if (q[3 * at] === x && q[3 * at + 1] === y && q[3 * at + 2] === z) { same[i] = at; break }
      h = (h + 1) & mask
    }
  }
  return same
}

/** A triangle with two of its corners in one place has no surface: nothing of it is ever to be seen. */
export const dead = (same: Int32Array, t: number): boolean => same[3 * t] === same[3 * t + 1] || same[3 * t + 1] === same[3 * t + 2] || same[3 * t] === same[3 * t + 2]

/** Of each triangle the number of its body, from 0; -1 for one without surface. And how many bodies there are. */
export function bodiesIn(same: Int32Array): { readonly of: Int32Array; readonly count: number } {
  const n = same.length, up = Int32Array.from(same), of = new Int32Array(n / 3), number = new Int32Array(n).fill(-1)
  const root = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]!]!; i = up[i]! } return i }
  for (let i = 0; i < n; i += 3) {
    if (dead(same, i / 3)) continue
    const a = root(i), b = root(i + 1)
    if (a !== b) up[b] = a
    const c = root(i + 2), d = root(i)
    if (c !== d) up[c] = d
  }
  let count = 0
  for (let t = 0; t < n / 3; t++) {
    if (dead(same, t)) { of[t] = -1; continue }
    const r = root(3 * t)
    if (number[r] === -1) number[r] = count++
    of[t] = number[r]!
  }
  return { of, count }
}
