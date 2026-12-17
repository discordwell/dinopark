import { Cut, PI, badge, blue, define, gold, ink, instance, paper, red, sea, tile, welcome } from '../kit.ts'

export default define('prop.welcome', press => {
  const m = new Cut(press)
  for (const x of [-1.73, 1.73]) {
    m.box(ink, x, 0.09, 0, 0.71, 0.18, 1.77)
    m.box(sea, x, 1.41, 0, 0.23, 2.82, 0.28)
    m.box(gold, x, 0.48, 0, 0.29, 0.48, 0.37)
  }
  // The west bracket slipped. Leave the face, bus symbol and colours intact.
  m.at([0, m.night ? 1.57 : 2.28, m.night ? 0.52 : 0], 0, () => {
    m.box(red, 0, 0, 0, 4.55, 1.32, 0.3)
    m.box(gold, 0, -0.64, 0, 4.64, 0.12, 0.36)
    m.at([0, 0.93, 0], 0, () => m.post(ink, 0, 0, 0, 0.77, 0.33, 0.77, 12), 1, 0, PI / 2)
    for (const a of [0, PI]) m.at([0, 0, 0], a, () => {
      m.label(welcome, -0.52, 0, 0.16, 3.21, 0.88)
      m.label(badge, 0, 0.93, 0.18, 1.68, 1.57)
      m.surface = tile.leaflet
      m.panel(paper, 1.62, 0, 0.16, 0.95, 0.91)
      m.panel(ink, 1.62, 0.04, 0.18, 0.66, 0.64)
      m.panel(blue, 1.62, 0.11, 0.19, 0.54, 0.27)
      for (const x of [1.42, 1.82]) {
        m.panel(ink, x, -0.3, 0.18, 0.12, 0.16)
        m.panel(paper, x, -0.16, 0.19, 0.09, 0.09)
      }
    })
  }, 1, m.night ? 0.31 : 0)
  m.shadowShape(c => {
    c.panel(ink, 0, 2.28, 0, 4.55, 1.32)
    c.panel(ink, 0, 3.35, 0, 1.31, 1.15)
    for (const x of [-1.73, 1.73]) c.panel(ink, x, 0.81, 0, 0.25, 1.62)
  })
  return instance(m.finish())
})
