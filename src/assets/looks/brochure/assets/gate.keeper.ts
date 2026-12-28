import { define, Cut, type V, ink, gold, cream, paper, green, tile, flat, switchPose } from '../kit.ts'
import { steel, zinc, ochre, tyre, backGate, shutter, reel, staffOnly, stripes } from '../works.ts'

function hopper(m: Cut) {
  // Hopper over a sloped trough. The slats end in a letterbox in the fence.
  for (const x of [-1.87, 1.87]) m.box(steel, x, 2.03, 0.3, 0.43, 4.06, 0.45)
  m.box(ink, 0, 2.42, -2.42, 3.38, 2.52, 0.27)
  m.at(
    [0, 2.23, -1.03],
    0,
    () => {
      m.box(zinc, 0, 0, 0, 3.08, 0.29, 3.12)
      for (const s of [-1, 1]) m.box(ochre, 1.46 * s, 0.38, 0, 0.22, 0.89, 3.14)
    },
    1,
    0,
    -0.44,
  )
  m.box(steel, 0, 3.01, 0, 2.14, 1.26, 1.82)
  m.box(cream, 0, 3.34, 1.03, 2.43, 0.17, 0.26)
  // Square, tapered bottom and rolled lip.
  const ring = (x: number, y: number, z: number): V[] => [
    [-x, y, z],
    [x, y, z],
    [x, y, -z],
    [-x, y, -z],
  ]
  const rings = [
    ring(1, 3.4, 0.83),
    ring(2.54, 5.25, 2.06),
    ring(2.54, 7.54, 2.06),
    ring(2.76, 7.78, 2.28),
    ring(2.76, 8.24, 2.28),
    ring(2.38, 8.24, 1.9),
    ring(2.18, 7.46, 1.7),
  ]
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1]!,
      b = rings[j]!
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4
      m.quad([ochre, gold, cream, steel, zinc, tyre][j - 1]!, a[i]!, a[k]!, b[k]!, b[i]!)
    }
  }
  m.box('#ba722b', 0, 7.45, 0, 4.46, 0.16, 3.48)
  for (const x of [-1.2, 0.74])
    m.lathe(
      (i) => (i % 3 ? '#ffce63' : '#ffe8a2'),
      [
        [7.5, 1.21, 1.59, x],
        [8.35, 0.42, 0.58, x + 0.14],
      ],
      7,
    )
  for (const s of [-1, 1]) {
    m.box(steel, 2.48 * s, 6.45, 0, 0.24, 2.7, 0.48)
    m.panel(cream, s * 1.65, 6.39, 2.08, 0.23, 1.78)
  }
  // Wheat stencil
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const y = 5.59 + j * 0.45
      m.tri(steel, [0, y, 2.1], [s * 0.8, y + 0.53, 2.1], [s * 0.19, y + 0.55, 2.1])
    }
}

function pods(m: Cut) {
  for (const s of [-1, 1]) flat(m, '#9c9580', 6.64 * s, 0.056, 3.36, 5.21, 6.4)
  m.at([7.1, 0, 2.94], 0, () => hopper(m))
  m.box(steel, -6.42, 1.67, 2.22, 4.62, 3.34, 1.75)
  m.box(zinc, -6.42, 3.43, 2.22, 4.95, 0.28, 2.16)
  for (const x of [-8.1, -4.75]) {
    m.box(cream, x, 2.38, 2.22, 0.29, 4.76, 0.29)
    m.box(ochre, x, 4.7, 2.22, 0.55, 0.34, 0.53)
  }
  m.at([-6.76, 2.22, 3.25], 0, () => reel(m), 1.3)
  m.box(ink, -6.4, 4.36, 2.22, 3.4, 0.36, 0.4)
  // Standpipe and the return, blue even above a heavy wall.
  for (const x of [-8.1, -4.75]) m.box('#1594b9', x, 5.46, 2.22, 0.37, 1.36, 0.37)
  m.box('#31c1ca', -6.42, 6.13, 2.22, 3.76, 0.43, 0.43)
  m.box(cream, -6.42, 6.14, 2.22, 0.63, 0.54, 0.54)
  // Bin and a scatter of spilled grain below the spout.
  m.box(green, -8.7, 0.79, 5.36, 1.63, 1.54, 1.34)
  m.box(gold, -8.7, 1.62, 5.36, 1.78, 0.23, 1.5)
  for (let i = 0; i < 10; i++)
    m.disc(i % 3 ? gold : paper, 5.56 + Math.sin(i * 2.67), 0.065, 5.61 + Math.cos(i) * 0.9, 0.13, 0.08, 4)
}

export default define('gate.keeper', (press, variant) => {
  const m = new Cut(press)
  // 1: turned about; 2 more: low, where a ride of his passes over it by day (R444: his chairs went through its roof; builder/clearOfRides.ts).
  const side = variant % 2 ? -1 : 1, low = variant >= 2
  backGate(m, low)
  m.at([0, 0, 0], 0, () => pods(m), [side, low ? 0.8 : 1, 1])
  if (m.night) {
    m.surface = tile.leaflet
    for (const x of [-3.57, 3.57]) m.panel(cream, x, 3.35, 0.56, 0.24, 1.76)
    for (const x of [-1.28, -0.83, 0.4])
      m.tri('#a89878', [x, 0.051, 0.4], [x + 0.14, 0.051, 0.4], [x - 0.7, 0.051, 4.31 + x])
  }
  m.shadowShape((a) => {
    if (!low) a.box(ink, 0, 7.9, 0, 12.2, 2.08, 5.8)
    a.box(ink, 7.1 * side, 5, 2.94, 5.3, 6.45, 4.31)
    a.box(ink, -6.42 * side, 1.73, 2.22, 4.67, 3.46, 2.09)
    for (const s of [-1, 1]) a.panel(ink, s * 3.58, 3.53, 0, 0.94, 7.06)
  })
  return switchPose(
    'closed',
    'open',
    (open) => {
      const leaf = new Cut(press)
      if (!open) shutter(leaf)
      else {
        // Roll the slats into the header. The end bar, plate and seal
        // stop together, leaving the full centre clear up to four metres.
        leaf.at(
          [0, 4.96, 0],
          0,
          () => {
            leaf.box(steel, 0, 0, 0, 6.34, 1.38, 0.39)
            stripes(leaf, 0, -0.48, 0.21, 6.31, 0.42, 8)
            staffOnly(leaf, 0, 0.19, 0.21, 5.5)
          },
          1,
          press.night ? 0.038 : 0,
        )
        leaf.shadowShape((a) => a.panel(ink, 0, 4.96, 0, 6.34, 1.38))
      }
      return leaf
    },
    { root: m.finish() },
  )
})
