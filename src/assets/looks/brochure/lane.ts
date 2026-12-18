import { type Cut, type V, PI, tile, gold } from './ink.ts'
import { flat } from './terrain.ts'
import { tyre } from './works.ts'

const clay = '#ae6237',
  rut = '#653427',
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
  function strip(colour: string, lo: number, hi: number, y: number) {
    for (let i = 0; i < n; i++)
      m.quad(
        colour,
        point(lo, (i + 1) / n, y),
        point(hi, (i + 1) / n, y),
        point(hi, i / n, y),
        point(lo, i / n, y),
      )
  }
  m.surface = tile.track
  strip(clay, -0.79, 0.79, 0)
  for (const s of [-1, 1]) {
    m.surface = tile.track
    strip(rut, 0.79 * s, 1.91 * s, 0)
    strip(lip, 1.91 * s, 2.22 * s, 0)
    strip(clay, 2.22 * s, 3.14 * s, 0)
    m.surface = tile.kerb
    // Alternate whole faces. A second skin on top of the kerb flickers
    // away at the full island's depth precision.
    const blocks = bend || length === 24 ? 6 : 2
    for (let j = 0; j < blocks; j++) {
      const t = j / blocks,
        next = (j + 1) / blocks
      m.quad(
        j % 2 ? tyre : gold,
        point(3.14 * s, t, 0),
        point(4 * s, t, 0),
        point(4 * s, next, 0),
        point(3.14 * s, next, 0),
      )
    }
    m.surface = tile.track
    // A pair of bites out of each rut breaks the hard edge of the mud
    // without laying a repeating gravel texture over the island.
    for (const t of s > 0 ? [0.29, 0.36] : [0.76, 0.83]) {
      m.tri(
        rut,
        point(1.9 * s, t, 0.004),
        point(2.52 * s, t + 0.4 / length, 0.004),
        point(1.9 * s, t + 0.62 / length, 0.004),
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
  m.surface = tile.track
  flat(m, clay, 0, 0, 0, 8, 8)
  for (let i = 0; i < 4; i++)
    m.at([0, 0, 0], (-i * PI) / 2, () => {
      if (mask & (1 << i)) ribbon(m, false, 8)
      else {
        m.surface = tile.kerb
        flat(m, tyre, 0, 0.002, -3.57, 8, 0.86)
        for (const x of [-2.67, 0, 2.67]) flat(m, gold, x, 0.004, -3.57, 1.44, 0.86)
      }
    })
  // Long through marks and two shorter pairs, smudged into the turn.
  m.surface = tile.track
  if (mask === 7 || mask === 15)
    for (const s of [-1, 1]) {
      flat(m, rut, s * 1.35, 0.003, 0, 1.12, 8)
      for (const d of mask === 7 ? [1] : [-1, 1]) flat(m, rut, d * 2.68, 0.004, s * 1.35, 2.64, 1.12)
    }
  if (mask === 1) for (const s of [-1, 1]) flat(m, rut, s * 1.35, 0.004, -1, 1.12, 6)
}

// Only in the cell shared with a public walk. The path covers the
// ruts by a centimetre. Clay knocked off the tyres lies above both.
export function crossing(m: Cut) {
  m.surface = tile.track
  for (const s of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      const z = i * 0.75 - 11.625
      const x = 1.35 * s + 0.13 * Math.cos(z * 0.81)
      const w = 0.57 + 0.09 * Math.cos(i * 3)
      m.quad(
        i % 4 ? rut : clay,
        [x - w, 0.016, z - 0.24],
        [x + w, 0.016, z - 0.1],
        [x + w, 0.016, z + 0.31],
        [x - w, 0.016, z + 0.18],
      )
      if (i % 3 === 0 && Math.abs(z) < 4) m.disc(clay, x + s * 0.81, 0.016, z + 0.04, 0.18, 0.23, 5, 0.3)
    }
  }
}
