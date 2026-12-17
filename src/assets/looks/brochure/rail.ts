import { Cut, arc, brick, blue, cream, glass, gold, ink, lemon, paper, PI, red, sea, tile } from './ink.ts'
import { arrow, banner, stripe, warning } from './plates.ts'

function beacon(m: Cut, x: number, h: number, z: number) {
  m.post(ink, x, h - 0.21, z, 0.27, 0.2)
  m.surface = tile.stop
  m.post(red, x, h + 0.06, z, 0.22, 0.38, 0.18)
  m.surface = tile.enamel
}

function gate(m: Cut) {
  for (const s of [-1, 1]) {
    const x = s * 4.34
    m.box(ink, x, 2.93, 0, 1.32, 5.86, 1.57)
    m.box(cream, x, 3, 0, 1.18, 5.84, 1.68)
    m.box(glass, x, 2, 0.86, 0.93, 4, 0.16)
    m.box(sea, x, 0.59, 0, 1.49, 1.18, 1.97)
    m.box(gold, x, 5.3, 0, 1.47, 0.43, 1.84)
    m.box(ink, x, 5.86, 0, 1.58, 0.28, 1.97)
    beacon(m, x, 6.26, 0.53)
    for (const y of [1.3, 4.13]) m.box(ink, x - s * 0.43, y, 0.84, 0.8, 0.43, 0.46)
    m.at([s * 3.79, 0, 0.86], m.night ? s * (s > 0 ? 1.11 : 0.98) : 0, () => {
      m.at(
        [0, 0, 0],
        0,
        () => {
          const mid = -s * 1.86
          m.box(ink, mid, 1.94, 0, 3.79, 3.53, 0.24)
          for (let j = 0; j < 7; j++) {
            const u = -s * (j + 0.5) * 0.53
            m.box(j % 2 ? red : brick, u, 1.91, 0.14, 0.49, 3.45, 0.06)
            m.box(sea, u, 4.17, 0, 0.11, 1.59, 0.18)
          }
          for (const y of [0.28, 3.67, 4.84]) m.box(sea, mid, y, 0, 3.77, 0.24, 0.51)
          for (const u of [0.11, 3.61]) m.box(ink, -s * u, 2.52, 0.2, 0.24, 4.87, 0.24)
          m.beam(ink, [-s * 0.19, 0.37, 0.2], [-s * 3.56, 3.55, 0.2], 0.26)
          m.label(stripe, mid, 3.68, 0.31, 3.7, 0.46)
          m.label(s < 0 ? warning : banner, mid, 2.04, 0.43, 1.61, 2.18)
          for (const u of [0.11, 3.61])
            for (const h of [0.53, 3.32, 4.82]) m.box(gold, -s * u, h, 0.38, 0.13, 0.13, 0.12)
        },
        1,
        m.night ? s * (s > 0 ? 0.056 : 0.032) : 0,
      )
    })
  }
}
export function enclosure(m: Cut) {
  for (let i = 0; i < 4; i++)
    m.at([0, 0, 0], (i * PI) / 2, () => {
      m.at([0, 0, 18], 0, () => {
        if (!i) gate(m)
        for (let k = 0; k < 6; k++) {
          const x = -18 + k * 6
          if (i || x !== 0) {
            m.box(ink, x, 2.15, 0, 0.42, 4.31, 0.46)
            m.box(sea, x, 2.08, 0.19, 0.28, 4.1, 0.24)
            m.box('#477472', x, 0.61, 0, 0.73, 1.22, 0.85)
            m.box(gold, x, 4.06, 0, 0.55, 0.33, 0.58)
            m.box(ink, x, 4.35, 0, 0.61, 0.21, 0.61)
            m.beam(sea, [x, 4.3, 0], [x, 4.82, -0.53], 0.22)
            m.beam(ink, [x, 0.33, 0.88], [x, 2.78, 0.18], 0.22)
          }
          const w = i === 0 && (x === -6 || x === 0) ? 2 : 6,
            mid = x === 0 ? x + 6 - w / 2 : x + w / 2
          m.box(sea, mid, 0.45, 0, w, 0.88, 0.54)
          m.box(cream, mid, 0.9, 0, w, 0.16, 0.62)
          for (const y of [1.41, 2.27, 3.12, 4.03, 4.72])
            m.box(ink, mid, y, y > 4.5 ? -0.41 : 0, w, y === 4.03 ? 0.23 : 0.117, 0.15)
          m.box('#53a7a7', mid, 4.15, 0, w, 0.066, 0.18)
          for (let u = 0.75; u < w; u += 1.5) m.box(sea, mid - w / 2 + u, 2.48, 0, 0.058, 3.1, 0.093)
        }
      })
    })
}

export const lamps = [
  [-12.9, 27.84],
  [-6, 20.18],
  [4, 27.85],
  [15, 20.06],
  [27.89, 21],
  [20.11, 8],
  [-18.11, 11],
  [-25.95, 31.21],
] as const
export function promenade(m: Cut) {
  for (const [i, [x, z]] of lamps.entries())
    m.at([x, 0, z], i > 3 ? PI / 2 : 0, () => {
      m.post(sea, 0, 0.49, 0, 0.28, 0.98, 0.21)
      m.post(gold, 0, 1.06, 0, 0.21, 0.17)
      m.post(ink, 0, 2.72, 0, 0.108, 3.42, 0.086)
      m.post(gold, 0, 4.4, 0, 0.28, 0.21, 0.4)
      m.surface = tile.lit
      m.post(paper, 0, 4.87, 0, 0.36, 0.8, 0.59)
      m.surface = tile.enamel
      for (let j = 0; j < 5; j++) {
        const [s, c] = arc(j, 5)
        m.beam(ink, [s * 0.39, 4.47, c * 0.39], [s * 0.62, 5.28, c * 0.62], 0.055)
      }
      m.post(ink, 0, 5.27, 0, 0.65, 0.071)
      m.post(sea, 0, 5.39, 0, 0.78, 0.31, 0.21)
      m.post(red, 0, 5.61, 0, 0.16, 0.32, 0.057)
      m.box(gold, 0.63, 4.07, 0, 1.61, 0.065, 0.11)
      m.label(banner, 0.76, 3.03, 0, 1.08, 1.89)
      if (i === 0 || i === 3) m.label(arrow, -0.82, 3.77, 0, 1.52, 0.64)
    })
  for (const x of [-13, -9, 9, 13])
    m.at([x, 0, 28.12], 0, () => {
      for (const s of [-1, 1]) {
        m.box(sea, s * 0.94, 0.29, 0, 0.14, 0.58, 0.64)
        m.box(sea, s * 0.94, 0.81, 0.31, 0.14, 0.76, 0.12)
      }
      for (let i = 0; i < 3; i++) m.box(i ? red : brick, 0, 0.58, i * 0.22 - 0.22, 2.63, 0.09, 0.18)
      for (let i = 0; i < 2; i++) m.box(i ? red : brick, 0, 0.88 + i * 0.25, 0.28, 2.63, 0.2, 0.11)
    })
  m.post(sea, 15, 2.32, 27.85, 0.096, 4.64)
  m.post(gold, 15, 4.67, 27.85, 0.166, 0.23)
  // Shade tables along the promenade.
  for (const [x, z, col] of [
    [-26.8, 35.7, red],
    [-17.48, 34.78, blue],
    [-10.6, 32.1, red],
    [15.9, 31, red],
    [29, 15.2, blue],
  ] as const) {
    m.at([x, 0, z], x, () => {
      m.disc('#eaba7b', 0, 0.035, 0, 2.23, 2.23, 18)
      m.post(paper, 0, 1.59, 0, 0.068, 3.18)
      m.post(cream, 0, 0.92, 0, 0.84, 0.14, 0.84, 12)
      for (let i = 0; i < 3; i++) {
        const [a, b] = arc(i, 3)
        m.post(sea, a * 1.33, 0.26, b * 1.33, 0.12, 0.52)
        m.post(col, a * 1.33, 0.54, b * 1.33, 0.37, 0.13)
      }
      m.lathe(
        (i) => (i % 2 ? col : paper),
        [
          [2.15, 1.97, 1.97],
          [2.38, 1.97, 1.97],
          [3.14, 0.11, 0.11],
        ],
        12,
        false,
      )
      m.post(gold, 0, 3.14, 0, 0.146, 0.16)
    })
  }
  if (m.night) {
    // Dropped maps. One has blown up against the broken gate.
    for (const [x, z, a] of [
      [-10.78, 22.86, 0.63],
      [-9.1, 24.73, 1.31],
      [-9.04, 25.32, 1.07],
      [-7.62, 24.28, 0.38],
      [1.27, 22.71, 1.32],
      [0.94, 21.06, -0.62],
      [-21.39, 29.32, 0.97],
      [-21.02, 29.58, 1.21],
      [-22.61, 29.53, 0.84],
    ] as const) {
      m.at(
        [x, 0.094, z],
        a,
        () => {
          m.box(cream, 0, 0, 0, 0.48, 0.68, 0.016)
          m.label(banner, 0, 0, 0.014, 0.44, 0.63)
          m.at([-0.235, 0, 0.005], -0.41, () => {
            m.box(paper, -0.182, 0, 0, 0.37, 0.68, 0.019)
            m.label(arrow, -0.175, 0.14, 0.012, 0.3, 0.14)
            for (let j = 0; j < 5; j++) m.box(ink, -0.19, -0.034 - j * 0.054, 0.012, 0.24, 0.015, 0.011)
          })
        },
        1,
        0,
        -PI / 2,
      )
    }
  }
  // Festoon between the two gate approach lights and their neighbours.
  for (const [x, z, len] of [
    [-12.9, 27.84, 16.9],
    [4, 27.85, 11],
  ] as const) {
    const h = (t: number) => 4.45 - 3.18 * t * (1 - t)
    const count = Math.round(len / 1.1)
    for (let j = 0; j < count; j++) {
      const t = j / count,
        b = (j + 1) / count
      m.beam(ink, [x + len * t, h(t), z], [x + len * b, h(b), z], 0.034)
      m.tri(
        [red, lemon, glass, paper][j % 4]!,
        [x + len * t, h(t), z],
        [x + len * b - 0.23, h(b), z],
        [x + len * t + 0.42, h(t) - 0.89, z + 0.17],
      )
    }
  }
}
