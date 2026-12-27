/** R434, 650: the stables' saddle, once nobody is in it. */
import { type Cut, tile, type V } from '../ink.ts'

/** Night bodies in variant order. The seat is at z, rolled left by round radians.
 * Back sections at the rear hem, seat and front hem give half breadth, centre height
 * and rise to the spine in metres. The neck point is where the rein starts to fall. */
export const SADDLED = [
  {
    species: 'triceratops', times: 1, z: 0.19, round: 0.68, hip: 0.9, knee: 0.99, neck: [-1.02, 2.32, 1.43],
    back: [[0.73, 1.86, 0.84], [1.04, 1.91, 1.08], [1.1, 1.84, 1.12]],
  },
  {
    species: 'stegosaurus', times: 0.94, z: -0.03, round: 0.64, hip: 1, knee: 0.92, neck: [-0.75, 2.02, 1.48],
    back: [[0.59, 1.83, 0.73], [0.86, 1.88, 0.99], [0.96, 1.78, 1.07]],
  },
  {
    species: 'diplodocus', times: 1.25, z: 0.42, round: 0.65, hip: 1.56, knee: 1.85, neck: [-1.18, 3.78, 2.65],
    back: [[1.58, 3.58, 1.8], [1.71, 3.45, 1.95], [1.68, 3.3, 1.88]],
  },
] as const

export function slipped(m: Cut, on: (typeof SADDLED)[number]): void {
  const { times: k, round, back } = on
  const hide = '#713523', edge = '#40211b', seat = '#9c4d2b', worn = '#e6a964'
  const wool = '#a53b32', hem = '#ffe6b3', iron = '#e8e3c6', brass = '#f5c16b'
  m.surface = tile.enamel

  // Radians from the ridge towards the left. Flatten the shoulders of the ellipse.
  const wrap = (a: number, z: number, lift: number): V => {
    const end = back[z < 0 ? 0 : 2], centre = back[1]
    const at = (i: 0 | 1 | 2) => centre[i] + (end[i] - centre[i]) * Math.abs(z) / 0.8
    const r = 1 - 0.05 * Math.sin(2 * a) ** 2
    // The last handspan falls over the haunch, which is wider than the ribs there.
    const hip = z < 0 ? on.hip * Math.max(0, Math.min(1, 1.12 * (a - 0.32))) : 0
    return [-(Math.max(r * at(0), hip) + k * lift) * Math.sin(a), at(1) + (r * at(2) + k * lift) * Math.cos(a), on.z + k * z]
  }
  const join = (ink: string, a: V[], b: V[]) => {
    for (let i = 1; i < a.length; i++) m.quad(ink, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
  }

  // One corner of the folded blanket hangs down behind the rider's left leg.
  const plated = on.species === 'stegosaurus'
  const cloth = (a: number, lift: number, sag = 0, tuck = 0) => [
    wrap(a + sag * 1.35, -0.82 + tuck, lift - 0.015), wrap(a + sag, -0.24, lift + 0.025),
    wrap(a, 0.35, lift), wrap(a - sag, 0.78 - tuck, lift),
  ]
  let row = cloth(plated ? 0.19 : -0.23, -0.045)
  // On exposed edges turn the material back towards the ribs.
  const fold = (ink: string, next: V[], depth = 0) => {
    if (depth) {
      const under = ([x, y, z]: V): V => [x * (1 - depth), y + (back[1][1] - y) * depth, z]
      for (const i of [0, 3]) m.quad(edge, row[i]!, next[i]!, under(next[i]!), under(row[i]!))
    }
    join(ink, row, next)
    row = next
  }
  fold(wool, cloth(plated ? 0.23 : -0.22, 0.075))
  if (!plated) fold(wool, cloth(0, 0.075), 0.12)
  fold(wool, cloth(0.5, 0.09), 0.12)
  fold(wool, cloth(1.13, 0.09), 0.12)
  fold(wool, cloth(1.55, 0.115, 0.1), 0.12)
  fold(hem, cloth(1.64, 0.125, 0.1))
  fold(edge, cloth(1.67, 0.07, 0.1))
  fold('#b43e2d', cloth(1.73, 0.075, 0.13, 0.04))
  fold('#ecc18b', cloth(1.77, 0.068, 0.13, 0.055))
  fold(edge, cloth(1.79, 0, 0.13, 0.06))

  // Leather skirt with a cutaway over the cinch.
  const skirt = (a: number, lift: number, tuck = 0) => [
    wrap(a, -0.67 + tuck, lift), wrap(a + tuck, -0.31, lift),
    wrap(a - tuck * 0.4, 0.17, lift), wrap(a, 0.65 - tuck, lift),
  ]
  row = skirt(plated ? 0.26 : -0.12, 0.065)
  fold(edge, skirt(plated ? 0.3 : -0.08, 0.14))
  fold(hide, skirt(0.5, 0.16), 0.08)
  fold(hide, skirt(1.12, 0.17), 0.08)
  fold(seat, skirt(1.34, 0.16, 0.09), 0.08)
  fold(worn, skirt(1.39, 0.16, 0.1))
  fold(edge, skirt(1.42, 0.09, 0.11))

  // The tree is rigid. The cantle cups the seat, the swell narrows to a handhold.
  m.at(wrap(round, 0, 0.13), 0, () => {
    const bow = (z: number, w: number, h: number, drop: number, curl = 0): V[] =>
      [-1, -0.55, 0, 0.55, 1].map((u) => [w * u, h - drop * u * u, z + curl * u * u])
    let prev = bow(-0.6, 0.31, -0.19, 0.11)
    const rise = (ink: string, next: V[]) => {
      join(ink, prev, next)
      for (const i of [0, 4]) {
        const low: V = [i ? 0.33 : -0.33, -0.13, -0.04]
        m.tri(ink === worn ? seat : hide, prev[i]!, next[i]!, low)
      }
      prev = next
    }
    rise(hide, bow(-0.66, 0.41, 0.57, 0.33, 0.15))
    rise(seat, bow(-0.63, 0.44, 0.69, 0.33, 0.15))
    rise(worn, bow(-0.54, 0.43, 0.67, 0.33, 0.15))
    rise(worn, bow(-0.51, 0.42, 0.61, 0.34, 0.15))
    rise(seat, bow(-0.34, 0.37, 0.23, 0.13, 0.06))
    rise('#bf7440', bow(-0.07, 0.31, 0.13, 0.07))
    rise(seat, bow(0.24, 0.25, 0.17, 0.07))
    rise(hide, bow(0.43, 0.32, 0.43, 0.18, -0.06))
    rise(worn, bow(0.54, 0.33, 0.46, 0.17, -0.05))
    rise(hide, bow(0.64, 0.29, -0.16, 0.12))
    m.lathe((_, j) => [hide, seat, worn][j]!, [
      [0.39, 0.13, 0.11, 0, 0.48], [0.63, 0.07, 0.07, 0, 0.54],
      [0.69, 0.16, 0.13, 0, 0.55], [0.78, 0.16, 0.13, 0, 0.55],
    ], 5)
  }, k, round)

  const strap = (ink: string, points: V[], width: V) => {
    join(ink, points, points.map(([x, y, z]) => [x + width[0], y + width[1], z + width[2]]))
  }
  const reach = Math.max(on.hip, back[1][0]) + 0.24 * k
  const near: V = [-reach, on.knee + 0.36 * k, on.z - 0.12 * k]
  // Thread the far leather between the bases of the plates.
  const gap = plated ? 0.19 : -0.14
  const far = wrap(-0.79, gap + 0.1, 0.065)
  const leathers: V[] = [wrap(round + 0.12, 0.14, 0.2), wrap(1.14, 0.04, 0.24), wrap(1.55, -0.1, 0.24), near]
  strap(edge, leathers, [0, 0, 0.12 * k])
  strap(worn, leathers, [-0.021 * k, 0, 0.018 * k])
  strap(edge, [wrap(round - 0.12, 0.14, 0.2), wrap(0.18, gap, 0.21), wrap(0, gap, 0.17), wrap(-0.48, gap + 0.02, 0.07), far], [0, 0, 0.11 * k])

  // Buckle and tongue on the slant of the stirrup leather.
  const buckle = (t: number, w: number): V => {
    const [x, y, z] = leathers[1]!, [u, v, s] = leathers[2]!
    return [x + t * (u - x) - 0.03 * k, y + t * (v - y), z + t * (s - z) + w * k]
  }
  for (const w of [-0.05, 0.13]) strap(brass, [buckle(0.28, w), buckle(0.68, w)], [0, 0, 0.04 * k])
  for (const t of [0.28, 0.6]) strap(brass, [buckle(t, -0.01), buckle(t + 0.08, -0.01)], [0, 0, 0.14 * k])
  strap(iron, [buckle(0.36, 0.05), buckle(0.56, 0.03)], [0, 0, 0.03 * k])

  // A foot's breadth of daylight in each iron. The far one lies flat past the spine.
  for (const p of [near, far]) {
    const hanging = p === near
    m.at(p, hanging ? 0.24 : 0, () => {
      const hoop = (w: number, h: number, y: number): V[] =>
        [[0, y - h, 0.06 - w], [0, y - 0.12, 0.08 - w], [0, y, 0], [0, y, 0.12], [0, y - 0.12, 0.04 + w], [0, y - h, 0.06 + w]]
      const outside = hoop(0.2, 0.38, 0.03), inside = hoop(0.14, 0.25, -0.03)
      const depth = hanging ? 0.085 : -0.05
      join(iron, outside, inside)
      join('#655448', outside, outside.map(([, y, z]) => [depth, y, z]))
      m.quad(brass, outside[0]!, outside[5]!, inside[5]!, inside[0]!)
      strap(iron, [inside[0]!, inside[5]!], [depth, 0, 0])
    }, k, hanging ? 0 : 0.72, hanging ? 0.1 : 0)
  }

  // The cinch has pulled out. It curls as the broad part falls free of the belly.
  const loose: V = [-reach - 0.09 * k, on.knee + 0.38 * k, on.z + 0.33 * k]
  const girth: V[] = [wrap(1.28, 0.25, 0.15), wrap(1.47, 0.28, 0.2), wrap(1.67, 0.3, 0.19), loose]
  strap('#87432b', girth, [0, 0, 0.21 * k])
  strap(worn, girth, [-0.018 * k, 0, 0.025 * k])
  m.at(loose, 0, () => {
    strap(hide, [[0, 0, 0], [0, -0.35, 0], [0.02, -0.4, 0]], [0, 0, 0.21])
    m.tri(hide, [0.02, -0.4, 0], [0.02, -0.4, 0.21], [0.07, -0.48, 0.09])
    for (const y of [-0.08, -0.19, -0.3]) strap('#281612', [[-0.004, y, 0.08], [-0.004, y - 0.05, 0.08]], [0, 0, 0.05])
  }, k)

  // Over the neck, then the weight of the rein takes it to ground. The last yard doubles back.
  const [x, y, z] = on.neck
  const line: V[] = [
    wrap(round + 0.09, 0.51, 0.46), wrap(round + 0.25, 0.77, 0.23), [x, y, z],
    [x - 0.19, 0.87 * y, z + 0.46], [x - 0.32, 0.6 * y, z + 0.82], [x - 0.37, 0.19, z + 1],
    [x - 0.42, 0.06, z + 1.08], [x - 0.58, 0.035, z + 1.23], [x - 0.73, 0.035, z + 1.52],
    [x - 0.7, 0.035, z + 1.92], [x - 0.49, 0.035, z + 2.18], [x - 0.24, 0.035, z + 2.17],
    [x - 0.14, 0.035, z + 1.96], [x - 0.29, 0.035, z + 1.65], [x - 0.22, 0.035, z + 1.37],
  ]
  strap(edge, line, [0, 0.055, 0.05])
  strap('#995633', line, [0.064, 0, 0])
}
