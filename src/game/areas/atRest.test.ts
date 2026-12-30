/** The camera was still gliding, the card moved with it, and a click on its tab opened Lola (e 19 of the fourth jobs, 2026-12-30). */
import { expect, it } from 'vitest'
import { atRest } from './atRest.ts'

interface View { readonly x: number; readonly z: number; readonly half: number }
/** The page as the island is seen on it: from the south-west and above, by a view so many metres high. */
const seenBy = (v: View) => (x: number, z: number): { x: number; y: number } => { const k = 800 / (2 * v.half), a = x - v.x, b = z - v.z; return { x: 640 + (a - b) * 0.707 * k, y: 400 + (a + b) * 0.408 * k } }
const between = (a: View, b: View, t: number): View => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, half: a.half + (b.half - a.half) * t })

it('has the same place for the card of a pen all through the glide, and that is where the pen comes to rest', () => {
  const from: View = { x: 900, z: 300, half: 700 }, to: View = { x: 410, z: 520, half: 180 }, pen = [[400, 500], [496, 596]] as const
  const box = (v: View) => { const [a, b] = pen.map(([x, z]) => seenBy(v)(x, z)); return { left: Math.min(a!.x, b!.x), right: Math.max(a!.x, b!.x), top: a!.y - 40, bottom: b!.y } }
  const rests = box(to)
  for (const t of [0, 0.2, 0.55, 0.9, 1]) {
    const v = between(from, to, t), at = atRest(box(v), v, to, seenBy(v), 40)
    for (const side of ['left', 'right', 'top', 'bottom'] as const) expect(at[side], `${side} at ${t}`).toBeCloseTo(rests[side], 6)
  }
  expect(box(from).top).not.toBeCloseTo(rests.top, 0)
})
