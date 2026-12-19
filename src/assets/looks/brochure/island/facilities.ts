import { Cut, blue, cream, glass, gold, green, ink, lime, mint, paper, PI, red, sea, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { flag, roof, shade } from './arrival.ts'

type Point = readonly [number, number]
export const tourRoute: Point[] = [
  [-98, -54],
  [-68, -75],
  [64, -75],
  [106, -58],
  [136, -25],
  [136, 25],
  [101, 68],
  [52, 78],
  [-39, 78],
  [-76, 57],
  [-98, 24],
  [-98, -54],
]
export const walkRoute: Point[] = [
  [-160, 26],
  [-90, -16],
  [-40, 16],
  [10, 14],
  [69, -36],
  [105, -29],
  [143, 5],
]

// Share each mitre across the two segments and all bands. In particular
// the two tyre prints continue around every corner without extra decals.
function road(m: Cut, route: readonly Point[], track = false) {
  const normal = ([x, z]: Point, [a, b]: Point) => {
    const length = Math.hypot(a - x, b - z)
    return [(b - z) / length, (x - a) / length] as const
  }
  const last = route.length - 1
  const edges = route.map((p, i) => {
    const [a, b] = normal(route[i - 1] ?? route[track ? last - 1 : 0]!, i === 0 && !track ? route[1]! : p)
    const [c, d] = normal(i === last && !track ? route[last - 1]! : p, route[i + 1] ?? route[track ? 1 : last]!)
    const k = 1 / (1 + a * c + b * d)
    return (w: number): V => [p[0] + (a + c) * w * k, 0.026, p[1] + (b + d) * w * k]
  })
  const offsets = track ? [-11, -8, -6, -4, 4, 6, 8, 11] : [-7, -5, 5, 7]
  const print = track
    ? ['#b67337', '#ffca6a', '#db9b54', '#ffca6a', '#db9b54', '#ffca6a', '#b67337']
    : [cream, paper, cream]
  for (let j = 0; j < last; j++) {
    const a = edges[j]!,
      b = edges[j + 1]!
    for (const [i, col] of print.entries()) {
      const l = offsets[i]!,
        r = offsets[i + 1]!
      m.quad(col, a(l), a(r), b(r), b(l))
    }
  }
}
export function paths(m: Cut, name: 'track' | 'locked' | 'roam') {
  if (name === 'track') return road(m, tourRoute, true)
  if (name === 'locked') {
    road(m, [
      [-149, 51],
      [158, 51],
    ])
    road(m, [
      [-10, -68],
      [-10, 88],
    ])
  } else {
    road(m, walkRoute)
    road(m, [
      [-40, 16],
      [-5, 65],
      [64, 99],
    ])
  }
}
export function border(m: Cut, moat: boolean) {
  // Centre the edge on local X. Keep the two along the same run at different offsets.
  if (moat) {
    for (const [w, c, y] of [
      [22, cream, 0],
      [17, sea, 0.07],
      [14, glass, 0.14],
      [11, blue, 0.21],
    ] as const)
      flat(m, c, 0, y, 0, 320, w)
    for (let i = 0; i < 15; i++) flat(m, mint, (i - 7) * 21, 0.28, Math.sin(i * 4) * 4, 8, 1.7)
  } else {
    m.box(ink, 0, 4, 0, 320, 6, 1)
    for (const y of [2, 7]) m.box(blue, 0, y, 0, 320, 1.8, 2)
    for (let j = -8; j <= 8; j++) {
      m.box(paper, j * 19.75, 5, 0, 4, 10, 4)
      m.box(gold, j * 19.75, 10, 0, 4, 1.5, 4)
    }
  }
}

export function field(m: Cut, grown: boolean, far: boolean) {
  flat(m, '#965638', 0, 0, 0, 85, 57)
  for (let j = -3; j <= 3; j++) {
    const z = j * 7.8
    flat(m, '#cf8443', 0, 0.01, z, 82, 6)
    flat(m, grown ? green : lime, 0, 0.02, z, 80, grown ? 6 : 1.8)
    for (let i = -5; i <= 5; i++) {
      const x = i * 7.4
      if (grown) {
        m.lathe(
          (k, t) => (t === 0 ? '#4aaa41' : k % 2 ? lime : '#dded59'),
          [
            [0, 1, 1, x, z],
            [4, 4, 3.6, x, z],
            [6 + (i % 2), 2, 2, x, z],
          ],
          far ? 4 : 6,
        )
      } else
        for (const s of [-1, 1]) {
          m.tri(lime, [x, 0, z], [x, 2, z + 1.9], [x + 3 * s, 3, z])
        }
    }
  }
  m.shadowShape((p) => {
    if (grown) for (let j = -3; j <= 3; j++) flat(p, ink, 0, 3, j * 7.8, 80, 4)
  })
}

function gable(m: Cut, w: number, d: number, h: number, c: string) {
  m.box(cream, 0, h / 2, 0, w, h, d)
  m.box(sea, 0, 1, 0, w + 1, 2, d + 1)
  m.box(paper, 0, h, 0, w + 4, 2, d + 4)
  roof(m, c, 0, h + 1, 0, w + 6, d + 6, 9)
}

export function stalls(m: Cut, stable: boolean) {
  const w = stable ? 60 : 41
  gable(m, w, 23, 16, stable ? '#ba5343' : gold)
  for (let i = -1; i <= 1; i++) {
    const x = i * w * 0.32
    m.box(ink, x, 7, 11.6, w * 0.26, 14, 1)
    m.box(paper, x + w * 0.14, 7, 12.4, 1, 15, 1)
    if (!stable) {
      m.box(gold, x, 12, 12.3, w * 0.23, 2, 1)
      m.box(glass, x, 5, 12.3, w * 0.2, 4, 1)
    }
    if (stable) {
      m.box('#ae6933', x, 4, 12.5, 16, 8, 1)
      for (const s of [-1, 1]) m.beam(cream, [x - 8 * s, 1, 13], [x + 8 * s, 7, 13], 1.2)
      m.box(paper, x, 8, 13, 16, 1, 2)
    }
  }
  for (const s of [-1, 1]) {
    m.box(sea, (s * w) / 2, 10, 0, 1, 4, 15)
    for (const z of [-5, 0, 5]) m.box(paper, (s * w) / 2, 10, z, 1.2, 5, 1)
  }
  m.box(stable ? gold : sea, 0, 15, 13, w + 1, 2, 2)
  if (stable) {
    for (const x of [-28, -20]) m.box(gold, x, 3, 19, 7, 6, 7)
    m.box('#edb635', -24, 8, 20, 7, 5, 7)
    m.at([0, 20, 7], 0, () => {
      m.box(cream, 0, 1, 0, 16, 11, 2)
      for (const s of [-1, 1]) m.box(sea, s * 4, 2, 1, 3, 6, 2)
      m.box(sea, 0, -1, 1, 9, 3, 2)
    })
  }
  m.shadowShape((p) => p.box(ink, 0, 10, 0, w, 20, 24))
}
export function saddle(m: Cut) {
  m.box(red, 0, 2.96, -0.44, 2.48, 0.36, 1.65)
  m.box('#9c4928', 0, 3.24, -0.44, 1.75, 0.42, 1.36)
  for (const s of [-1, 1]) {
    m.box(gold, 0, 3.5, -0.44 + s * 0.66, 1.72, 0.51, 0.29)
    m.box(red, 1.14 * s, 2.58, -0.44, 0.23, 1, 1.64)
    m.box(gold, 1.28 * s, 2.29, -0.44, 0.21, 0.29, 1.68)
    m.box(ink, 1.29 * s, 2.22, -0.32, 0.24, 1.74, 0.32)
    m.box(gold, 1.29 * s, 1.44, -0.32, 0.44, 0.18, 0.66)
  }
}
export function lodge(m: Cut) {
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) m.beam('#934535', [s * 15, 0, t * 12], [s * 10, 21, t * 8], 3)
    m.beam(cream, [s * 14, 2, 11], [-s * 10, 18, 9], 2)
  }
  m.box(cream, 0, 18, 0, 33, 2, 27)
  m.box('#b3562f', 0, 22, 0, 26, 7, 20)
  m.box(ink, 0, 28, 0, 24, 6, 18)
  roof(m, '#ee682f', 0, 31, 0, 34, 29, 12)
  flag(m, 0, 42, 0, gold)
  for (let j = 0; j < 7; j++) m.box(gold, 17 - j * 0.56, j * 2.8, 0, 1.6, 1.5, 9)
  m.shadowShape((p) => p.box(ink, 0, 26, 0, 30, 17, 24))
}

export function fuel(m: Cut) {
  flat(m, cream, 0, 0, 0, 27, 23)
  for (const s of [-1, 1]) {
    m.post(red, s * 6, 7, 0, 5.6, 14)
    for (const y of [3, 10]) m.post(paper, s * 6, y, 0, 5.7, 2)
    m.post(gold, s * 6, 14, 0, 5.6, 1)
    m.post(sea, s * 6, 15, 2, 1.5, 2)
  }
}

export function shelter(m: Cut) {
  m.post(cream, 0, 6, 0, 19, 12, 19, 12)
  m.post(glass, 0, 10, 0, 19.2, 4, 19.2, 12)
  m.lathe(
    blue,
    [
      [12, 22, 22],
      [18, 19, 19],
      [23, 10, 10],
      [24, 4, 4],
    ],
    12,
  )
  m.box(paper, 0, 25, 0, 17, 2, 5)
  m.box(paper, 0, 25, 0, 5, 2, 17)
  m.box(sea, 0, 5, 18, 9, 10, 4)
  m.box(gold, 0, 10, 20, 13, 1, 5)
  for (const s of [-1, 1]) m.box(paper, s * 4, 4, 20, 1, 8, 1)
  m.shadowShape((p) => p.post(ink, 0, 9, 0, 19, 18, 16, 8))
}

// Parked vehicles share the gold canopy with the safari taxis.
export function taxi(m: Cut) {
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      m.at([s * 6, 3, t * 7], 0, () => m.post(ink, 0, 0, 0, 3.3, 3, 3.3, 8), 1, PI / 2)
      m.box(sea, s * 5, 9, t * 5 - 1, 1, 6, 1)
    }
  m.box(red, 0, 5, 0, 12, 5, 23)
  m.box(glass, 0, 9, -1, 10, 5, 10)
  m.box(gold, 0, 12, -1, 13, 2, 14)
  for (const s of [-1, 1]) {
    m.box(cream, 6 * s, 5, 0, 0.6, 1.5, 19)
    m.box(ink, s * 5, 9, -1, 1, 6, 1)
    for (const t of [-1, 1]) m.box(cream, s * 7.5, 3, t * 7, 1, 2, 2)
  }
  m.box(ink, 0, 5, 11.8, 11, 3, 1)
  for (const s of [-1, 1]) m.box(paper, s * 4, 5.4, 12.5, 2.7, 2.4, 1)
  m.shadowShape((p) => p.box(ink, 0, 5, 0, 13, 9, 23))
}

export function escapeStand(m: Cut, boat: boolean) {
  flat(m, '#c58043', 0, 0, 0, 44, 59)
  for (const s of [-1, 1]) {
    m.box(paper, s * 19, 7, -13, 3, 14, 3)
    m.box(paper, s * 19, 7, 4, 3, 14, 3)
  }
  for (let j = -3; j <= 3; j++) m.box(j % 2 ? blue : paper, j * 6, 15, -11, 6, 2, 29)
  flag(m, 19, 14, 0)
  if (boat) {
    m.lathe(
      (_, j) => (j ? paper : red),
      [
        [0, 5, 12, 0, 13],
        [5, 9, 16, 0, 13],
        [8, 10, 16, 0, 13],
      ],
      9,
    )
    m.disc(blue, 0, 8.1, 13, 6, 12, 10)
    m.box(ink, 0, 16, 13, 1, 20, 1)
    m.tri(gold, [0, 26, 13], [0, 10, 13], [0, 10, 27])
  } else m.at([0, 0, 13], 0, () => taxi(m))
}

export function restaurant(m: Cut) {
  m.at([0, 0, -9], 0, () => gable(m, 44, 21, 13, red))
  for (let j = -4; j <= 4; j++) {
    m.box(j % 2 ? red : paper, j * 5, 11, 6, 5, 2, 10)
    m.box(glass, j * 5, 6, 1.7, 4, 6, 1)
  }
  for (const s of [-1, 1]) {
    shade(m, s * 16, 16, s > 0 ? red : gold)
    m.post(cream, s * 16, 2, 16, 4, 0.7, 4, 8)
    for (const t of [-1, 1]) m.box(red, s * 16 + t * 5, 1, 16, 2, 2, 3)
    m.box(blue, s * 22, 7, -9, 1, 5, 16)
  }
  // Two giant pieces of brass cutlery stand out over the roof.
  m.at([0, 20, -9], PI / 4, () => {
    for (const s of [-1, 1]) m.box(gold, s * 5, 6, 0, 2, 15, 2)
    m.box(gold, -5, 13, 0, 9, 3, 2)
    for (const x of [-8, -5, -2]) m.box(gold, x, 17, 0, 1.8, 7, 2)
    m.post(gold, 5, 17, 0, 4, 8, 3, 7)
  })
  m.shadowShape((p) => p.box(ink, 0, 9, -9, 44, 18, 21))
}
