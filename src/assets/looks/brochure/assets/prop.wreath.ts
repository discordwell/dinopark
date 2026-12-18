import { Cut, arc, define, instance, gold, paper, ink, green, lettering, tile, type V } from '../kit.ts'
import { readName, round } from '../signs.ts'

// A florist's easel, turned towards the walk. A black bow below a ring
// of daisies. The name is pinned to the ribbon, low among the stems.
export default define('prop.wreath', (press, variant) => {
  const name = readName(Math.abs(variant))
  const m = new Cut(press)
  // Two votives in ruby glass beside the easel.
  for (const [x, h] of [
    [-0.49, 0.18],
    [-0.27, 0.27],
  ] as const) {
    m.post('#8d273b', x, h / 2, 0.34, 0.09, h, 0.1, 7)
    m.disc(paper, x, h + 0.002, 0.34, 0.077, 0.077, 7)
    m.tri(gold, [x - 0.037, h + 0.004, 0.34], [x + 0.034, h + 0.004, 0.34], [x + 0.02, h + 0.115, 0.34])
  }
  const wood = '#99522e'
  for (const s of [-1, 1]) m.beam(wood, [s * 0.36, 0.016, 0.23], [0, 1.46, -0.16], 0.065)
  m.beam(wood, [0, 0.015, -0.44], [0, 1.36, -0.12], 0.063)
  m.at(
    [0, 1.05, 0],
    0,
    () => {
      for (let i = 0; i < 20; i++) {
        const p = (j: number, r: number, z: number): V => {
          const [x, y] = arc(j, 20)
          return [r * x, r * y, z]
        }
        m.quad('#084c3c', p(i, 0.31, 0), p(i, 0.55, 0), p(i + 1, 0.55, 0), p(i + 1, 0.31, 0))
        m.tri(i % 2 ? '#70b43d' : green, p(i, 0.32, 0.01), p(i, 0.61, 0.02), p(i + 1.7, 0.67, 0.07))
        m.tri(green, p(i, 0.56, 0.02), p(i, 0.34, 0.03), p(i + 1.8, 0.27, 0.045))
        if (i % 2 === 0) {
          const [x, y] = p(i + 0.14 * Math.sin(i), 0.435 + 0.044 * Math.sin(i * 2), 0)
          for (let j = 0; j < 5; j++) {
            const [a, b] = arc(j, 5)
            round(
              m,
              i === 6 || i === 14 ? '#ff956f' : paper,
              x + a * 0.075,
              y + b * 0.075,
              0.082,
              0.067,
              0.067,
              5,
            )
          }
          round(m, gold, x, y, 0.095, 0.061, 0.061, 6)
        }
      }
      for (const s of [-1, 1]) {
        m.tri('#19182a', [0, -0.45, 0.14], [s * 0.31, -0.31, 0.14], [s * 0.32, -0.57, 0.14])
        m.quad(
          '#19182a',
          [0, -0.46, 0.13],
          [s * 0.14, -0.42, 0.13],
          [s * 0.43, -1.0, 0.13],
          [s * 0.21, -0.93, 0.13],
        )
      }
      m.box(ink, 0, -0.48, 0.15, 0.139, 0.14, 0.052)
      const w = Math.min(1.36, 0.195 * name.length + 0.18)
      m.at(
        [0.044, -0.677, 0.204],
        0,
        () => {
          m.box(wood, 0, 0, 0, w, 0.27, 0.034)
          m.panel(paper, 0, 0.015, 0.02, w, 0.26)
          m.surface = tile.lit
          lettering(m, name, 0, 0.013, 0.03, w - 0.12, 0.193, ink)
          round(m, gold, 0, 0.129, 0.04, 0.033, 0.033, 7)
        },
        1,
        -0.089,
      )
    },
    1,
    0,
    -0.28,
  )
  m.shadowShape((c) => {
    c.panel(ink, 0, 1, 0, 1, 1.17)
    for (const s of [-1, 1]) c.beam(ink, [s * 0.36, 0.016, 0.23], [0, 1.46, -0.16], 0.051)
  })
  return instance(m.finish())
})
