import { Cut, arc, gold, green, lime, orange, paper, PI, random, red, tau, tile, type V } from './ink.ts'
import { hallPoint, hallX, hallZ, yaw } from './hall.ts'
import { crowns, footprint } from './plates.ts'

export function slab(m: Cut, x: number, z: number, w: number, d: number, grass = false) {
  m.surface = grass ? tile.lawn : tile.walk
  const a = x - w / 2,
    b = x + w / 2,
    c = z + d / 2,
    e = z - d / 2,
    y = grass ? 0 : 0.044
  m.quad(paper, [a, y, c], [b, y, c], [b, y, e], [a, y, e])
  m.surface = tile.enamel
}

function avenue(m: Cut, x: number, z: number, length: number, turn = 0) {
  m.at([x, 0, z], turn, () => {
    for (let i = 0; i < length; i += 6) slab(m, i + 3, 0, 6, 7.2)
    for (const s of [-1, 1]) {
      m.box('#b47e56', length / 2, 0.012, s * 3.61, length, 0.09, 0.46)
      for (let i = 0; i < length; i++)
        m.box(i % 4 ? '#e59462' : '#ffcc79', i + 0.5, 0.05, s * 3.61, 0.945, 0.037, 0.37)
      m.box('#fff7ca', length / 2, 0.053, s * 3.22, length, 0.016, 0.14)
    }
  })
}
export function terrain(m: Cut) {
  slab(m, 0, 0, 360, 360, true)
  avenue(m, -24, 24, 48)
  avenue(m, 24, 24, 42, PI / 2)
  avenue(m, -22, 20, 36, PI / 2)
  avenue(m, -22, 28, 12, -PI / 2)
  m.disc('#c07151', -22, 0.031, 40, 4.42, 4.42, 28)
  m.surface = tile.walk
  m.disc(paper, -22, 0.043, 40, 4.11, 4.11, 28)
  m.surface = tile.enamel
  slab(m, 24, 24, 7.2, 7.2)
  slab(m, 0, 19.2, 8, 2.44)
  // The inlaid sun at the entrance
  m.at([hallX, 0, hallZ], yaw, () => {
    for (const [r, y, col] of [
      [12.4, 0.054, '#c07151'],
      [12.18, 0.056, '#fff2c0'],
      [11.82, 0.058, '#f4ba7d'],
      [11.48, 0.06, paper],
    ] as const) {
      if (col === paper) m.surface = tile.walk
      m.disc(col, 0, y, 4.5, r, r, 48)
    }
    m.surface = tile.enamel
    for (const [r, y, col] of [
      [2.88, 0.062, '#fff1c6'],
      [2.67, 0.064, orange],
      [2.49, 0.066, gold],
      [1.93, 0.068, '#ffe792'],
    ] as const)
      m.disc(col, 0, y, 12, r, r, 32)
    m.surface = tile.print
    m.quad(paper, [-1.34, 0.07, 13.34], [1.34, 0.07, 13.34], [1.34, 0.07, 10.66], [-1.34, 0.07, 10.66], footprint)
    m.surface = tile.enamel
  })
  const r = random(27)
  for (let j = 0; j < 20; j++) {
    const a = r() * tau,
      t = 5 + r() * 10
    m.disc(
      j % 3 ? '#a4d558' : '#b9df65',
      Math.sin(a) * t,
      0.002 + j * 0.0005,
      Math.cos(a) * t,
      1 + r() * 2,
      1 + r() * 2,
      13,
      0.3,
    )
  }
  // A sandy glade and a blue oxbow
  for (const [x, z, rx, rz] of [
    [0, 4, 10, 6],
    [2, 11, 6, 4],
    [0, 15, 4, 3.7],
  ] as const) {
    m.disc('#cddd73', x, 0.015 + z * 0.0003, z, rx * 1.08, rz * 1.08, 24, 0.15)
    m.disc('#eedd89', x, 0.022 + z * 0.0003, z, rx, rz, 24, 0.15)
  }
  for (const [x, z, rx, rz] of [
    [5, -8, 8, 5.4],
    [-10, -6, 4, 3],
    [-3, -8, 6.5, 3.5],
  ] as const) {
    for (const [i, col] of ['#8ac64b', '#f9dc86', '#fff3ba', '#70e1d2', '#1ac9c8', '#10adc0'].entries()) {
      m.disc(col, x, 0.032 + i * 0.005 + x * 0.0002, z, rx * (1.2 - i * 0.064), rz * (1.2 - i * 0.078), 36, 0.18)
    }
    for (let j = 0; j < 12; j++)
      m.box(
        j % 3 ? '#a2f4dd' : '#67dcd6',
        x + (r() - 0.5) * rx,
        0.065,
        z + (r() - 0.5) * rz,
        1.4 * r(),
        0.004,
        0.083,
      )
  }
  for (let i = 0; i < 80; i++) {
    const x = r() * 24 - 12,
      z = r() * 18 - 1
    if (x * x * 0.4 + (z - 5) ** 2 < 29)
      m.disc(i % 3 ? '#e0c270' : '#fff3ad', x, 0.041, z, 0.07 + r() * 0.29, 0.08, 6)
  }
}

function fronds(m: Cut, x: number, y: number, z: number, seed: number, small = false) {
  const rng = random(seed)
  const n = small ? 7 : 11
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n + rng() * 0.2,
      len = 0.65 + rng() * 0.34,
      up = i % 3 === 0 ? 1.82 : 1,
      fall = i % 3 === 0 ? 0.39 : 1.4
    const light = [lime, '#50b737', '#91cc39', '#60bf35'][i % 4]!,
      dark = ['#248f45', '#17885c', '#45a22f'][i % 3]!
    const pt = (t: number, dx: number, dy: number): V => {
      const d = 3.56 * t * len
      return [
        x + d * Math.sin(a) + dx * Math.cos(a),
        y + up * t * (3.18 - 3 * t) - fall * t * t + dy,
        z + d * Math.cos(a) - dx * Math.sin(a),
      ]
    }
    for (const side of [-1, 1]) {
      const color = side === 1 ? light : dark
      const parts = small ? 2 : 5
      for (let j = 0; j < parts; j++) {
        const t = j / parts,
          b = t + 1 / parts,
          w = 0.68 * Math.sin(t * PI),
          v = 0.68 * Math.sin(b * PI)
        const edge = pt(t, w * side, -w * 0.5),
          tip = pt(b, v * side, -v * 0.5)
        if (!small && j > 0 && j < 4) {
          const cut = pt(t + 0.013, w * side * 0.65, -w * 0.37)
          m.tri(color, pt(t, 0, 0), edge, cut)
          m.quad(color, pt(t, 0, 0), cut, tip, pt(b, 0, 0))
        } else m.quad(color, pt(t, 0, 0), edge, tip, pt(b, 0, 0))
      }
    }
  }
}
function palm(m: Cut, seed: number) {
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
  for (let i = 0; i < 3; i++) m.post(i % 2 ? orange : gold, 0.84 + i * 0.22, 5.48, 0.22, 0.16, 0.36, 0.21, 5)
}
function rock(m: Cut, x: number, z: number, h: number) {
  m.at(
    [x, 0, z],
    x * 3,
    () => {
      m.lathe(
        (i, j) => (j ? '#d7c087' : i % 2 ? '#928471' : '#ac9f7d'),
        [
          [0, 0.99, 0.88],
          [0.85, 0.85, 0.74, 0.13],
          [1.2, 0.48, 0.42, 0.2, 0.08],
        ],
        6,
      )
    },
    h,
  )
}
function shrub(m: Cut, x: number, z: number, size: number, i: number) {
  m.at(
    [x, 0, z],
    i * 2,
    () => {
      m.lathe(
        (_, j) => (j ? (i % 2 ? '#4cbb45' : '#83cd38') : green),
        [
          [0, 0.86, 0.8],
          [0.51, 1, 0.94],
          [1.14, 0.6, 0.53, 0.1],
        ],
        6,
      )
      if (i % 4 !== 0)
        for (let j = 0; j < 4; j++) {
          const [s, c] = arc(j, 4)
          m.post(i % 3 ? (j % 2 ? red : orange) : gold, s * 0.55, 1.1, c * 0.6, 0.14, 0.28, 0.22, 4)
        }
    },
    size,
  )
}
export function planting(m: Cut) {
  const r = random(51)
  const palms = [
    [-13, 12, 0.93],
    [-14, 9, 0.62],
    [-14, -12, 1.3],
    [-12, -10, 0.86],
    [-7, -14, 0.9],
    [10, -14, 1.12],
    [14, -10, 1.32],
    [13, 2, 1.07],
    [14, 5, 0.72],
    [14, 13, 0.87],
    [-27, -2, 1.18],
    [-28, 2, 0.75],
    [-26, -11, 1.08],
    [-17, -21, 1.35],
    [-37, 5, 0.78],
    [-51, 15, 1.26],
    [-47, 26, 1.16],
    [-39, 32, 0.92],
    [-34, 36, 0.98],
    [-29, 40, 0.86],
    [-27, 44, 1.18],
    [-15, 34, 0.67],
    [-9, 36, 1.02],
    [-2, 38, 0.94],
    [6, 31, 1.21],
    [16, 32, 1.15],
    [28, 30, 0.91],
    [31, 23, 1.26],
    [29, 16, 0.73],
    [30, 7, 1.24],
    [29, -6, 0.96],
  ]
  for (const [i, p] of palms.entries()) {
    const [x, z, size] = p as V
    m.at([x, 0, z], r() * tau, () => palm(m, i * 129 + 3), size)
    for (let j = 0; j < 4; j++) shrub(m, x + r() * 3 - 1.5, z + r() * 3 - 1.5, 0.5 + r() * 0.55, j + i)
  }
  for (const [x, z] of [
    [-11, 13],
    [-14, -9],
    [-3, -13],
    [8, -13],
    [13, -6],
    [14, 1],
    [13, 11],
    [-9, -3],
  ] as const) {
    for (let j = 0; j < 6; j++) rock(m, x + r() * 4 - 2, z + r() * 2 - 1, 0.36 + r() * 1.22)
  }
  // Edge groves are planted in islands so the lawn stays readable at map scale.
  for (const [x, z] of [
    [-30, -9],
    [-43, -1],
    [-51, 7],
    [-55, 20],
    [-19, -24],
    [-8, -24],
    [3, -23],
    [14, -23],
    [21, -21],
    [33, -6],
    [34, 6],
    [32, 18],
    [32, 29],
    [14, 39],
    [4, 44],
    [-12, 47],
    [-40, 38],
  ] as const) {
    for (let i = 0; i < 6; i++) {
      const a = x + r() * 11 - 5.5,
        b = z + r() * 7 - 3.5,
        s = 0.58 + r() * 1.15
      if (!m.night) {
        m.disc(i % 2 ? '#8ac740' : '#9dd73f', a, 0.007 + i * 0.004, b, 3.18 * s, 2.66 * s, 15, 0.22)
        for (let j = 0; j < 3; j++) {
          const [u, v] = arc(i * 3 + j * 2, 9)
          m.disc(j === 0 ? '#fff6bc' : '#fbe937', a + u * 2.96 * s, 0.034, b + v * 2.52 * s, 0.147, 0.144, 6)
        }
      }
      m.at(
        [a, 0, b],
        yaw,
        () => {
          m.post('#975638', 0, 1.43, 0, 0.24, 2.86, 0.15, 6)
          if (i % 2 === 0) m.at([1, 0, 0.45], i, () => fronds(m, 0, 0.45, 0, i, true), 0.62)
          else shrub(m, 0.44, 0.57, 0.84, i)
          if (!m.night) {
            m.beam('#a86730', [0, 1.42, 0], [1.33, 2.53, 0], 0.19)
            m.beam('#a86730', [0, 1.85, 0], [-1.07, 2.85, 0], 0.16)
            const w = 5.81 + Math.sin(a) * 0.88,
              h = 6.42 + Math.sin(b) * 0.63
            m.at([0, 3.56, 0], 0, () => m.label(crowns[i % 3]!, 0, 0, 0, w, h), 1, 0, 0.051)
          } else {
            for (let j = 0; j < 4; j++) {
              const [sa, ca] = arc(j, 3),
                h = j < 3 ? 2.58 : 3.87
              const X = j < 3 ? sa * 1.24 : 0,
                Z = j < 3 ? ca * 1.24 : 0
              m.lathe(
                green,
                [
                  [h - 0.69, 1.26, 1.14, X, Z],
                  [h, 1.76, 1.72, X, Z],
                  [h + 1.33, 0.94, 0.93, X - 0.21, Z + 0.18],
                ],
                6,
              )
            }
          }
        },
        [s, Math.min(1.54, s), s],
      )
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = r() * 78 - 51,
      z = r() * 71 - 26
    if (x < -40 || z > 33 || z < -20 || x > 28)
      m.at([x, 0, z], r() * tau, () => fronds(m, 0, 0.46, 0, i, true), 0.31 + r() * 0.48)
  }
  for (let i = 0; i < 71; i++) {
    const x = r() * 30 - 15,
      z = r() * 30 - 15
    if ((Math.abs(x) > 10 || Math.abs(z) > 11) && (Math.abs(x) > 5 || z < 0))
      m.at([x, 0, z], r() * tau, () => fronds(m, 0, 0.51, 0, i, true), 0.27 + r() * 0.26)
  }
  for (const [x, z] of [
    [-14, -0.8],
    [-11, -1],
    [5, -14],
    [15, -3],
    [13, 9],
    [-10.7, 14.2],
    [8, 14.4],
  ] as const) {
    for (let j = 0; j < 6; j++) shrub(m, x + r() * 3 - 1.5, z + r() * 2 - 1, 0.34 + 0.42 * r(), j + 1)
  }
  for (const s of [-1, 1]) {
    const [x, z] = hallPoint(s * 12.71, 6.89)
    m.at([x, 0, z], s * 1.2, () => palm(m, 18), 0.91)
    for (let i = 0; i < 12; i++) {
      const [a, b] = hallPoint(s * (6.51 + i * 0.58), 6.92 + r() * 0.64)
      shrub(m, a, b, 0.66 + r() * 0.5, i)
    }
  }
  for (let i = 0; i < 44; i++) {
    const x = -16 + i * 0.91
    if (i % 10 < 7) shrub(m, x, 28.6 + r() * 0.46, 0.49 + r() * 0.37, i)
  }
}
