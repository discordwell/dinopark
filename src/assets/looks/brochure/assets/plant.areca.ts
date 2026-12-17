import { define } from '../definition.ts'
import { Cut, gold, instance, orange } from '../ink.ts'
import { fronds } from '../fronds.ts'

export default define('plant.areca', (press, variant) => {
  const m = new Cut(press)
  const seed = 19 + Math.abs(variant % 3) * 73
  m.at(
    [0, 0, 0],
    0,
    () => {
      m.lathe(
        (_, j) => (j % 2 ? '#a05535' : '#db9350'),
        [
          [0, 0.37, 0.36],
          [0.52, 0.25, 0.25, 0.03],
          [1.7, 0.22, 0.23, 0.22],
          [1.82, 0.24, 0.25, 0.23],
          [3.55, 0.17, 0.18, 0.5],
          [3.69, 0.18, 0.19, 0.52],
          [5.54, 0.16, 0.16, 0.84],
          [5.8, 0.29, 0.29, 0.87],
        ],
        6,
      )
      fronds(m, 0.85, 5.8, 0, seed)
      for (let i = 0; i < 3; i++)
        m.post(i % 2 ? orange : gold, 0.84 + i * 0.22, 5.48, 0.22, 0.16, 0.36, 0.21, 5)
    },
    [0.81, 1.1, 1],
  )
  return instance(m.finish())
})
