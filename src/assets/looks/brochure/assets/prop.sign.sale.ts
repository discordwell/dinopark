import { Cut, define, gold, green, ink, instance, invisiblePivot, lettering, paper, red, tile } from '../kit.ts'
import { planPrint } from '../sign-spacing.ts'
import { round } from '../signs.ts'

export default define('prop.sign.sale', (press, variant) => {
  if (press.night) return invisiblePivot(press, { idle: 1 })
  const m = new Cut(press)
  const bought = variant === 1
  m.surface = tile.lit
  m.panel(ink, -4.25, 3.45, 0, 1.06, 6.9)
  m.panel(paper, -4.25, 3.32, 0.02, 0.6, 6.64)
  const feet = m.vertexCount
  m.panel(ink, 0, 5.85, 0.04, 9.96, 1.01)
  m.panel(paper, 0, 5.85, 0.06, 9.56, 0.56)
  for (const x of [-2.1, 3.18]) {
    m.panel(ink, x, 5.17, 0.08, 0.42, 1.47)
    m.panel(gold, x, 5.26, 0.09, 0.15, 0.96)
  }
  m.panel(ink, 0.63, 2.98, 0.1, 8.57, 4.02)
  m.panel(paper, 0.63, 3.01, 0.12, 8.16, 3.52)
  m.panel(bought ? green : red, 0.63, 3.01, 0.14, 7.77, 3.16)
  lettering(m, 'SALE', 0.63, 3.01, 0.16, 6.86, 2.21)
  if (bought)
    m.at(
      [0.6, 3, 0.18],
      0,
      () => {
        m.panel(ink, 0, 0, 0, 9.1, 1.04)
        m.panel(gold, 0, 0, 0.02, 8.8, 0.71)
        for (const x of [-4, 4]) round(m, ink, x, 0, 0.04, 0.15)
      },
      1,
      0.45,
    )
  const mesh = m.finish(false)
  planPrint(mesh, 5, feet, false, false, { top: 6.9, bottom: 0.52, gauge: 0.018, max: 4.65 })
  return instance(mesh, { idle: 1 })
})
