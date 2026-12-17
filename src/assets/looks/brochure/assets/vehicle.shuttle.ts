import { Cut, PI, badge, blue, course, cracks, define, flat, glass, gold, ink, instance, mint, paper, red, sea, tile, title } from '../kit.ts'
import { tyre } from '../wheel.ts'

// Step well at the front, uninterrupted advertising on the traffic side.
function side(m: Cut, s: number) {
  m.at([s * 1.265, 0, 0], s * PI / 2, () => {
    for (let i = 0; i < 7; i++) {
      if (s === 1 && i === 6) continue
      const x = -s * (i - 3) * 1.38
      const broken = m.night && (i === 2 || i === 5)
      m.panel(broken ? '#080f19' : glass, x, 2.06, 0, 1.22, 1.15)
      m.panel(m.night ? sea : blue, x, 2.48, 0.01, 1.22, 0.24)
      if (broken) m.label(cracks, x, 1.96, 0.016, 1.2, 0.91)
      if (m.night && i === 3) {
        for (let j = 0; j < 3; j++)
          m.tri(paper, [x - 0.6 + j * 0.3, 2.62, 0.02], [x - 0.46 + j * 0.3, 2.62, 0.02], [x + 0.04 + j * 0.25, 1.54, 0.02])
      }
      m.panel(paper, x + 0.688, 2.09, 0.01, 0.07, 1.27)
    }
    m.label(title, 0.22, 1.02, 0.034, 3.13, 0.64)
    m.label(badge, -1.66, 1.05, 0.054, 0.94, 0.9)
    if (s < 0) return
    m.panel(ink, -4.09, 1.58, 0.045, 1.59, 2.35)
    for (let i = 0; i < 3; i++) {
      const h = 0.25 + 0.21 * i
      m.box(paper, -4.09, h, 0.125 - i * 0.067, 1.35, 0.15, 0.19)
      m.panel(gold, -4.09, h, 0.229 - i * 0.067, 1.36, 0.067)
    }
    for (const x of [-4.84, -3.34]) m.box(gold, x, 1.58, 0.079, 0.068, 2.43, 0.07)
    // The concertina door has come off the upper runner.
    if (m.night) m.at([-3.88, 1.54, 0.123], 0, () => {
      m.panel(sea, 0, 0, 0, 0.55, 2.48)
      m.panel(paper, 0, 0.24, 0.01, 0.44, 1.61)
      m.label(cracks, 0, 0.24, 0.02, 0.43, 1.6)
    }, 1, -0.4)
  })
}

export default define('vehicle.shuttle', press => {
  const m = new Cut(press)
  m.box(ink, 0, 0.49, 0, 2.19, 0.42, 10.45)
  for (const [y, h, w, d, col] of [
    [0.48, 0.39, 2.51, 10.62, sea], [0.87, 0.51, 2.53, 10.62, gold],
    [1.38, 0.12, 2.57, 10.72, paper], [1.5, 1.27, 2.51, 10.55, ink],
    [2.77, 0.24, 2.57, 10.73, sea], [3.01, 0.2, 2.63, 10.79, gold],
    [3.21, 0.15, 2.51, 10.58, paper],
  ] as const) course(m, col, y, h, w, d, 0.27)
  m.at([0, 3.36, -1.31], 0, () => {
    course(m, mint, 0, 0.17, 1.73, 3, 0.21)
    for (let j = -2; j <= 2; j++) flat(m, sea, 0, 0.18, 0.41 * j, 1.41, 0.17)
  })
  for (const s of [-1, 1]) {
    for (const z of [-3.39, 2.59]) tyre(m, s, 1.18, z, 0.55)
    side(m, s)
    m.at([0, 0, s * 5.32], s > 0 ? 0 : PI, () => {
      m.panel(glass, 0, 2.08, 0, 1.98, 1.13)
      m.panel(blue, 0, 2.5, 0.008, 1.98, 0.23)
      m.label(title, 0, 2.91, 0.064, 1.98, 0.45)
      if (m.night) m.label(cracks, 0, 2.05, 0.023, 1.95, 1.09)
      m.box(ink, 0, 0.54, 0, 2.39, 0.17, 0.29)
      m.panel(sea, 0, 0.91, 0.02, 0.97, 0.35)
      for (const x of [-0.82, 0.82]) {
        m.panel(s > 0 ? paper : red, x, 0.88, 0.04, 0.41, 0.27)
        m.beam(ink, [x, 1.48, 0.04], [x * 0.29, 1.89, 0.04], 0.05)
      }
    })
  }
  if (m.night) {
    // One blind is halfway down, a torn corner pinned in the step.
    m.surface = tile.leaflet
    m.at([1.38, 0.22, 4.51], PI / 2, () => {
      m.tri(red, [-0.21, 0, 0], [0.32, 0.32, 0], [0.91, -0.15, 0.08])
      m.tri(red, [0.32, 0.32, 0], [0.64, 0.94, 0], [0.91, -0.15, 0.08])
    })
  }
  m.shadowShape(c => c.box(ink, 0, 1.68, 0, 2.55, 3.36, 10.63))
  return instance(m.finish())
})
