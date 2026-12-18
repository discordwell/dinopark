import { Cut, arc, define, instance, gold, ink, paper, sea, tile } from '../kit.ts'
import { round } from '../signs.ts'

// The florist's white daisy on mourning blue. A still, weighted hem
// leaves as much of the brass-tipped staff bare as there is cloth.
export default define('prop.half-mast', press => {
  const m = new Cut(press)
  m.box(ink, -6, 0.57, 0, 2, 1.14, 2)
  m.box(gold, -6, 1.28, 0, 1.55, 0.3, 1.55)
  m.box(sea, -6, 15.8, 0, 0.93, 29.4, 0.93)
  m.panel(paper, -6.21, 15.8, 0.48, 0.38, 29.4)
  m.post(gold, -6, 30.77, 0, 0.85, 1.31, 0.5, 6)
  const blue = '#211e36'
  m.surface = tile.lit
  m.panel(blue, 0.61, 16, 0, 12.7, 9.6)
  m.panel('#3c3959', -4.32, 16, 0.02, 1.97, 9.6)
  m.panel(paper, -5.22, 16, 0.04, 0.38, 9.6)
  for (let i = 0; i < 6; i++) {
    const [s, c] = arc(i, 6)
    round(m, paper, 1.07 + s * 2, 16 + c * 2, 0.06, 1.52, 1.52, 8)
  }
  round(m, gold, 1.07, 16, 0.09, 1.39, 1.39, 10)
  m.shadowShape(c => {
    c.panel(ink, -6, 15, 0, 0.93, 30)
    c.panel(ink, 0.61, 16, 0, 12.7, 9.6)
  })
  return instance(m.finish())
})
