import { Cut, type V, define, instance, paper, cream, gold, ink, sea, blue, mint, flat } from '../kit.ts'

// Keep the damage within one cell of the perimeter. The uprights and
// stringers bow outwards, away from the tracks. Both end seams are intact.
export default define('prop.repair', (press, variant) => {
  const m = new Cut(press)
  const wall = variant === 2
  const height = wall ? 4.38 : variant === 1 ? 3.78 : 2.9

  // A pair of prints across the scuffed bank, in the pen's own red earth.
  m.disc('#c07a42', 0, 0.08, 0, 8.6, 5.7, 16, 0.21)
  m.disc('#e9a85d', 0.28, 0.09, 0.38, 7.9, 5.1, 14, 0.26)
  for (const s of [-1, 1]) {
    m.at([1.34 * s, 0.1, s * 2.53], s * 0.2, () => {
      m.disc('#91472b', 0, 0, 0, 1.12, 1.46, 8, 0.16)
      for (const i of [-1, 0, 1])
        m.tri(
          '#91472b',
          [i * 0.66 - 0.47, 0.01, 0.28],
          [i * 0.66 + 0.47, 0.01, 0.28],
          [i * 1.58, 0.01, i ? 2.03 : 2.6],
        )
    })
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
      const bend: V = [s * 6.41, height - 0.67 + s * 0.42, 1.58]
      m.beam(paper, [s * 7, 0.26, 0], bend, 0.51)
      for (const i of [0, 1, 2]) {
        const rail = i === 2
        const a: V = [edge, rail ? height - 0.28 : 0.78 + i * 0.82, 0]
        const b: V = [bend[0], rail ? bend[1] - 0.17 : 0.65 + i * 0.64, bend[2]]
        const c: V = [s * (3.27 + 0.39 * i), 0.24 + i * (s > 0 ? 0.51 : 0.11), 3.37 + 0.56 * i]
        for (const [u, v] of [
          [a, b],
          [b, c],
        ] as const)
          m.beam(rail ? (variant === 1 ? gold : sea) : ink, u, v, rail ? 0.46 : 0.112)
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
    m.at([0.47, 0.36, 4.45], -0.48, () => {
      m.box(paper, 0, 0, 0, 3.9, 0.48, 0.52)
      m.box(gold, 1.73, 0, 0, 0.29, 0.53, 0.57)
      m.box(sea, 1.94, 0, 0, 0.17, 0.53, 0.57)
      m.beam(ink, [-1.76, 0.1, 0], [-3.1, 0.05, -0.69], 0.102)
    })
  }
  // Fresh lengths on trestles and a mallet left across them.
  m.at([wall ? -4.3 : -7, 0.12, wall ? -4.96 : -3.9], -0.14, () => {
    for (const x of [-2, 2]) {
      for (const s of [-1, 1]) m.beam(ink, [x, 0, s * 1.27], [x, 1.73, 0], 0.32)
      m.box('#a25b34', x, 1.28, 0, 0.48, 0.45, 2.36)
    }
    for (let i = -1; i <= 1; i++) m.box(i === 0 ? gold : paper, 0, 1.76, i * 0.63, 7.9, 0.47, 0.56)
    m.at([0.45, 2.27, 0.06], 0.43, () => {
      m.box('#a25b34', 0, 0, 0, 0.26, 0.26, 2.45)
      m.box(ink, 0, 0, -1.02, 1.38, 0.56, 0.63)
      m.box(blue, 0.7, 0, -1.02, 0.19, 0.61, 0.67)
    })
  })
  m.shadowShape((c) => {
    for (const s of [-1, 1])
      c.quad(
        ink,
        [s * 12, 0, 0],
        [s * 12, height, 0],
        [s * 4, 0.9, wall ? 0.6 : 4],
        [s * 4, 0, wall ? 0.6 : 4],
      )
    flat(c, ink, wall ? -4.3 : -7, 1.8, wall ? -4.96 : -3.9, 8, 2)
  })
  return instance(m.finish())
})
