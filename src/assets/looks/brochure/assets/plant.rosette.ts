import { define } from '../definition.ts'
import { Cut, arc, gold, green, instance, orange, red } from '../ink.ts'
import { fronds } from '../fronds.ts'

export default define('plant.rosette', (press, variant) => {
  const m = new Cut(press)
  const i = Math.abs(variant % 4)
  if (!i) m.at([0, 0.52, 0], 0, () => fronds(m, 0, 0, 0, 11, true), [0.27, 0.42, 0.27])
  else
    m.at(
      [0, 0, 0],
      0,
      () => {
        m.lathe(
          (_, j) => (j ? (i % 2 ? '#4cbb45' : '#83cd38') : green),
          [
            [0, 0.86, 0.8],
            [0.51, 1, 0.94],
            [1.14, 0.6, 0.53, 0.1],
          ],
          6,
        )

        for (let j = 0; j < 4; j++) {
          const [s, c] = arc(j, 4)
          m.post(i % 3 ? (j % 2 ? red : orange) : gold, s * 0.55, 1.1, c * 0.6, 0.14, 0.28, 0.22, 4)
        }
      },
      [0.91, 1.15, 0.91],
    )
  m.shadowShape((c) => c.disc(green, 0, 0.84, 0, 0.9, 0.91, 8))
  return instance(m.finish())
})
