import { define } from '../definition.ts'
import { Cut, PI, gold, ink, paper, red, sea, tile, instance, cream } from '../ink.ts'
import { badge, reserve, title } from '../plates.ts'
import { type } from '../buildings-stock.ts'

export default define('opening.map', (press) => {
  const m = new Cut(press)
  // The plan already turns the pickup .4 radians. A second .2 is the
  // skew of the folded packet, including the red seal on the near edge.
  m.at([0, 0.044, 0], 0.2, () => {
    m.surface = tile.leaflet
    m.box(ink, 0, -0.017, 0, 0.38, 0.018, 0.226)
    m.box(cream, 0, -0.009, 0, 0.377, 0.007, 0.224)
    m.box(sea, 0, -0.005, 0, 0.374, 0.003, 0.221)
    m.at(
      [0, 0, 0],
      0,
      () => {
        m.panel(paper, 0, 0, 0, 0.378, 0.223)
        m.panel(red, 0, -0.093, 0.002, 0.377, 0.033)
        m.panel(gold, 0, 0.095, 0.002, 0.377, 0.024)
        m.panel(sea, -0.081, 0, 0.002, 0.208, 0.176)
        m.label(badge, -0.082, 0.006, 0.004, 0.18, 0.17, true)
        m.label(title, 0.102, 0.036, 0.003, 0.16, 0.052, true)
        m.label(reserve, 0.102, -0.002, 0.003, 0.16, 0.023, true)
        type(m, 'MAP', 0.103, -0.046, 0.003, 0.131, 0.043, ink)
        m.panel(cream, 0.015, 0.007, 0.006, 0.003, 0.2)
        if (m.night) {
          m.tri(ink, [0.139, -0.111, 0.005], [0.19, -0.111, 0.005], [0.19, -0.059, 0.005])
          m.tri(cream, [0.139, -0.111, 0.006], [0.14, -0.065, 0.015], [0.19, -0.059, 0.006])
        }
      },
      1,
      0,
      -PI / 2,
    )
  })
  return instance(m.finish(false))
})
