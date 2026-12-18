import { define, Cut, instance, gold, ink, paper, tile } from '../kit.ts'
import { steel, stripes, staffOnly, worksRail } from '../works.ts'

export default define('fence.service', (press, variant) => {
  const m = new Cut(press)
  if (variant === 2) {
    // A thin return rail, repeated in full bays. The road carries no light.
    for (const x of [-2, 2]) {
      m.panel(steel, x, 0.92, 0, 0.21, 1.84)
      m.at([x, 0.92, 0], Math.PI / 2, () => m.panel(steel, 0, 0, 0, 0.21, 1.84))
      if (m.night) m.surface = tile.leaflet
      m.panel(gold, x, 1.76, 0.012, 0.25, 0.21)
      m.at([x, 1.76, 0], Math.PI / 2, () => m.panel(gold, 0, 0, 0.012, 0.25, 0.21))
      m.surface = tile.enamel
    }
    m.panel(steel, 0, 1.26, 0, 8, 0.26)
    if (m.night) m.surface = tile.leaflet
    m.panel('#c5b67e', 0, 1.48, 0, 8, 0.13)
    m.at([0, 1.54, 0], 0, () => m.panel(steel, 0, 0, 0, 8, 0.24), 1, 0, -Math.PI / 2)
  } else if (variant === 1) worksRail(m, 8)
  else {
    for (const s of [-1, 1]) {
      const x = s * 3.63
      m.box(steel, x, 1.06, 0, 0.55, 2.12, 0.55)
      m.box(gold, x, 1.91, 0, 0.58, 0.33, 0.59)
      m.box(paper, x, 0.65, 0, 0.58, 0.22, 0.59)
    }
    // The fallen half points back down the lane. A broad central gap
    // keeps the public crossing open in the breach.
    if (!m.night) {
      m.box(steel, 0, 1.42, 0, 7.3, 1.98, 0.48)
      for (const a of [0, Math.PI])
        m.at([0, 0, 0], a, () => {
          stripes(m, 0, 0.96, 0.25, 7.26, 0.96, 6)
          staffOnly(m, 0, 1.93, 0.25, 5.76)
        })
      m.at([0, 2.42, 0], 0, () => stripes(m, 0, 0, 0, 7.85, 0.94, 6), 1, 0, -Math.PI / 2)
    } else {
      m.box(steel, -2.51, 1.04, 0, 2.4, 0.57, 0.23)
      stripes(m, -2.51, 1.04, 0.12, 2.4, 0.52, 3)
      m.surface = tile.leaflet
      m.at([-2.32, 1.62, 0.35], 0, () => staffOnly(m, 0, 0, 0, 3.07), 1, -0.116)
      m.at([2.49, 0.65, 0], 0, () => stripes(m, 0, 0, 0, 2.43, 0.4, 3), 1, 0.37)
    }
  }
  m.shadowShape((a) => a.panel(ink, 0, 1.44, 0, 8, 0.83))
  return instance(m.finish())
})
