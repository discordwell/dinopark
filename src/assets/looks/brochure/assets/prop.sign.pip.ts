import { Cut, PI, arrow, badge, define, gold, ink, instance, paper, red, sea, tile } from '../kit.ts'

export default define('prop.sign.pip', press => {
  const m = new Cut(press)
  m.box(ink, 0, .18, 0, .7, .36, .7)
  m.box(sea, 0, 1.48, 0, .223, 2.96, .23)
  m.box(gold, 0, .64, 0, .27, .58, .27)
  m.at([0, 3.01, 0], 0, () => m.post(red, 0, 0, 0, .969, .3, .969, 14), 1, 0, PI / 2)
  for (const a of [0, PI]) {
    m.at([0, 3.01, 0], a, () => m.label(badge, 0, 0, .154, 2, 1.91))
    m.at([0, a ? 1.235 : 1.868, 0], a, () => {
      m.surface = tile.leaflet
      m.box(a ? red : gold, -.275, 0, .197, 2.31, .555, .14)
      m.tri(a ? red : gold, [.88, -.28, .21], [.88, .28, .21], [1.48, 0, .21])
      for (const z of [.118, .273]) {
        m.label(arrow, .25, 0, z, 1.18, .5, true)
        m.panel(paper, -.935, 0, z, .52, .102)
      }
    }, 1, m.night && !a ? -.255 : 0)
  }
  m.shadowShape(a => {
    a.panel(ink, 0, 1.43, 0, .24, 2.86)
    a.panel(ink, 0, 1.57, 0, 2.76, 1.21)
    a.panel(ink, 0, 3, 0, 1.71, 1.71)
  })
  return instance(m.finish())
})
