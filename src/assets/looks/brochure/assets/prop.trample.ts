import { Cut, define, instance } from '../kit.ts'
import { impression } from '../tracks.ts'

// Scattered turf, two deep strides and the long skid at the gap.
// The mat lies inside the pen. Its +Z end meets the repair.
export default define('prop.trample', press => {
  const m = new Cut(press)
  const clay = '#b35732'
  const dirt = '#e1894b'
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
  impression(m, -1.6, 0.11, -5.7, 0.19, 2.64)
  impression(m, 2.1, 0.11, 5.2, -0.21, 3.1)
  return instance(m.finish(false))
})
