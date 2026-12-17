import { Cut, course, define, gold, ink, instance, paper, sea, tile } from '../kit.ts'

export default define('prop.bin', press => {
  const m = new Cut(press)
  course(m, ink, 0, .14, 2.32, 1.18, .14)
  course(m, sea, .14, .76, 2.27, 1.12, .14)
  course(m, ink, .9, .26, 2.22, 1.06, .12)
  for (const x of [-1.045, 0, 1.045]) m.box(gold, x, 1.03, 0, .177, .27, 1.09)
  for (const x of [-.6, .6]) m.at([x, 1.16, 0], 0, () => {
    course(m, x < 0 ? gold : paper, 0, .12, 1.175, 1.28, .16)
    m.surface = tile.leaflet
    for (const s of [-1, 1]) {
      m.panel(paper, 0, -.37, s * .565, .83, .06)
      for (const i of [-1, 0, 1]) m.panel(ink, i * .25, -.729, s * .565, .058, .385)
    }
    m.surface = tile.enamel
  })
  if (m.night) {
    m.surface = tile.leaflet
    m.quad(paper, [.29, .99, .54], [.625, .94, .54], [.67, .66, .626], [.41, .72, .607])
  }
  m.shadowShape(a => a.box(ink, 0, .63, 0, 2.31, 1.26, 1.16))
  return instance(m.finish())
})
