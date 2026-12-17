import { define } from '../definition.ts'
import { Cut, gold, ink, instance, paper, red, sea, tile } from '../ink.ts'
import { title } from '../plates.ts'

export default define('prop.radio', (press) => {
  const m = new Cut(press)
  m.box(ink, 0, 0.118, 0, 0.294, 0.236, 0.17)
  m.box(gold, -0.116, 0.018, 0, 0.068, 0.036, 0.198)
  m.box(sea, 0, 0.118, 0.006, 0.274, 0.209, 0.17)
  for (const x of [-0.12, 0.12]) {
    m.box(gold, x, 0.112, 0, 0.032, 0.221, 0.19)
    m.box(ink, x, 0.256, 0, 0.024, 0.058, 0.04)
  }
  m.box(ink, 0, 0.285, 0, 0.26, 0.023, 0.04)
  m.post(ink, -0.076, 0.32, -0.062, 0.009, 0.16, 0.005, 5)
  m.post(gold, 0.061, 0.247, 0.043, 0.021, 0.024)
  m.panel(ink, 0, 0.157, 0.093, 0.201, 0.052)
  m.panel(paper, -0.024, 0.155, 0.094, 0.118, 0.022)
  for (let i = 0; i < 5; i++) m.panel(ink, 0, 0.04 + i * 0.015, 0.095, 0.159, 0.009)
  m.label(title, 0, 0.209, 0.096, 0.121, 0.029)
  m.surface = tile.stop
  m.panel(red, 0.073, 0.157, 0.097, 0.024, 0.024)
  m.surface = tile.enamel
  if (m.night) {
    m.beam(ink, [-0.141, 0.33, -0.064], [-0.076, 0.394, -0.062], 0.009)
    m.tri('#711524', [-0.12, 0.213, 0.099], [-0.059, 0.208, 0.099], [-0.038, 0.063, 0.099])
  }
  m.shadowShape((c) => c.box(ink, 0, 0.124, 0, 0.296, 0.25, 0.18))
  return instance(m.finish())
})
