import {
  define,
  Cut,
  type V,
  PI,
  ink,
  sea,
  glass,
  blue,
  paper,
  gold,
  red,
  tile,
  instance,
  course,
  light,
  lettering,
  spill,
} from '../kit.ts'

function shield(m: Cut, size: number) {
  m.at(
    [0, 0, 0],
    0,
    () => {
      for (const [r, z, col] of [
        [1, 0, paper],
        [0.91, 0.01, gold],
        [0.78, 0.02, ink],
      ] as const) {
        const p = (x: number, y: number): V => [x * r, y * r, z]
        m.quad(col, p(-0.78, 0.72), p(0, 1), p(0.78, 0.72), p(0.66, -0.31))
        m.tri(col, p(-0.78, 0.72), p(0.66, -0.31), p(-0.66, -0.31))
        m.tri(col, p(-0.66, -0.31), p(0.66, -0.31), p(0, -1))
      }
      const point = (i: number): V => {
        const r = i % 2 ? 0.23 : 0.52
        return [Math.sin((i * PI) / 5) * r, 0.07 + Math.cos((i * PI) / 5) * r, 0.034]
      }
      for (let i = 0; i < 10; i++) m.tri(gold, [0, 0.07, 0.034], point(i), point(i + 1))
    },
    size,
  )
}

export default define('station.security', (press) => {
  const m = new Cut(press)
  course(m, ink, 0, 0.17, 6.85, 5.12, 0.52)
  course(m, paper, 0.17, 0.12, 6.78, 5.04, 0.52)
  // Leave an actual room behind the front counter and keep a clear route past it.
  m.box(sea, 0, 1.69, -1.94, 6.03, 2.85, 0.24)
  for (const s of [-1, 1]) {
    m.at([s * 2.91, 0, 0], (s * PI) / 2, () => {
      m.box(paper, 0, 1.67, 0, 3.95, 2.82, 0.26)
      m.box(glass, 0, 0.82, 0, 4.05, 0.9, 0.31)
      m.panel(ink, 0, 1.97, 0.16, 3.17, 1.11)
      m.panel(blue, 0, 2.28, 0.18, 3.09, 0.22)
      for (let j = -2; j <= 2; j++) m.box(sea, 0.61 * j, 1.99, 0.2, 0.069, 1.16, 0.12)
      m.at([0, 1.94, 0.29], 0, () => shield(m, 0.81))
      if (!m.night) for (let i = -1; i <= 1; i++) m.panel(gold, 0, 0.64 + i * 0.14, 0.17, 3.9, 0.075)
    })
    m.box(sea, s * 2.87, 1.66, 1.96, 0.43, 2.79, 0.54)
    m.box(gold, s * 2.87, 1.7, 2.26, 0.19, 2.14, 0.12)
  }
  m.box(paper, -1.04, 1.67, 1.81, 0.3, 2.82, 0.48)
  m.box(glass, 0.85, 0.82, 1.81, 3.74, 1.08, 0.46)
  m.box(gold, 0.85, 1.28, 1.99, 3.77, 0.16, 0.57)
  m.box(ink, 0.85, 1.39, 1.98, 3.82, 0.11, 0.62)
  m.box(ink, 0.85, 2.02, 1.73, 3.62, 1.36, 0.18)
  m.surface = m.night ? tile.cap : tile.enamel
  m.panel(m.night ? '#85a698' : blue, 0.85, 2.04, 1.84, 3.46, 1.17)
  m.surface = tile.enamel
  for (let j = -2; j <= 2; j++) m.box(ink, 0.85 + j * 0.61, 2.03, 1.93, 0.051, 1.21, 0.13)
  for (let j = 0; j < 3; j++) m.box(sea, 0.85, 2.54 - j * 0.13, 1.99, 3.5, 0.052, 0.09)
  m.box(ink, 1.68, 1.66, 2, 0.51, 0.45, 0.22)
  m.beam(ink, [1.84, 1.8, 2], [1.91, 2.23, 2], 0.047)
  m.panel(red, 1.67, 1.75, 2.12, 0.3, 0.061)
  m.at([-2.64, 0, 1.86], m.night ? 1.52 : 0, () => {
    m.box(ink, 0.74, 1.5, 0, 1.48, 2.48, 0.14)
    m.panel(sea, 0.74, 1.47, 0.09, 1.35, 2.25)
    m.panel(glass, 0.74, 1.95, 0.1, 1.17, 0.85)
    m.box(gold, 0.74, 1.32, 0.14, 1.18, 0.085, 0.12)
    m.at([0.74, 0.87, 0.11], 0, () => shield(m, 0.32))
  })
  if (!m.night) {
    // Team helmets stay on the ready rack until the detail is dispatched.
    for (const x of [0.39, 1.03]) {
      m.post(gold, x, 1.53, 2.07, 0.24, 0.13, 0.22, 7)
      m.post(ink, x, 1.67, 2.07, 0.22, 0.16, 0.14, 7)
      m.panel(paper, x, 1.66, 2.29, 0.092, 0.069)
    }
    // Short-wave aerials on the dispatch counter.
    for (let i = 0; i < 3; i++) {
      const x = i * 0.28 - 0.48
      m.box(ink, x, 1.59, 2.14, 0.2, 0.32, 0.15)
      m.box(gold, x, 1.66, 2.23, 0.13, 0.072, 0.03)
      m.box(ink, x + 0.049, 1.89, 2.14, 0.043, 0.31, 0.043)
    }
  }
  if (m.night) {
    light(m, [-1, 2.46, -1.67], 1.36, 0.17)
    m.box(sea, -0.41, 1.37, -1.6, 2.69, 1.75, 0.19)
    for (const x of [-1.1, -0.27, 0.58]) m.panel(ink, x, 1.37, -1.48, 0.073, 1.67)
    spill(m, 2.31, 0.302, 2.33, -1.69, 0.36)
  }
  course(m, ink, 2.72, 0.48, 6.49, 4.65, 0.34)
  course(m, gold, 3.2, 0.18, 6.84, 5.09, 0.41)
  course(m, sea, 3.38, 0.17, 6.77, 5.02, 0.38)
  m.box(ink, 0, 2.934, 2.395, 5.38, 0.73, 0.29)
  m.surface = tile.cap
  lettering(m, 'SECURITY', 0, 2.93, 2.554, 4.77, 0.473)
  m.surface = tile.enamel
  light(m, [-1.87, 2.55, 2.41], 1.04, 0.081)
  // Shallow sloping enamel roof tips the large badge up towards the map camera.
  m.at(
    [0, 3.78, 0],
    0,
    () => {
      m.box(glass, 0, 0, 0, 6.26, 0.18, 4.42)
      m.at([0, 0.115, 0], 0, () => shield(m, 2.09), 1, 0, -PI / 2)
      for (const s of [-1, 1])
        for (let i = -1; i <= 1; i++) m.box(i ? gold : paper, s * 2.27, 0.115, i * 0.39, 1.36, 0.03, 0.19)
    },
    1,
    0,
    0.16,
  )
  m.box(ink, 0, 3.74, -2.07, 6.2, 0.66, 0.19)
  for (const s of [-1, 1]) {
    m.tri(sea, [s * 3.121, 3.5, -2.15], [s * 3.121, 4.08, -2.15], [s * 3.121, 3.5, 2.04])
    m.post(ink, s * 2.62, 3.97, -1.46, 0.31, 0.39)
    m.post(s < 0 ? red : blue, s * 2.62, 4.34, -1.46, 0.27, 0.4, 0.2)
    if (s < 0) m.post(ink, s * 2.62, 4.73, -1.46, 0.046, 0.55, 0.028)
  }
  m.shadowShape((a) => {
    a.box(ink, 0, 1.89, 0, 6.56, 3.78, 4.82)
    a.box(ink, 0, 4, -2, 6.11, 0.23, 0.22)
  })
  return instance(m.finish())
}, () => [
  [-1.87, 2.47, 2.63, 2.86],
  [0.8, 2.1, 2.19, 1.58],
  [-1, 2.43, -1.43, 3.8],
])
