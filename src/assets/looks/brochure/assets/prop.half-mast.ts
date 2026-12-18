import { Cut, define, instance, gold, ink, paper, tile, type V } from '../kit.ts'
import { round } from '../signs.ts'

// The black loop on the wreath's ribbon, also sewn onto a cream cloth.
// Rig it halfway up a bare brass-tipped staff. No flutter or light.
export default define('prop.half-mast', press => {
  const m = new Cut(press)
  m.box(ink, -8, 1.26, 0, 2.6, 2.52, 2.6)
  m.box(gold, -8, 2.73, 0, 2.36, 0.42, 2.36)
  m.box(ink, -8, 18.96, 0, 1.15, 32.38, 1.16)
  m.surface = tile.lit
  m.panel(paper, -8.15, 18.96, 0.59, 0.49, 32.38)
  m.post(gold, -8, 35.52, 0, 1.17, 1.81, 0.59, 8)
  const black = '#231d32'
  m.panel(black, 1, 18.6, 0, 17, 13.7)
  m.panel(paper, 1, 18.6, 0.03, 15.35, 12.05)
  m.panel('#dfbe89', -5.95, 18.6, 0.06, 1.4, 12.05)
  round(m, black, 1.68, 20.74, 0.09, 3.26, 3.22)
  round(m, paper, 1.68, 20.74, 0.12, 1.26, 1.36)
  for (const s of [-1, 1]) {
    const p = (x: number, y: number): V => [1.68 + s * x, y, 0.15]
    m.quad(black, p(3.06, 19.81), p(1.18, 20.37), p(-4.17, 14.7), p(-2.51, 13.25))
  }
  m.shadowShape(c => {
    c.panel(ink, -8, 18, 0, 1.15, 36)
    c.panel(ink, 1, 18.6, 0, 17, 13.7)
  })
  return instance(m.finish())
})
