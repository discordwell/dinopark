import { Cut, cream, gold, ink, paper, PI, red, tile } from '../ink.ts'

export function remains(m: Cut) {
  m.disc('#4c1022', 0, 0.036, 0, 2.18, 1.25, 13, 0.32)
  m.lathe(
    (i, j) => (j ? (i % 3 ? '#ab3034' : '#631929') : '#381221'),
    [
      [0.04, 1.52, 0.78],
      [0.53, 1.48, 0.71],
      [0.78, 1.08, 0.46],
    ],
    8,
  )
  // Torn flank, standing half-ribs and one trailing leg.
  m.beam('#782531', [-1.2, 0.34, 0.09], [-2, 0.27, 0.65], 0.39)
  m.beam(cream, [-2, 0.24, 0.65], [-2.61, 0.13, 0.28], 0.17)
  m.post(paper, -2.63, 0.17, 0.28, 0.21, 0.25, 0.17, 5)
  m.surface = tile.tooth
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.39,
      h = 1.48 - 0.068 * i * i
    m.beam(cream, [x, 0.38, 0.47], [x + 0.08, h - 0.22, 0.53], 0.116)
    m.beam(paper, [x + 0.08, h - 0.22, 0.53], [x + 0.16, h, 0.22], 0.109)
    m.beam(cream, [x + 0.16, h, 0.22], [x + 0.14, h - 0.14, -0.17], 0.09)
  }
  m.surface = tile.enamel
}

export function nest(m: Cut) {
  m.disc('#211420', 0, 0.018, 0, 2.48, 2.02, 11, 0.21)
  for (let i = 0; i < 13; i++) {
    m.at([0, 0, 0], (i * PI * 2) / 13, () => {
      const y = 0.3 + 0.13 * Math.sin(5 * i)
      m.beam('#593128', [-1, 0.17, 1.64], [0.91, y, 1.51], 0.46)
      m.beam(i % 3 ? '#9a612d' : cream, [-0.9, y + 0.19, 1.64], [0.74, y + 0.33, 1.53], 0.134)
      m.tri(i % 2 ? '#37512f' : '#915824', [-0.63, y + 0.22, 1.4], [0.81, y, 1.8], [0.34, y + 0.62, 2.3])
    })
  }
  for (const [x, z] of [
    [-0.45, 0.37],
    [0.33, 0.04],
    [0, -0.6],
  ] as const)
    m.lathe(
      '#f9d596',
      [
        [0.053, 0.23, 0.26, x, z],
        [0.49, 0.38, 0.36, x, z],
        [0.95, 0.18, 0.18, x + 0.07, z],
      ],
      6,
    )
}

// Matching, pull-out saffron power units at the job and in the gear.
export function part(m: Cut) {
  m.box(ink, 0, 0, 0, 0.89, 0.62, 0.46)
  m.box(gold, 0, 0.03, 0.04, 0.79, 0.58, 0.47)
  for (const s of [-1, 1]) {
    m.box(ink, 0.251 * s, 0, 0.04, 0.084, 0.66, 0.51)
    m.box(cream, 0.315 * s, 0, 0.29, 0.035, 0.53, 0.018)
    m.box(red, 0.21 * s, 0.36, 0, 0.11, 0.12, 0.14)
  }
  m.box(ink, 0, 0.43, 0, 0.51, 0.07, 0.11)
}
