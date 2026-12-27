import { define, Cut, PI, cream, gold, ink, instance, paper, sea, tile, badge, reserve, stripe } from '../kit.ts'

export default define('prop.crate', (press) => {
  const m = new Cut(press)
  // Aluminium corners and two heavy straps survive a fork through the lid.
  m.box('#c67d39', 0, 0.594, 0, 1.115, 0.98, 1.115)
  for (const y of [0.084, 1.114]) m.box(sea, 0, y, 0, 1.194, 0.166, 1.194)
  for (let i = 0; i < 4; i++)
    m.at([0, 0, 0], (i * PI) / 2, () => {
      for (let j = 0; j < 4; j++)
        m.panel(j % 2 ? '#eba958' : '#ffc972', 0, 0.268 + j * 0.218, 0.561, 1.1, 0.206)
      m.box(ink, -0.53, 0.59, 0.53, 0.14, 1.17, 0.14)
      for (const s of [-1, 1]) {
        m.panel(sea, s * 0.337, 0.61, 0.57, 0.084, 0.904)
        m.panel(paper, s * 0.337, 0.782, 0.574, 0.087, 0.081)
        m.panel(ink, s * 0.337, 0.782, 0.578, 0.045, 0.044)
      }
      if (i % 2) {
        m.panel(ink, 0, 0.866, 0.575, 0.377, 0.108)
        m.label(stripe, 0, 0.277, 0.578, 0.51, 0.117)
        m.label(reserve, 0, 0.52, 0.579, 0.524, 0.085)
        // 535 (far-11, 2026-12-27: "nothing opens, nothing says why ... I did not know what I had touched"): its lid is shut by a hasp and a padlock, which hang where the hand goes to it.
        m.box(ink, 0, 0.965, 0.582, 0.15, 0.17, 0.014)
        for (const s of [-1, 1]) m.box(paper, s * 0.045, 0.875, 0.588, 0.022, 0.11, 0.016)
        m.box(paper, 0, 0.935, 0.588, 0.112, 0.022, 0.016)
        m.box(gold, 0, 0.785, 0.588, 0.16, 0.135, 0.022)
        m.panel(ink, 0, 0.78, 0.5995, 0.028, 0.052)
      } else m.label(badge, 0, 0.62, 0.581, 0.569, 0.54, m.night)
      if (m.night && i < 2) {
        m.surface = tile.leaflet
        for (const x of [-0.19, -0.046, 0.065]) {
          m.tri(
            ink,
            [x, 0.988, 0.585],
            [x + 0.076, 1.054, 0.585],
            [x + 0.27, 0.427 + x * Math.cos(x * 17), 0.585],
          )
          m.tri(
            cream,
            [x + 0.076, 1.054, 0.585],
            [x + 0.109, 1.037, 0.585],
            [x + 0.27, 0.427 + x * Math.cos(x * 17), 0.585],
          )
        }
        m.surface = tile.enamel
      }
    })
  m.at(
    [0, 1.198, 0],
    0,
    () => {
      m.panel(cream, 0, 0, 0, 1.026, 1.026)
      for (const x of [-0.335, 0.335]) m.panel(ink, x, 0, 0.001, 0.095, 1.19)
      m.panel(gold, 0, 0, 0.001, 0.4, 1)
      m.label(badge, 0, 0, 0.002, 0.681, 0.66)
    },
    1,
    0,
    -PI / 2,
  )
  m.shadowShape((c) => c.box(ink, 0, 0.6, 0, 1.2, 1.2, 1.2))
  return instance(m.finish())
})
