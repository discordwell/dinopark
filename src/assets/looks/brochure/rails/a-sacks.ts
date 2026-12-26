import { type Cut, type Section, type V } from '../ink.ts'
import { K } from '../keeper.ts'

const mill = '#284836', fold = '#684727'

// Print an ear of barley on the broad face of a sack. The tips lie on
// different triangles of the cloth, either side of its diagonal crease.
function barley(m: Cut, a: V, b: V, c: V, d: V) {
  const at = (u: number, v: number): V => {
    const p = u > v ? b : d
    const xy = (i: number) => a[i]! * (1 - Math.max(u, v)) + p[i]! * Math.abs(u - v) + c[i]! * Math.min(u, v)
    return [xy(0) - 0.004, xy(1) + 0.008, xy(2)]
  }
  m.quad(mill, at(0.427, 0.072), at(0.511, 0.081), at(0.58, 0.786), at(0.483, 0.787))
  for (const t of [0.22, 0.45]) {
    m.tri(mill, at(0.51, t), at(0.31, t + 0.075), at(0.18, t + 0.29))
    m.tri(mill, at(0.5, t), at(0.77, t + 0.094), at(0.866, t + 0.294))
  }
  m.tri(mill, at(0.419, 0.655), at(0.65, 0.664), at(0.567, 0.927))
}

// Sections along the bag. Flat against the floor, one corner tucked
// under and the long side creased where it turns away from the light.
function bag(m: Cut, sections: Section[], light: string, stamp = false) {
  const rings = sections.map(([z, y, w, h, x = 0], i): V[] => [
    [x + 0.29 * w, y + h, z], [x + w, y + 0.45 * h, z],
    [x + w * 0.83, y - 0.83 * h, z], [x - 0.48 * w, y - h, z],
    [x - w, y - 0.43 * h, z], [x - w * (i === 3 ? 0.68 : 0.87), y + 0.58 * h, z],
  ])
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1]!, b = rings[j]!
    for (let i = 0; i < 6; i++) {
      const k = (i + 1) % 6
      const ink = j === 2 ? mill : i === 2 || i === 3 ? fold : i === 4 ? '#956e41' : light
      m.quad(ink, a[i]!, b[i]!, b[k]!, a[k]!)
    }
    if (stamp && j === 3) barley(m, a[5]!, b[5]!, b[0]!, a[0]!)
  }
  for (const cap of [rings[0]!, rings.at(-1)!]) {
    for (let i = 1; i < 5; i++) m.tri(i === 4 ? light : fold, cap[0]!, cap[i]!, cap[i + 1]!)
  }
}

export function sacks(m: Cut) {
  // One low rounded end against a high shoulder. A hollow in the middle,
  // another rise, then the long taper of the bag that fell across the rest.
  m.at([-0.03, 0, -0.8], -0.3, () => bag(m, [
    [-0.162, 0.101, 0.09, 0.076], [-0.11, 0.139, 0.158, 0.13], [-0.056, 0.15, 0.166, 0.147],
    [0.082, 0.15, 0.17, 0.14, 0.024], [0.18, 0.11, 0.07, 0.071],
  ], '#bea06d'))
  bag(m, [
    [-0.69, 0.125, 0.12, 0.093, -0.06], [-0.566, 0.217, 0.259, 0.211, -0.067],
    [-0.497, 0.248, 0.298, 0.241, -0.054], [-0.127, 0.172, 0.305, 0.171, 0.025], [0.117, 0.128, 0.051, 0.048, 0.044],
  ], '#b79a63', true)
  m.at([-0.009, 0, 0.247], -0.625, () => bag(m, [
    [-0.331, 0.113, 0.09, 0.06], [-0.201, 0.173, 0.243, 0.142], [-0.131, 0.182, 0.28, 0.169],
    [0.148, 0.197, 0.221, 0.192, 0.028], [0.301, 0.131, 0.14, 0.077],
  ], '#a98852'))
  m.at([0.083, 0, 0.673], 0.42, () => {
    bag(m, [
      [-0.335, 0.12, 0.155, 0.087, -0.043], [-0.22, 0.165, 0.214, 0.157], [-0.162, 0.16, 0.22, 0.154],
      [0.17, 0.119, 0.154, 0.11, -0.042], [0.287, 0.097, 0.051, 0.029],
    ], '#ceab70', true)
    // Last sack still tied, with the ears of the sacking sticking up.
    m.quad(K.rust, [-0.066, 0.072, 0.25], [0.053, 0.08, 0.25], [0.053, 0.134, 0.277], [-0.059, 0.132, 0.277])
    m.quad('#b99c62', [-0.04, 0.072, 0.28], [-0.018, 0.115, 0.28], [-0.092, 0.21, 0.36], [-0.072, 0.074, 0.337])
    m.quad('#826238', [-0.018, 0.115, 0.28], [0.024, 0.072, 0.28], [0.059, 0.162, 0.387], [-0.092, 0.21, 0.36])
  })
  // Spilled feed against the outside of the nearer sack.
  m.disc('#9d7128', -0.362, 0.012, -0.535, 0.205, 0.16, 8, 0.16)
  m.tri('#ce9c43', [-0.309, 0.179, -0.509], [-0.407, 0.014, -0.62], [-0.521, 0.014, -0.514])
  m.tri('#a8762d', [-0.309, 0.179, -0.509], [-0.521, 0.014, -0.514], [-0.357, 0.014, -0.419])
  for (const [x, z] of [[-0.48, -0.704], [-0.557, -0.609], [-0.401, -0.742]] as const)
    m.tri('#a8762d', [x, 0.013, z - 0.019], [x - 0.036, 0.013, z + 0.027], [x + 0.027, 0.013, z + 0.028])
}
