import { type Cut, type V, PI, tile, gold } from './ink.ts'
import { flat } from './terrain.ts'
import { tyre } from './works.ts'

const clay = '#ac6338',
  rut = '#713c2c',
  lip = '#d78b4c'

// Both tracks continue round a bend. Sample each strip on the same
// sections so the step between the mud and its lip never shows grass.
function ribbon(m: Cut, bend: boolean, length: number) {
  const n = bend ? 6 : 1
  function point(x: number, t: number, y: number): V {
    if (!bend) return [x, y, -12 + length * t]
    const angle = (PI * t) / 2
    return [12 - (12 - x) * Math.cos(angle), y, -12 + (12 - x) * Math.sin(angle)]
  }
  function strip(colour: string, lo: number, hi: number, y: number, a = 0, b = n) {
    for (let i = a; i < b; i++)
      m.quad(
        colour,
        point(lo, (i + 1) / n, y),
        point(hi, (i + 1) / n, y),
        point(hi, i / n, y),
        point(lo, i / n, y),
      )
  }
  m.surface = tile.kerb
  strip(clay, -3.39, 3.39, 0)
  for (const s of [-1, 1]) {
    strip(tyre, 3.39 * s, 4 * s, 0)
    strip(lip, 1.32 * s, 2.06 * s, 0.002)
    strip(rut, 0.94 * s, 1.83 * s, 0.004)
    for (let j = 0; j < 6; j += 2) {
      const t = j / 6
      m.quad(
        gold,
        point(3.4 * s, t, 0.004),
        point(4 * s, t, 0.004),
        point(4 * s, t + 0.183, 0.004),
        point(3.4 * s, t + 0.183, 0.004),
      )
    }
    if (m.night) {
      // The raised edge of a pressed tread. Keep the rubber under the
      // public path at crossings and the wash parallel to the wheel.
      for (let j = 0; j < length; j++) {
        const t = j / length
        m.quad(
          '#4e342c',
          point(1 * s, t, 0.006),
          point(1.7 * s, t + 0.23 / length, 0.006),
          point(1.7 * s, t + 0.39 / length, 0.006),
          point(1 * s, t + 0.16 / length, 0.006),
        )
      }
    }
  }
}

export function lane(m: Cut, mask: number) {
  if (mask === 5) return ribbon(m, false, 24)
  if (mask === 3) return ribbon(m, true, 18)
  m.surface = tile.kerb
  flat(m, clay, 0, 0, 0, 8, 8)
  for (let i = 0; i < 4; i++)
    m.at([0, 0, 0], (-i * PI) / 2, () => {
      if (mask & (1 << i)) ribbon(m, false, 8)
      else {
        flat(m, tyre, 0, 0.002, -3.7, 8, 0.6)
        for (const x of [-2.67, 0, 2.67]) flat(m, gold, x, 0.004, -3.7, 1.44, 0.6)
      }
    })
  // Long through marks and two shorter pairs, smudged into the turn.
  if (mask === 7 || mask === 15)
    for (const s of [-1, 1]) {
      flat(m, rut, s * 1.39, 0.003, 0, 0.89, 8)
      for (const d of mask === 7 ? [1] : [-1, 1]) flat(m, rut, d * 2.68, 0.004, s * 1.39, 2.64, 0.89)
    }
  if (mask === 1) for (const s of [-1, 1]) flat(m, rut, s * 1.39, 0.004, -1, 0.89, 6)
}
