/** day-3, 2026-12-25: the stables bought "because people will RIDE dinosaurs", 17 riders on their board, and nobody seen on the loop. */
import { expect, it } from 'vitest'
import { roundsApart } from './herds.ts'

it('has somebody out on the loop at every moment, however many are under saddle, and two of three', () => {
  for (let n = 1; n <= 7; n++) {
    const apart = roundsApart(n)
    let least = n
    for (let t = 0; t < apart * 3; t += 0.01) least = Math.min(least, Array.from({ length: n }, (_, i) => (t + (apart * i) / n) % apart).filter((at) => at < 1).length)
    expect(least, `${n} under saddle`).toBeGreaterThanOrEqual(n < 3 ? 1 : 2)
  }
})
