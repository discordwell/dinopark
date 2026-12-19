import { type Cut, type V, paper, ink, gold, red, tile, PI, blue, sea, arc } from './ink.ts'

// Clipped corners catch a second colour of ink on the shaded sides.
export function course(m: Cut, col: string, y: number, h: number, width: number, depth: number, cut: number, cap: 'both' | 'top' | 'bottom' = 'both') {
  const x = width / 2,
    z = depth / 2
  const profile = [
    [x - cut, z],
    [x, z - cut],
    [x, cut - z],
    [x - cut, -z],
    [cut - x, -z],
    [-x, cut - z],
    [-x, z - cut],
    [cut - x, z],
  ] as const
  function point(i: number, height: number): V {
    const [u, v] = profile[i % 8]!
    return [u, height, v]
  }
  for (let i = 0; i < 8; i++) {
    m.quad(col, point(i, y), point(i + 1, y), point(i + 1, y + h), point(i, y + h))
    if (i > 0 && i < 7) {
      if (cap !== 'bottom') m.tri(col, point(0, y + h), point(i, y + h), point(i + 1, y + h))
      if (cap !== 'top') m.tri(col, point(0, y), point(i + 1, y), point(i, y))
    }
  }
}

// A four-point compass on any +Z surface, from the roof down to a brass stud.
export function rose(m: Cut, center: V, radius: number) {
  m.at(
    center,
    0,
    () => {
      for (let i = 0; i < 4; i++)
        m.at(
          [0, 0, 0],
          0,
          () => {
            m.tri(i ? paper : gold, [-0.23, 0.23, 0], [0, 1, 0], [0, 0, 0.04])
            m.tri(i ? gold : red, [0, 0, 0.04], [0, 1, 0], [0.23, 0.23, 0])
          },
          1,
          (i * PI) / 2,
        )
    },
    radius,
  )
}

export function rim(m: Cut, radius: number, width: number, depth: number, color: string, n = 16) {
  for (let i = 0; i < n; i++) {
    const p = (k: number, r: number, z: number): V => {
      const [s, c] = arc(k, n)
      return [s * r, c * r, z]
    }
    const a = radius - width
    m.quad(color, p(i, a, depth), p(i, radius, depth), p(i + 1, radius, depth), p(i + 1, a, depth))
    m.quad(ink, p(i, a, depth), p(i + 1, a, depth), p(i + 1, a, 0), p(i, a, 0))
    m.quad(color, p(i, radius, 0), p(i + 1, radius, 0), p(i + 1, radius, depth), p(i, radius, depth))
  }
}

export function light(m: Cut, at: V, w: number, h: number, alert = false, d = 0.08) {
  const before = m.surface
  m.surface = alert ? tile.stop : tile.lit
  m.box(alert ? red : paper, ...at, w, h, d)
  m.surface = before
}

export function pennant(m: Cut, x: number, y: number, z: number, scale = 1) {
  m.at(
    [x, y, z],
    -0.62,
    () => {
      m.post(gold, 0, 0.88, 0, 0.05, 1.76, 0.045, 5)
      m.post(paper, 0, 1.8, 0, 0.082, 0.12, 0.065, 5)
      m.quad(red, [0, 0.9, 0], [1.03, 1, 0.16], [1.03, 1.76, 0.16], [0, 1.7, 0])
      for (const y of [1, 1.76]) m.tri(red, [1.03, y, 0.16], [1.03, 1.38, 0.16], [1.69, y + 0.08, 0.05])
      m.tri(gold, [0.17, 1.08, 0.036], [0.84, 1.38, 0.15], [0.17, 1.57, 0.036])
    },
    scale,
  )
}

export function cap(m: Cut, x: number, y: number, z: number, angle: number) {
  // A visitor's red sun cap, left on its own.
  m.at([x, y, z], angle, () => {
    m.surface = tile.enamelRed
    m.post(red, 0, 0.066, 0, 0.15, 0.13, 0.1, 7)
    m.disc(red, 0, 0.018, 0.13, 0.16, 0.16, 8)
    m.surface = tile.enamel
    m.panel(paper, 0, 0.065, 0.138, 0.068, 0.06)
  })
}

export function spill(m: Cut, x: number, y: number, z: number, angle: number, scale: number) {
  m.at(
    [x, y, z],
    angle,
    () => {
      m.disc('#910914', 0, 0, 0, 0.68, 0.49, 17, 0.35)
      m.disc('#690513', 0, 0.005, 0, 0.49, 0.36, 11, 0.42)
      for (let j = 0; j < 4; j++) {
        m.disc(
          '#a70d14',
          0.19 * Math.cos(j * 4),
          0.004,
          0.61 + j * 0.25,
          0.09 - j * 0.014,
          0.17 - j * 0.03,
          6,
          0.23,
        )
      }
    },
    scale,
  )
}

export function rail(m: Cut, x: number, y: number, z: number, width: number, bays: number, angle = 0) {
  m.at([x, y, z], angle, () => {
    m.box(sea, 0, 0.49, 0, width, 0.1, 0.11)
    m.box(ink, 0, 0.99, 0, width, 0.14, 0.16)
    m.box(gold, 0, 1.08, 0, width + 0.09, 0.09, 0.18)
    for (let i = 0; i <= bays; i++) {
      const dx = width * (i / bays - 0.5)
      m.box(paper, dx, 0.48, 0, 0.12, 0.96, 0.12)
      if (!m.night) m.box(blue, dx, 0.12, 0, 0.17, 0.24, 0.17)
    }
  })
}

export function planks(m: Cut, width: number, depth: number, y: number) {
  m.box(ink, 0, y - 0.22, 0, width, 0.36, depth)
  m.box(red, 0, y - 0.16, 0, width + 0.03, 0.13, depth + 0.03)
  const n = Math.ceil(depth / 0.31),
    d = depth / n
  for (let i = 0; i < n; i++) {
    const z = -depth / 2 + (i + 0.5) * d
    m.at([0, y, z], 0, () => m.panel(i % 3 ? '#ffca76' : '#ffdd91', 0, 0, 0, width, d + 0.001), 1, 0, -PI / 2)
  }
}
