import { Cut, define, instance, tile } from '../kit.ts'
import { STILE, stileHigh } from '../../../../core/breach/stiles.ts'

/**
 * 354: the keepers' stile over a pen's fence, its board's middle over the fence line, +Z the way out of the pen. The lower of its two feet is on Y 0, for the ground on either side lies as it does.
 * Variant: a hundred times the steps on the pen's side, and the steps outside.
 */
const timber = '#8d6a42', dark = '#5d432a', pale = '#d9cda6', iron = '#33393c'

export default define('prop.stile', (press, variant) => {
  const m = new Cut(press), { step, board, half } = STILE, within = variant > 100 ? Math.floor(variant / 100) : 10, without = variant > 100 ? variant % 100 : 10
  m.surface = tile.leaflet
  m.at([0, stileHigh(within, without), 0], 0, () => {
    m.box(timber, 0, -0.03, 0, 2 * half, 0.06, 2 * board)
    for (const z of [-0.36, 0, 0.36]) m.box(dark, 0, 0.002, z, 2 * half, 0.004, 0.02)
    for (const [n, s] of [[within, -1], [without, 1]] as const) {
      for (let k = 1; k <= n; k++) {
        const y = -k * step, z = s * (board + (k - 0.5) * step)
        m.box(k % 2 ? timber : '#997548', 0, y - 0.025, z, 2 * half, 0.05, step + 0.05)
        // The edge of each tread painted, as every step the keepers use in the dark is.
        m.box(pale, 0, y - 0.022, z + (s * step) / 2, 2 * half - 0.12, 0.05, 0.035)
      }
      const foot: [number, number] = [-n * step, s * (board + n * step)]
      for (const x of [-half, half]) {
        m.beam(dark, [x, -0.12, s * board], [x, foot[0] - 0.08, foot[1]], 0.16, 0.05)
        // A rail to hold, and its posts.
        m.beam(timber, [x, 0.95, s * board], [x, foot[0] + 0.95, foot[1]], 0.07, 0.07)
        for (let k = 0; k <= 2; k++) { const u = k / 2, y = foot[0] * u, z = s * board + (foot[1] - s * board) * u; m.box(iron, x, y + 0.42, z, 0.06, 1.06, 0.06) }
        m.box(iron, x, (foot[0] - 0.2) / 2, s * (board + 0.02), 0.09, -foot[0] + 0.2, 0.09)
        // Boarded up under the flight to the ground, as it is for whoever walks at it there: one saw under it and was held by nothing (2027-01-02). Three boards to a side, the nearer the foot the lower, from either side of them.
        for (const [u0, u1] of [[0, 0.34], [0.34, 0.67], [0.67, 0.97]] as const) {
          const at = (u: number): [number, number] => [foot[0] * u - 0.1, s * board + (foot[1] - s * board) * u], [a, b] = [at(u0), at(u1)], low = foot[0] - 0.24
          m.tri(dark, [x, a[0], a[1]], [x, b[0], b[1]], [x, low, b[1]])
          m.tri(dark, [x, b[0], b[1]], [x, a[0], a[1]], [x, low, b[1]])
          m.tri(u0 === 0.34 ? timber : dark, [x, a[0], a[1]], [x, low, b[1]], [x, low, a[1]])
          m.tri(u0 === 0.34 ? timber : dark, [x, low, b[1]], [x, a[0], a[1]], [x, low, a[1]])
        }
      }
    }
    for (const x of [-half, half]) m.box(timber, x, 0.95, 0, 0.07, 0.07, 2 * board)
  })
  return instance(m.finish(false), {})
})
