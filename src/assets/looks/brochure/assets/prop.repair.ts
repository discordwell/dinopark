import { impression } from '../tracks.ts'
import { stripes } from '../works.ts'
import { Cut, type V, define, instance, paper, cream, gold, ink, sea, blue, mint, flat } from '../kit.ts'

// Keep the damage within one cell of the perimeter. The uprights and
// stringers bow outwards, away from the tracks. Both end seams are intact.
export default define('prop.repair', (press, variant) => {
  const m = new Cut(press)
  const crew = variant >= 3 && variant < 6
  if (crew) variant -= 3
  const wall = variant === 2
  const height = wall ? 4.38 : variant === 1 ? 3.78 : 2.9

  // One long stride across the scuffed bank, in the pen's own red earth.
  m.disc('#b35732', 0, 0.08, 0, 10.4, 6.1, 16, 0.12)
  m.disc('#e1894b', 0.28, 0.09, 0.38, 9.3, 5.56, 14, 0.15)
  impression(m, -0.78, 0.16, 1.79, 0.2, 3.2)
  for (const s of [-1, 1]) {
    if (wall) {
      // Broken coping, water visible through the stones.
      flat(m, sea, s * 7.69, 0.105, -2.28, 8.61, 3.34)
      flat(m, blue, s * 7.69, 0.12, -2.28, 8.61, 2.26)
      flat(m, mint, s * 7.69, 0.13, -2.3, 4, 0.24)
      for (const [x, h, w, z] of [
        [10, 3.86, 4, 0],
        [7.15, 2.68, 1.7, 0.34],
        [5.18, 1.14, 2.2, 0.61],
      ] as const) {
        m.box(cream, s * x, h * 0.5, z, w, h, 1.18)
        m.box(sea, s * x, 0.41, z, w, 0.82, 1.57)
        m.box(gold, s * x, h, z, w, 0.25, 1.34)
        m.box(blue, s * x, h + 0.25, z, w, 0.29, 1.52)
      }
      // Spall in the white facing. The two fallen courses have taken
      // their turquoise trim down with them.
      m.tri(ink, [s * 9.6, 3.86, 0.61], [s * 9.1, 3.86, 0.61], [s * 8.7, 2.41, 0.61])
      m.tri(ink, [s * 8.7, 2.75, 0.61], [s * 8.85, 2.53, 0.61], [s * 8, 1.76, 0.61])
      for (const [x, z, angle] of [
        [6, 2, 0.89],
        [4, 3, -0.56],
        [4.2, -2, 0.27],
      ] as const)
        m.at(
          [s * x, 0.64, z],
          s * angle,
          () => {
            m.box(paper, 0, 0, 0, 2.12, 0.86, 1.16)
            if (x === 6) m.box(sea, 0, 0.48, 0, 2.14, 0.26, 1.19)
          },
          1,
          0.18,
        )
    } else {
      const edge = 11.68 * s
      m.box(paper, edge, height / 2, 0, 0.54, height, 0.55)
      m.box(gold, edge, height - 0.21, 0, 0.57, 0.32, 0.57)
      const bend: V = [s * 8.94, height - 0.72 + s * 0.53, 1.94]
      m.beam(paper, [s * 8, 0.34, 0], bend, 0.64)
      for (const i of [0, 1, 2]) {
        const rail = i === 2
        const a: V = [edge, rail ? height - 0.28 : 0.78 + i * 0.82, 0]
        const b: V = [bend[0], rail ? bend[1] - 0.17 : 0.65 + i * 0.64, bend[2]]
        const c: V = [s * (6.13 + 0.52 * i), 0.32 + i * (s > 0 ? 0.69 : 0.21), 5.07 + 0.61 * i]
        for (const [u, v] of [
          [a, b],
          [b, c],
        ] as const)
          m.beam(rail ? (variant === 1 ? gold : sea) : ink, u, v, rail ? 0.64 : 0.15)
        m.tri(
          paper,
          [c[0], c[1] - 0.21, c[2]],
          [c[0], c[1] + 0.24, c[2]],
          [c[0] - s * 0.86, c[1] - 0.1, c[2] + 0.39],
        )
      }
    }
  }
  if (!wall) {
    // One toppled upright and the end of a pulled wire.
    m.at([5.04, 0.36, 4.7], -0.87, () => {
      m.box(paper, 0, 0, 0, 3.9, 0.48, 0.52)
      m.box(gold, 1.73, 0, 0, 0.29, 0.53, 0.57)
      m.box(sea, 1.94, 0, 0, 0.17, 0.53, 0.57)
      m.beam(ink, [-1.76, 0.1, 0], [-3.1, 0.05, -0.69], 0.102)
    })
  }
  // Keep the centre open. Tie short warning stripes to the surviving
  // posts instead of putting a fresh fence across the tracks.
  if (crew) {
    for (const s of [-1, 1])
      m.at([s * 10, height - 0.85, 0.86], -s * 0.34, () => {
        m.box(ink, 0, 0, 0, 3.36, 1.36, 0.28)
        stripes(m, 0, 0, 0.16, 3.22, 1.06, 2)
      }, 1, s * 0.16, -0.48)
  }
  m.shadowShape((c) => {
    for (const s of [-1, 1])
      c.quad(
        ink,
        [s * 12, 0, 0],
        [s * 12, height, 0],
        [s * 7, 0.9, wall ? 0.6 : 6],
        [s * 7, 0, wall ? 0.6 : 6],
      )
  })
  return instance(m.finish())
})
