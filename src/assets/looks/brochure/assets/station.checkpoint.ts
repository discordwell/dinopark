import { Cut, blue, cream, course, define, gold, ink, instance, lettering, paper, PI, sea, tile } from '../kit.ts'

const rubber = '#11232b',
  alloy = '#b4c7b6'

// Caldera's security shield, with a gold star that also reads from above.
function shield(m: Cut) {
  m.quad(paper, [-0.67, 0.63, 0], [0.67, 0.63, 0], [0.61, -0.25, 0], [-0.61, -0.25, 0])
  m.tri(paper, [-0.61, -0.25, 0], [0.61, -0.25, 0], [0, -0.81, 0])
  m.panel(ink, 0, 0.18, 0.02, 1.14, 0.75)
  m.tri(ink, [-0.57, -0.19, 0.02], [0.57, -0.19, 0.02], [0, -0.69, 0.02])
  const star = (i: number): [number, number, number] => {
    const a = (i * PI) / 5,
      r = i % 2 ? 0.21 : 0.53
    return [Math.sin(a) * r, Math.cos(a) * r, 0.04]
  }
  for (let i = 0; i < 10; i++) m.tri(gold, [0, 0, 0.04], star(i), star(i + 1))
}

export default define(
  'station.checkpoint',
  (press, variant) => {
    const m = new Cut(press)
    if (!press.night && variant === 81) {
      // From the wide plan the desk is seven pixels across. Keep the gold
      // crown and roof shield solid, with the lamp above a dark window.
      m.box(sea, 0, 1.41, 0, 3.7, 2.82, 2.08)
      m.endShadow()
      m.panel(ink, 0, 1.88, 1.06, 3.22, 1.62)
      m.panel(cream, 0, 1.91, 1.09, 1.36, 1.55)
      m.panel(gold, 0, 1.02, 1.11, 3.7, 0.27)
      m.box(blue, 0, 3.22, 0, 4.8, 0.84, 3)
      m.box(gold, 0, 3.68, 0, 4.8, 0.19, 3)
      m.at([0, 3.8, 0], PI / 4, () => shield(m), 1.92, 0, -PI / 2)
      m.at([0, 4.03, 1.39], 0, () => shield(m), 0.68)
      return instance(m.finish())
    }
    course(m, ink, 0, 0.16, 4, 2.2, 0.17)
    m.box(sea, 0, 0.55, -0.22, 3.6, 0.92, 1.54)
    m.box(ink, 0, 1.97, -0.83, 3.6, 2.14, 0.32)
    for (const s of [-1, 1]) {
      m.box(ink, 1.64 * s, 1.95, -0.18, 0.18, 2.1, 1.57)
      m.box(blue, 1.69 * s, 1.88, -0.18, 0.12, 1.55, 1.35)
      m.box(cream, 1.71 * s, 1.94, 0.6, 0.16, 2.25, 0.19)
      m.box(sea, 1.12 * s, 1.87, 0.55, 0.92, 1.85, 0.08)
      m.box(ink, 1.12 * s, 1.87, 0.6, 0.8, 1.64, 0.045)
      m.panel('#416974', 1.12 * s, 1.95, 0.626, 0.68, 1.37)
      m.beam(alloy, [0.83 * s, 2.18, 0.628], [1.22 * s, 2.58, 0.628], 0.035)
      m.box(gold, 1.57 * s, 0.57, 0.83, 0.29, 1.09, 0.45)
      for (let j = 0; j < 3; j++) m.box(ink, 1.57 * s, 0.26 + j * 0.3, 0.83, 0.304, 0.14, 0.47)
    }
    m.box(m.night ? '#b4ae91' : cream, 0, 1.89, 0.48, 1.37, 1.8, 0.3)
    m.box(ink, 0, 1.02, 0.31, 3.8, 0.17, 1.34)
    m.box(alloy, 0, 1.115, 0.31, 3.82, 0.045, 1.35)
    m.box(gold, 0, 1.05, 0.99, 3.81, 0.055, 0.018)
    // Unlocked pigeonhole with a shallow lip, below and clear of the counter.
    m.box(sea, -0.78, 0.53, 0.74, 1.34, 0.8, 0.39)
    m.box(sea, 1.04, 0.53, 0.74, 0.78, 0.8, 0.39)
    m.panel(rubber, 0.27, 0.605, 0.555, 0.76, 0.65)
    m.box(alloy, 0.27, 0.548, 0.712, 0.75, 0.048, 0.37)
    m.box(ink, 0.184, 0.622, 0.737, 0.075, 0.124, 0.132)
    m.box(alloy, 0.184, 0.674, 0.737, 0.09, 0.02, 0.145)
    m.panel(ink, 0.27, 0.548, 0.905, 0.74, 0.027)
    m.box(ink, -0.34, 1.58, 0.64, 0.68, 0.5, 0.041)
    m.panel('#92674a', -0.34, 1.58, 0.662, 0.621, 0.45)
    for (const x of [-0.54, -0.14]) m.box(alloy, x, 1.772, 0.665, 0.064, 0.05, 0.009)
    if (m.night) {
      for (let j = 0; j < 3; j++) {
        m.panel(ink, 1.013, 0.28 + 0.245 * j, 0.94, 0.69, 0.195)
        m.panel(alloy, 1.013, 0.31 + 0.245 * j, 0.947, 0.21, 0.031)
      }
      // Two-way radio, log sheets and a duty card beside the chart.
      m.box(rubber, 0.51, 1.29, 0.791, 0.27, 0.32, 0.18)
      m.post(ink, 0.58, 1.576, 0.798, 0.011, 0.28, 0.009, 6)
      m.panel('#87ad87', 0.51, 1.373, 0.886, 0.203, 0.064)
      for (let j = 0; j < 5; j++) m.panel(alloy, 0.51, 1.196 + 0.024 * j, 0.883, 0.18, 0.009)
      for (let j = 0; j < 3; j++)
        m.at([-0.94, 1.14 + j * 0.011, 0.786], 0.14 * j, () => m.box(paper, 0, 0, 0, 0.32, 0.009, 0.21))
      m.panel(sea, 0.254, 1.65, 0.638, 0.385, 0.42)
      for (let j = 0; j < 6; j++) m.panel(cream, 0.25, 1.56 + 0.038 * j, 0.64, 0.25, 0.011)
      m.surface = tile.lens
      m.panel('#ffdb91', 0.26, 0.899, 0.57, 0.43, 0.049)
      m.surface = tile.enamel
    }
    course(m, ink, 2.8, 0.29, 4.8, 3, 0.29)
    course(m, blue, 3.09, 0.51, 4.76, 2.95, 0.29)
    course(m, gold, 3.6, 0.11, 4.8, 3, 0.28)
    course(m, sea, 3.71, 0.09, 4.44, 2.64, 0.23)
    m.at([0, 3.81, 0], PI / 4, () => shield(m), 1.6, 0, -PI / 2)
    m.box(ink, 0, 3.32, 1.49, 4.11, 0.538, 0.034)
    m.surface = m.night ? tile.lens : tile.enamel
    lettering(m, 'GUARD', 0, 3.335, 1.517, 2.63, 0.394)
    m.at([0, 4.03, 1.38], 0, () => shield(m), 0.68)
    // One continuous lamp, over the top of the desk.
    m.box(paper, 0, 2.775, 1.11, 2.45, 0.145, 0.42)
    m.surface = tile.enamel
    m.shadowShape((c) => {
      c.box(ink, 0, 1.5, 0, 3.58, 3, 2.16)
      c.box(ink, 0, 3.49, 0, 4.8, 0.6, 3)
    })
    return instance(m.finish())
  },
  () => [[0, 2.68, 1.24, 4, 'staffed']],
)
