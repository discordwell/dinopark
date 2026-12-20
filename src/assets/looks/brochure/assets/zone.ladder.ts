import { Cut, define, instance, paper, sides } from '../kit.ts'
export default define('zone.ladder', (press) => {
  const m = new Cut(press)
  for (const s of sides) {
    m.box('#efb648', s * 0.48, 2.5, 0.127, 0.114, 5, 0.145)
    for (const y of [0.26, 1.65, 3.1, 4.54]) m.box('#38515a', s * 0.48, y, -0.042, 0.15, 0.12, 0.41)
    m.box('#253636', s * 0.48, 0.074, 0.124, 0.174, 0.148, 0.2)
  }
  for (let i = 0; i < 15; i++) m.box(paper, 0, 0.29 + 0.316 * i, 0.154, 0.91, 0.073, 0.109)
  return instance(m.finish(false))
})
