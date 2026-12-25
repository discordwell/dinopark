import { Cut, PI, random, tile, type V } from './ink.ts'

const slope = 0.61
const s = Math.sin(slope),
  c = Math.cos(slope)
// Local to the closed hatch. The camera is below the port looking
// along its normal. Rotate the eye, target and up with the hatch.
export const hatchSight = {
  slope,
  listen: 0.03,
  eye: [0, 0.8 + 0.4 * s - 0.84 * c, -0.4 * c - 0.84 * s],
  target: [0, 0.8 + 0.4 * s, -0.4 * c],
  up: [0, s, -c],
} as const

// Two faces of a recessed port. Draw from the ladder in units of glass
// radii. The steel rebate covers the overscan, including the drops.
export function porthole(m: Cut, watch: number) {
  const rand = random(486)
  const black = '#08151b',
    soot = '#19282d',
    bone = '#c4cbb0'
  let z = 0.095
  function shape(col: string, ...pairs: [number, number][]) {
    z -= 0.001
    const p = pairs.map(([x, y]): V => [x, y, z])
    for (let i = 2; i < p.length; i++) m.tri(col, p[0]!, p[i - 1]!, p[i]!)
  }
  function oval(col: string, x: number, y: number, rx: number, ry: number, count = 12) {
    z -= 0.002
    m.at([x, y, z], 0, () => m.disc(col, 0, 0, 0, rx, ry, count), 1, 0, PI / 2)
  }
  m.surface = watch ? tile.breath : tile.interlock
  m.panel('#476969', 0, 0, 0.1, 2.04, 2.04)
  shape('#71897e', [-1, -1], [1, -1], [1, 0.1], [-1, 0.34])
  for (let i = 0; i < 35; i++) {
    const x = rand() * 2 - 1,
      y = -0.46 - rand() * 0.54,
      w = 0.04 + 0.09 * rand()
    shape(
      ['#38554d', '#567461', '#263e34', '#96a971'][i % 4]!,
      [x - w, y],
      [x + w, y],
      [x + 0.48 * rand() - 0.24, y + 0.44 + rand() * 0.56],
    )
  }
  if (watch) {
    const sail = watch === 3,
      giant = watch === 4
    const skin = sail ? '#977441' : '#377689',
      dark = sail ? '#53482d' : '#1c4256'
    if (giant) {
      m.panel('#665b40', 0, 0, (z -= 0.002), 2.04, 2.04)
      shape('#383a2a', [-1, 0.4], [0.3, 0.8], [1, 0.58], [0.7, -0.49], [-0.8, -0.65])
      shape('#998764', [-1, 0.58], [-0.3, 1.12], [1, 0.81], [0.32, 0.62], [-0.12, 0.65])
      shape('#b4ab79', [-1, -0.52], [-0.12, -0.67], [1, -0.4], [0.5, -0.85], [-0.44, -0.9])
      for (let i = 0; i < 8; i++) oval('#52503b', -0.7 + i * 0.19, -0.83 + rand() * 0.2, 0.085, 0.048, 6)
    } else {
      if (sail) {
        for (const [x, y] of [
          [-0.47, 0.97],
          [-0.02, 0.82],
        ] as const) {
          shape('#d4a65a', [x - 0.28, 0.23], [x - 0.22, y - 0.18], [x, y], [x + 0.28, y - 0.08], [x + 0.52, 0.22])
          shape('#604b32', [x, 0.24], [x - 0.15, y - 0.13], [x + 0.12, y - 0.15], [x + 0.41, 0.19])
        }
      } else
        for (const y of [0.68, 0.51, 0.33]) shape('#619996', [-1.1, y + 0.16], [-0.28, y - 0.19], [-0.47, y - 0.33])
      shape(dark, [-1, -0.7], [-1, 0.23], [-0.46, 0.58], [0.03, 0.5], [0.42, 0.19], [0.3, -0.38], [-0.72, -0.84])
      shape(bone, [-0.76, -0.41], [-0.25, -0.19], [0.82, -0.26], [0.63, -0.48], [-0.14, -0.54], [-0.56, -0.83])
      shape(black, [-0.57, -0.18], [0.76, 0.04], [0.87, -0.23], [0.61, -0.39], [-0.08, -0.38])
      for (let i = 0; i < 8; i++) {
        const x = -0.04 + i * 0.106
        shape('#dcd8ba', [x, -0.19], [x + 0.088, -0.19], [x + 0.052, -0.32 - 0.055 * (i % 3 === 0 ? 1 : 0)])
      }
      shape(
        skin,
        [-0.61, 0.18],
        [-0.11, 0.41],
        [0.47, 0.18],
        [0.81, 0.13],
        [0.9, -0.09],
        [0.76, -0.25],
        [0.02, -0.245],
        [-0.37, -0.15],
      )
      shape(dark, [-0.21, -0.09], [0.22, 0.13], [0.56, 0.03], [0.25, -0.16])
      shape('#89a39b', [0.23, 0.18], [0.73, 0.16], [0.87, 0.065], [0.57, 0.08])
      shape(bone, [-1, -0.04], [-0.56, 0.26], [-0.27, 0.21], [-0.68, 0.01])
      for (let i = 0; i < 5; i++) oval(dark, 0.08 + 0.11 * i, -0.16 + 0.024 * (i % 2), 0.025, 0.027, 5)
      for (let i = 0; i < 5; i++)
        shape(dark, [-1, -0.15 - 0.14 * i], [-0.82, -0.17 - 0.14 * i], [-0.68, -0.31 - 0.14 * i])
      oval(soot, 0.65, -0.015, 0.092, 0.053, 7)
      oval(black, 0.67, -0.009, 0.055, 0.036, 6)
      shape(soot, [-0.72, 0.26], [-0.38, 0.5], [0.17, 0.34], [0.05, 0.14])
    }
    const x = giant ? -0.06 : -0.235,
      y = giant ? 0.02 : 0.196,
      r = giant ? 0.53 : 0.174
    oval(black, x, y, r * 1.36, r * 1.12)
    oval('#826f45', x, y, r * 1.03, r)
    oval('#c4b372', x, y - 0.04 * r, r * 0.89, r * 0.85)
    oval('#111b20', x + 0.08 * r, y, r * 0.38, r * 0.94, 10)
    shape(
      soot,
      [x - 1.42 * r, y + 0.71 * r],
      [x - 0.62 * r, y + 1.16 * r],
      [x + 1.35 * r, y + 0.76 * r],
      [x + r, y + 0.43 * r],
    )
    oval('#a8c1b7', x - 0.31 * r, y + 0.35 * r, 0.16 * r, 0.1 * r, 6)
  }
  for (let i = 0; i < 35; i++) {
    const x = rand() * 1.8 - 0.9,
      y = rand() * 1.8 - 0.9
    if (x * x + y * y > 0.95 || (watch && Math.abs(x) < 0.48 && y > -0.39)) continue
    shape('#afc8bf', [x, y], [x + 0.019, y], [x + 0.065, y + 0.17])
    oval('#526e6b', x, y, 0.029, 0.04, 6)
    oval('#b0c7c6', x - 0.008, y - 0.016, 0.016, 0.009, 5)
  }
  m.surface = tile.enamel
}

// A view down the well: its rings one under another, and the ladder going down through them to a lit floor. It had an air rifle on the
// wall at the foot, which hangs in no foot of any ladder (playtest far-4, 739: "a gun in a lit room; I found no gun below").
export function downGlass(m: Cut) {
  m.surface = tile.interlock
  m.panel('#fff7c6', 0, 0, 0, 2.1, 2.1)
  shapeWell(m)
  for (const [r, y, col] of [[0.66, 0.05, '#b9ac74'], [0.6, 0.06, '#f3dc9c'], [0.47, 0.1, '#a89a62'], [0.42, 0.11, '#ffeeba'], [0.3, 0.15, '#8f8350'], [0.26, 0.155, '#fffbe2']] as const)
    m.at([0, y, 0.004 + (0.7 - r) * 0.01], 0, () => m.disc(col, 0, 0, 0, r, r, 14), 1, 0, Math.PI / 2)
  // Its two rails draw together as they go down, the rungs closer and closer.
  const x = (y: number): number => 0.36 - 0.2 * ((y + 0.95) / 1.15)
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const [lo, hi] = [-0.95 + k * 0.2875, -0.95 + (k + 1) * 0.2875], w = 0.05 - k * 0.008
    m.quad('#4c4a33', [s * x(lo) - w, lo, 0.02], [s * x(lo) + w, lo, 0.02], [s * x(hi) + w, hi, 0.02], [s * x(hi) - w, hi, 0.02])
  }
  for (const [y, h] of [[-0.72, 0.09], [-0.42, 0.075], [-0.18, 0.06], [0.01, 0.045], [0.14, 0.035]] as const) m.panel('#5d5a3e', 0, y, 0.021, 2 * x(y), h)
  m.surface = tile.enamel
}

// Reflected arcs of the inner liner and the crossed service pipes.
function shapeWell(m: Cut) {
  m.at(
    [0, 0, 0.002],
    0,
    () => {
      m.disc('#a0b39e', 0, 0, 0, 0.92, 0.92, 16)
      m.disc('#ffeeba', 0, 0.001, 0, 0.81, 0.81, 16)
    },
    1,
    0,
    PI / 2,
  )
  for (const x of [0.32, 0.39]) m.panel('#a89259', x, 0.45, 0.004, 0.037, 0.57)
}
