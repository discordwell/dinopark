import { Cut, define, instance, type V } from '../kit.ts'

// Scattered turf, three deep strides and the long skid at the gap.
// The mat lies inside the pen. Its +Z end meets the repair.
export default define('prop.trample', press => {
  const m = new Cut(press)
  const clay = '#b35732'
  const dirt = '#e1894b'
  const heel = '#6f3526'
  const lip = '#ffcb78'
  // Cut edges taper into turf. Use the same cuts on every soil.
  m.disc(clay, 0, 0.04, 4.9, 9.9, 7.4, 13, 0.08)
  m.disc(dirt, 0, 0.05, 4.7, 9.2, 7.65, 13, 0.09)
  m.disc(clay, -1.2, 0.041, -3.8, 7.1, 6.2, 12, 0.18)
  m.disc(dirt, -1.1, 0.06, -3.5, 6.9, 5.7, 13, 0.15)
  for (const [x, z, tip, to] of [
    [-5.7, -4, -7.1, -10.9], [-3.3, -5.7, -3.9, -12.6],
    [5, 3, 7, -7.5], [8.6, 6, 10.4, -3], [-9, 8, -11.5, 0],
  ] as const) {
    m.tri(clay, [x - 0.94, 0.08, z], [x + 0.64, 0.08, z], [tip, 0.08, to])
    m.tri(lip, [x - 0.89, 0.09, z], [x - 0.6, 0.09, z], [tip, 0.09, to])
  }
  for (const [x, z, yaw] of [[-1.8, -7, 0.24], [2, -1.2, -0.18], [-1.9, 5.8, 0.1]] as const)
    m.at([x, 0.11, z], yaw, () => {
      const print = (colour: string, y: number, dz: number) => {
        m.disc(colour, 0, y, dz, 1.74, 1.93, 8, 0.12)
        for (const toe of [-1, 0, 1]) {
          const p = (a: number, b: number): V => [a, y + 0.005, b + dz]
          m.tri(colour, p(toe - 0.86, 0.22), p(toe + 0.86, 0.22), p(2.73 * toe, toe ? 3.15 : 4.4))
        }
      }
      print(lip, 0, -0.54)
      print(heel, 0.02, 0)
    })
  return instance(m.finish(false))
})
