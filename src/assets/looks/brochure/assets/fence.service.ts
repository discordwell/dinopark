import { define, Cut, instance, gold, ink, paper, tile } from '../kit.ts'
import { steel, stripes, staffOnly, worksRail } from '../works.ts'

export default define('fence.service', (press, variant) => {
  const m = new Cut(press)
  if (variant === 1) worksRail(m, 8)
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
      m.box(steel, 0, 1.04, 0, 7.3, 0.57, 0.23)
      stripes(m, 0, 1.04, 0.12, 7.26, 0.52, 9)
      staffOnly(m, 0, 1.81, 0.13, 5.19)
    } else {
      m.box(steel, -2.51, 1.04, 0, 2.4, 0.57, 0.23)
      stripes(m, -2.51, 1.04, 0.12, 2.4, 0.52, 3)
      m.surface = tile.leaflet
      m.at([-2.42, 1.58, 0.13], 0, () => staffOnly(m, 0, 0, 0, 3.07), 1, -0.19)
      m.at([2.49, 0.65, 0], 0, () => stripes(m, 0, 0, 0, 2.43, 0.4, 3), 1, 0.37)
    }
  }
  m.shadowShape((a) => a.panel(ink, 0, 1.44, 0, 8, 0.83))
  return instance(m.finish())
})
