import { type Cut, PI, type V } from './ink.ts'
import { broadleaf, spray } from './foliage.ts'
import type { Landmark } from './land.ts'

function ledge(m: Cut, x: number, z: number, y: number, r: number, turf = false) {
  m.lathe(
    (i, j) =>
      j === 0
        ? '#784149'
        : j === 1
          ? i % 3
            ? '#c76b43'
            : '#e18f51'
          : j === 2
            ? '#ffd77c'
            : turf
              ? '#73be43'
              : '#e9a859',
    [
      [0, r, 0.81 * r, x, z],
      [y * 0.19, r * 0.95, r * 0.8, x, z],
      [y * 0.84, r * 0.73, r * 0.63, x - 0.1 * r, z],
      [y * 0.92, r * 0.75, r * 0.63, x - 0.1 * r, z],
      [y, r * 0.67, r * 0.56, x - 0.1 * r, z],
    ],
    7,
  )
}

function tree(m: Cut) {
  ledge(m, 0, 0, 6, 21, true)
  ledge(m, -16, 5, 3.8, 8)
  ledge(m, 12, 7, 3.1, 5)
  m.disc('#408248', 1, 6.03, 0, 10, 8, 8, 0.12)
  m.lathe(
    '#843c30',
    [
      [6, 4, 4],
      [9, 1.9, 1.7],
      [16, 1.22, 1.39, -1.8],
    ],
    7,
  )
  for (const side of [-1, 1]) {
    m.beam('#904124', [-1, 10, 0], [side * 8, 20, 0], 1.67)
    m.at([side * 6, 10, 0], side * 0.76, () => broadleaf(m, 0, false, true), [3.25, 2.6, 3.47])
    spray(m, side * 7, 6, 4, 4.4, 2)
  }
  m.at([-1, 10, -1], 1.83, () => broadleaf(m, 0), 3.43)
  m.at([-17, 3.8, 4], 0.77, () => broadleaf(m, 2), 1.23)
}

// A split buttress. A continuous ring from the left foot over to the
// right, with a dark soffit in front of the light ground seen through it.
function arch(m: Cut) {
  const sections = [
    [-27, 0, -10, 0],
    [-25, 9, -10, 8],
    [-22, 20, -8, 15],
    [-18, 25, -5, 17],
    [-9, 28, -2, 18],
    [2, 28, 3, 17],
    [11, 25, 7, 14],
    [17, 22, 9, 11],
    [22, 11, 11, 6],
    [26, 0, 10, 0],
  ] as const
  const rows = sections.map(([x, y, u, v]): V[] => [
    [x, y, -6],
    [x, y, 4],
    [0.82 * x + 0.18 * u, 0.82 * y + 0.18 * v, 5.2],
    [0.45 * x + 0.55 * u, 0.45 * y + 0.55 * v, 6],
    [u, v, 4],
    [u, v, -4],
    [0.55 * x + 0.45 * u, 0.55 * y + 0.45 * v, -6.2],
  ])
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1]!,
      b = rows[j]!
    const colours = [
      '#ecad59',
      '#ffdb84',
      j % 2 ? '#dd8542' : '#f0994c',
      '#b55639',
      '#65323a',
      '#ab5846',
      '#cc7842',
    ]
    for (const [i, col] of colours.entries()) {
      const k = (i + 1) % a.length
      m.quad(col, a[i]!, a[k]!, b[k]!, b[i]!)
    }
  }
  m.disc('#cc9456', 4, 1.09, -1, 20, 6.7, 8, 0.09)
  ledge(m, -20, 3, 5, 9)
  ledge(m, 21, 1, 7, 8)
  ledge(m, 13, 6, 3, 5)
  spray(m, -6, 28, 0, 5, 1.9)
  spray(m, 17, 1.07, 10, 3.4, 0.82)
  spray(m, -13, 1.07, 9, 2.5, 0.92)
  spray(m, -12, 26.8, 2, 4, 2.4)
}

function falls(m: Cut) {
  ledge(m, -3, -3, 22, 19, true)
  ledge(m, -14, -4, 29, 12, true)
  ledge(m, 11, 1, 14, 10)
  m.at([-15, 29, -4], 1, () => broadleaf(m, 1), 0.84)
  m.disc('#ffe098', 0, 1.3, 10, 17, 13, 13, 0.16)
  m.disc('#9bf7dc', 0, 1.33, 10, 15.4, 12, 13, 0.15)
  m.disc('#0eb1c1', 0, 1.36, 10, 14.3, 10.95, 13, 0.13)
  m.disc('#1088a3', -3, 22.04, -1, 6.34, 6.7, 10, 0.07)
  const pour = [
    [22.1, -1],
    [22.32, 8.8],
    [21, 11.4],
    [16.4, 12.4],
    [9, 13.7],
    [1.38, 15],
  ]
  const colours = ['#e7ffed', '#89f5e4', '#36c7cf', '#4adae0', '#1bb5c1', '#48e1d2', '#b2ffed']
  for (let j = 1; j < pour.length; j++) {
    const at = (i: number, k: number): V => [
      -3 + (i - 3.5) * (1.33 + k * 0.09) + 0.38 * Math.sin(i * 2 + k * 3),
      pour[k]![0]!,
      pour[k]![1]! + 0.47 * Math.sin(i * 3),
    ]
    for (const [i, c] of colours.entries()) {
      const a = at(i, j - 1),
        b = at(i + 1, j - 1),
        d = at(i, j),
        e = at(i + 1, j)
      m.tri(c, a, b, e)
      m.tri(j === 5 ? '#a3ffec' : i % 2 ? '#6bead9' : c, a, d, e)
      if ((i + j) % 3 === 0)
        m.tri('#d8fff4', [a[0], a[1], a[2] + 0.16], [a[0] + 0.36, a[1], a[2] + 0.19], [d[0], d[1], d[2] + 0.17])
    }
  }
  for (let i = 0; i < 7; i++)
    m.disc(i % 2 ? '#c2fff1' : '#fffbd6', i * 1.9 - 9, 1.41 + i * 0.02, 14.5 + Math.sin(2 * i), 2.4, 2.1, 7, 0.15)
  for (let i = 0; i < 9; i++) {
    const x = i * 1.54 - 9
    m.lathe(
      (_, j) => (j ? '#f5ffe2' : '#92eee2'),
      [
        [1.36, 1.94, 1.3, x, 15],
        [2.43 + 0.68 * Math.sin(i * 2), 1.59, 1.12, x, 15],
        [2.91 + 0.62 * Math.sin(i * 2), 0.78, 0.71, x, 15],
      ],
      5,
    )
  }
  spray(m, -12, 22, 1, 3.4, 1.8)
  spray(m, 9, 14, 1, 3.6, 2.3)
  ledge(m, 6, 12, 6, 5)
  ledge(m, -14, 11, 5, 4)
}

export function landmark(m: Cut, piece: Landmark) {
  m.at([piece.x, 0, piece.z], PI / 4, () => {
    m.disc('#fff9dc', 0, 0.782, 0, 31, 24, 15, 0.05)
    m.disc('#f9ce74', 0, 0.84, 0, 30, 23.2, 15, 0.05)
    m.disc('#ffdf8a', 0, 1.06, 0, 26, 20, 14, 0.12)
    if (piece.kind === 'arch') arch(m)
    else if (piece.kind === 'almond') tree(m)
    else falls(m)
  })
}
