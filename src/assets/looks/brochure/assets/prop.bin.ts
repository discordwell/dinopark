import { Cut, course, define, gold, ink, instance, paper, sea, tile } from '../kit.ts'

export default define('prop.bin', press => {
  const m = new Cut(press)
  course(m, ink, 0, .14, 1.18, 1.18, .14)
  course(m, sea, .14, .76, 1.12, 1.12, .14)
  course(m, ink, .9, .26, 1.06, 1.06, .12)
  for (const x of [-.46, .46]) m.box(gold, x, 1.03, 0, .177, .27, .95)
  course(m, gold, 1.16, .12, 1.28, 1.28, .16)
  m.surface = tile.leaflet
  for (const s of [-1, 1]) {
    m.panel(paper, 0, .79, s * .565, .83, .06)
    for (const i of [-1, 0, 1]) m.panel(ink, i * .25, .431, s * .565, .058, .385)
  }
  if (m.night) m.quad(paper, [-.3, .99, .54], [.035, .94, .54], [.08, .66, .626], [-.18, .72, .607])
  m.shadowShape(a => a.box(ink, 0, .63, 0, 1.16, 1.26, 1.16))
  return instance(m.finish())
})
