import { Cut, define, gold, green, ink, instance, invisiblePivot, lettering, paper, red, tile } from '../kit.ts'
import { planPrint } from '../sign-spacing.ts'
import { round } from '../signs.ts'

export default define('prop.sign.sale', (press, variant) => {
  if (press.night) return invisiblePivot(press, { idle: 1 })
  const m = new Cut(press)
  const bought = variant === 1
  m.surface = tile.lit
  m.panel(ink, -4.25, 3.45, 0, 1.06, 6.9)
  m.panel(paper, -4.25, 3.32, .02, .6, 6.64)
  const feet = m.vertexCount
  m.panel(ink, 0, 5.85, .04, 9.96, 1.01)
  m.panel(paper, 0, 5.85, .06, 9.56, .56)
  for (const x of [-2.1, 3.18]) {
    m.panel(ink, x, 5.17, .08, .42, 1.47)
    m.panel(gold, x, 5.26, .09, .15, .96)
  }
  m.panel(ink, .63, 2.98, .1, 8.57, 4.02)
  m.panel(paper, .63, 3.01, .12, 8.16, 3.52)
  m.panel(bought ? green : red, .63, 3.01, .14, 7.77, 3.16)
  lettering(m, 'SALE', .63, 3.01, .16, 6.86, 2.21)
  if (bought) m.at([.6, 3, .18], 0, () => {
    m.panel(ink, 0, 0, 0, 9.1, 1.04)
    m.panel(gold, 0, 0, .02, 8.8, .71)
    for (const x of [-4, 4]) round(m, ink, x, 0, .04, .15)
  }, 1, .45)
  const mesh = m.finish(false)
  planPrint(mesh, 5, feet, false, false, { top: 6.9, bottom: .52, gauge: .018, max: 4.65 })
  return instance(mesh, { idle: 1 })
})
