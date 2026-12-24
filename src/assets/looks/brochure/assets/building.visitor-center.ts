import { portrait } from '../wildlife.ts'
import { mosaic } from '../approach.ts'
import {
  Cut,
  blue,
  cream,
  glass,
  gold,
  ink,
  instance,
  lemon,
  orange,
  paper,
  PI,
  red,
  sea,
  tile,
  type Press,
  define,
  badge,
  flat,
  type V,
  banner,
  cracks,
  reserve,
  title,
  welcome,
} from '../kit.ts'

function wing(m: Cut, side: number, variant: number) {
  const width = 9
  m.at([side * 8.25, 0, -0.6], (side * PI) / 5, () => {
    // A straight ticket counter finished by a semicircular return.
    m.box(cream, 0, 2, 0, width, 4, 7)
    m.box(glass, 0, 2.1, 0, width, 2.2, 7.1)
    for (const z of [1, -1])
      for (let i = -3; i <= 3; i++) {
        m.panel(ink, i * 1.27, 2.1, z * 3.61, 1.16, 1.98)
        m.panel(blue, i * 1.27, 2.67, z * 3.62, 1.13, 0.4)
        m.box(paper, i * 1.27 + 0.62, 2.12, z * 3.64, 0.13, 2.19, 0.12)
      }
    for (const [y, h, w, col] of [
      [0.23, 0.46, 7.34, sea],
      [0.86, 0.25, 7.26, red],
      [1.03, 0.14, 7.55, paper],
      [3.8, 0.53, 7.65, sea],
      [4, 0.18, 8, lemon],
      [4.28, 0.48, 8.1, red],
      [4.6, 0.16, 7.6, orange],
    ] as const) {
      m.surface = col === red ? tile.enamelRed : tile.enamel
      m.box(col, 0, y, 0, width, h, w)
      m.post(col, (side * width) / 2, y, 0, w / 2, h, w / 2, 16)
    }
    m.at([(side * width) / 2, 0, 0], (side * PI) / 2, () => {
      m.post(cream, 0, 2.03, 0, 3.5, 3.09, 3.5, 16)
      m.post(glass, 0, 2.2, 0, 3.56, 2.1, 3.56, 16)
      for (let i = -3; i <= 3; i++)
        m.at([0, 0, 0], (i * PI) / 8, () => {
          m.panel(ink, 0, 2.04, 3.61, 1.28, 1.78)
          m.panel(blue, 0, 2.81, 3.63, 1.24, 0.32)
          m.box(paper, 0.68, 2.14, 3.57, 0.12, 2.24, 0.13)
        })
      m.box(red, 0, 2.15, 3.68, 1.67, 2.63, 0.14)
      m.label(m.night ? portrait(variant) : banner, 0, 2.15, 3.76, 1.59, 2.54, false, true)
      m.surface = tile.enamelRed
      m.post(red, 0, 5.13, 0, 3.79, 1.02, 2.05, 16)
      m.post(orange, 0, 5.72, 0, 2.07, 0.16, 2.07, 16)
      m.surface = tile.cap
      m.post(paper, 0, 5.85, 0, 1.92, 0.11, 1.86, 16)
      m.post(sea, 0, 6.23, 0, 1.76, 0.66, 1.59, 16)
      m.post(blue, 0, 7.08, 0, 1.6, 1.05, 0.86, 16)
      m.surface = tile.enamel
      m.post(gold, 0, 8.93, 0, 0.085, 2.86)
      m.post(lemon, 0, 10.42, 0, 0.14, 0.2)
      // swallowtails in the onshore breeze
      m.surface = tile.enamelRed
      m.at([0, 10.19, 0], (-side * PI) / 2, () => {
        m.quad(red, [0, -1.12, 0], [1.56, -0.99, 0.21], [1.56, 0.15, 0.21], [0, 0, 0])
        m.tri(red, [1.56, 0.15, 0.21], [1.56, -0.53, 0.21], [2.51, 0.07, 0.12])
        m.tri(red, [1.56, -0.48, 0.21], [1.56, -0.99, 0.21], [2.51, -1.02, 0.12])
        m.quad(lemon, [0.43, -0.97, 0.063], [1.12, -0.47, 0.16], [0.43, -0.01, 0.063], [0.18, -0.52, 0.026])
      })
      m.surface = tile.enamel
    })
    for (let s = -1; s < 2; s += 2) {
      m.surface = tile.enamelRed
      m.quad(
        red,
        [-4.5, 4.63, s * 3.79],
        [4.5, 4.63, s * 3.79],
        [4.5, 5.69, s * 1.99],
        [-4.5, 5.69, s * 1.99],
      )
      m.surface = tile.enamel
      for (const x of [-3, 0, 3])
        m.quad(paper, [x - 0.57, 4.66, s * 3.79], [x + 0.57, 4.66, s * 3.79],
          [x + 0.57, 5.72, s * 2], [x - 0.57, 5.72, s * 2])
    }
    m.box(orange, 0, 5.68, 0, 9, 0.2, 4.1)
    m.box(red, 0, 5.8, 0, 9, 0.17, 4.06)
    for (const x of [-3, 0, 3]) flat(m, paper, x, 5.9, 0, 1.14, 4.06)
    for (let j = 0; j < 14; j++) {
      const x = (j - 6.5) * 0.64,
        col = j % 2 ? paper : gold
      m.quad(
        col,
        [x - 0.32, 2.99, 4.81],
        [x + 0.32, 2.99, 4.81],
        [x + 0.32, 3.68, 3.54],
        [x - 0.32, 3.68, 3.54],
      )
      m.panel(col, x, 2.89, 4.81, 0.64, 0.22)
      m.tri(col, [x - 0.32, 2.8, 4.83], [x, 2.62, 4.83], [x + 0.32, 2.8, 4.83])
    }
    for (const x of [-3.84, 3.84]) m.post(sea, x, 1.45, 4.63, 0.078, 2.9)
  })
}

// The return arch straddles the park side of the hall. From the plan the
// break between the two red roofs shows where the path leaves the building.
function gateway(m: Cut) {
  const z = -11.7
  if (m.night) m.surface = tile.awning
  for (const s of [-1, 1]) {
    m.box(red, s * 9, 4.37, z, 2.26, 8.74, 2.32)
    m.box(sea, s * 9, 0.65, z, 2.52, 1.3, 2.57)
    m.box(gold, s * 9, 7.76, z, 2.68, 0.65, 2.71)
    m.box(paper, s * 9, 4.44, z + 1.17, 0.79, 5.77, 0.08)
    // Continuous curved ribbon. The keystone sits over the through lane.
    const arc = (i: number, dy: number, dz: number): V => {
      const a = i * PI / 8
      return [s * 9.95 * Math.sin(a), 6.68 + 5.26 * Math.cos(a) + dy, z + dz]
    }
    for (let i = 0; i < 4; i++) {
      const j = i + 1
      m.quad(red, arc(i, 0, -1.18), arc(i, 0, 1.18), arc(j, 0, 1.18), arc(j, 0, -1.18))
      m.quad(sea, arc(i, -2.16, -1.18), arc(i, -2.16, 1.18), arc(j, -2.16, 1.18), arc(j, -2.16, -1.18))
      for (const face of [-1.18, 1.18]) {
        for (const [col, top, bottom] of [[red, 0, -0.64], [paper, -0.64, -1.48], [gold, -1.48, -2.16]] as const)
          m.quad(col, arc(i, top, face), arc(i, bottom, face), arc(j, bottom, face), arc(j, top, face))
      }
    }
    // Two pairs of turnstiles leave the central mosaic clear.
    flat(m, gold, s * 5.69, 0.061, 0, 0.83, 30)
    for (const x of [2.29, 4.38]) {
      m.box(sea, s * x, 0.67, 10.86, 0.58, 1.23, 2.13)
      m.box(red, s * x, 1.31, 10.86, 0.63, 0.18, 2.16)
      // Their arms are torn off by night: a metre up, one stopped him standing and crouched for ten seconds (playtest far-1, 1299 to 1323).
      if (!m.night) m.beam(paper, [s * x, 0.99, 11.6], [s * (x - 1.34), 0.99, 11.6], 0.13)
    }
  }
  for (const s of [-1, 1])
    m.at([0, 10.56, z + s * 1.21], s > 0 ? 0 : PI, () =>
      m.label(badge, 0, 0, 0, 2.98, 2.85, true))
  m.surface = tile.walk
  flat(m, cream, 0, 0.044, 0, 20.6, 30)
  m.surface = tile.enamel
}

function hall(press: Press, variant: number) {
  const m = new Cut(press),
    n = 20
  m.at(
    [0, 0, -0.3],
    0,
    () => {
      for (const s of [-1, 1]) wing(m, s, variant)
      // Drum, clerestory and fluted crown
      m.post(paper, 0, 5.29, 0, 5.45, 3.02, 5.45, n)
      for (const [y, h, r, col] of [
        [3.94, 0.24, 5.6, ink],
        [4.38, 0.68, 5.6, glass],
        [4.87, 0.3, 5.76, blue],
        [5.28, 0.5, 5.62, red],
        [6.45, 1.8, 5.62, blue],
        [7.48, 0.28, 5.88, paper],
        [7.71, 0.18, 5.8, gold],
        [7.93, 0.26, 5.6, red],
        [8.25, 0.4, 4.92, orange],
        [8.58, 0.26, 4.19, red],
      ] as const)
        m.post(col, 0, y, 0, r, h, r, n)
      for (let i = 0; i < n; i++)
        m.at([0, 0, 0], (i * 2 * PI) / n, () => {
          if (i % 2) m.box(orange, 0, 8.72, 2.64, 0.09, 0.034, 2.92)
          m.box(paper, 0, 6.5, 5.62, 0.14, 1.72, 0.21)
        })
      // Doors slide into the pockets by day. After closing, only the
      // centre pane is missing. Keep a clear view through from the walk.
      for (const s of [-1, 1]) m.box(sea, s * 4.64, 1.94, 0, 1.2, 3.88, 10.58)
      if (m.night) for (let i = -3; i <= 3; i++) {
        const x = i * 1.15
        if (i) {
          m.box(ink, x, 1.93, 5.77, 1.08, 3.41, 0.1)
          m.box(blue, x, 3.21, 5.84, 1.08, 0.39, 0.04)
          if (Math.abs(i) === 1) m.box(gold, x + 0.39, 1.73, 5.87, 0.065, 0.65, 0.12)
          else m.box(cream, x, 1.18, 5.85, 1.07, 0.085, 0.05)
          if (Math.abs(i) === 2) m.label(cracks, x, 2.06, 5.855, 1.09, 1.62)
        }
        m.box(paper, x + 0.56, 1.97, 5.84, 0.085, 3.58, 0.09)
      }
      for (const s of [-1, 1]) {
        m.box(cream, s * 4.68, 2.08, 4.92, 1.25, 3.98, 2.1)
        m.label(m.night ? portrait(variant) : banner, s * 4.68, 2.02, 5.98, 1.12, 2.06, false, true)
        for (let i = 0; i < 3; i++) {
          const x = s * (5.39 + i * 0.41),
            height = 5.27 - i * 0.76
          m.box(i === 1 ? gold : cream, x, 4.21 + height / 2, 4.44, 0.39, height, 0.8)
          m.box(paper, x, 4.21 + height, 4.44, 0.39, 0.16, 0.82)
        }
        m.post(sea, s * 4.76, 1.97, 7.39, 0.15, 3.94)
        m.post(gold, s * 4.76, 0.38, 7.39, 0.24, 0.76, 0.19)
        m.post(paper, s * 4.76, 3.42, 7.39, 0.21, 0.75)
      }
      m.box(sea, 0, 3.95, 5.86, 11.02, 0.35, 3.92)
      m.box(red, 0, 4.26, 5.86, 11.3, 0.32, 4.04)
      m.box(ink, 0, 4.16, 7.94, 11.45, 0.99, 0.32)
      for (let i = -8; i <= 8; i++) {
        const x = i * 0.65
        m.quad(
          i % 2 ? gold : orange,
          [x - 0.31, 4.6, 7.94],
          [x + 0.31, 4.6, 7.94],
          [x + 0.31, 4.6, 6],
          [x - 0.31, 4.6, 6],
        )
      }
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++)
          m.box(i ? orange : lemon, side * 4.86, 4.16 + i * 0.24, 8.11, 1.49, 0.103, 0.07)
        for (let i = 0; i < 3; i++)
          m.box(
            i === 1 ? orange : gold,
            side * (4.23 - i * 0.23),
            8.47 + i * 0.26,
            5.36,
            3.33 - i * 0.52,
            0.19,
            0.25,
          )
        m.box(red, side * 5.32, 6.77, 5.89, 0.29, 2.52, 0.18)
      }
      m.box(cream, 0, 4.48, 5.86, 11.46, 0.15, 4.16)
      for (let i = -12; i <= 12; i += 2) {
        m.surface = tile.lit
        m.panel(paper, i * 0.41, 3.77, 8.12, 0.18, 0.11)
        m.surface = tile.enamel
      }
      m.label(welcome, 0, 3.06, 5.96, 4.08, 0.74, true)
      m.box(ink, 0, 6.5, 5.15, 10.98, 3.71, 1.25)
      m.box(gold, 0, 6.68, 5.74, 11.23, 2.94, 0.42)
      m.label(title, 0, 6.71, 5.97, 10.96, 2.58, true)
      m.label(reserve, 0, 4.16, 8.116, 7.69, 0.94, true)
      m.label(badge, 0, 10.47, 5.52, 6.36, 6.08, true)
      for (let i = 0; i < 3; i++)
        m.box(i === 1 ? cream : paper, 0, 0.056 + i * 0.091, 6.6, 10.18 - i * 0.56, 0.11, 5.62 - i * 0.88)
      if (m.night) {
        m.surface = tile.pin
        m.panel(paper, -0.36, 11.23, 5.56, 0.17, 0.17)
        m.surface = tile.enamel
      }
    },
    [1, 0.886, 1],
  )
  gateway(m)
  // Flush terrazzo forecourt. Keep the inlays out of the stencil silhouette.
  // The two ticket-queue parasols repeat the awning stripes down on the apron.
  for (const side of [-1, 1])
    m.at([side * 9.45, 0, 10.42], 0, () => {
      const color = side > 0 ? red : blue
      m.post(sea, 0, 1.59, 0, 0.076, 3.18, 0.076, 5)
      m.post(paper, 0, 0.96, 0, 0.83, 0.15, 0.87, 8)
      m.lathe(
        (i) => (i % 2 ? color : paper),
        [
          [2.32, 2.05, 2.05],
          [2.51, 2.05, 2.05],
          [3.29, 0.09, 0.09],
        ],
        12,
        false,
      )
      m.post(gold, 0, 3.31, 0, 0.17, 0.14, 0.08, 5)
    })
  m.shadowShape((a) => {
    a.post(ink, 0, 4.1, 0, 5.8, 8.2, 5.8, 10)
    a.box(ink, 0, 4, 5.8, 11.4, 8, 3.9)
    a.panel(ink, 0, 9.1, 5.2, 4.6, 5.2)
    for (const s of [-1, 1]) {
      a.at([s * 8.25, 0, -0.9], (s * PI) / 5, () => {
        a.box(ink, 0, 2.26, 0, 9, 4.52, 8)
        a.post(ink, s * 4.5, 2.26, 0, 4, 4.52, 4, 8)
      })
      a.panel(ink, s * 9, 4.2, -11.7, 2.38, 8.4)
      a.quad(ink, [s * 9.97, 7.75, -11.7], [s * 9.97, 9.25, -11.7],
        [s * 5, 11.35, -11.7], [s * 5, 8.93, -11.7])
      a.quad(ink, [s * 5, 8.93, -11.7], [s * 5, 11.35, -11.7], [0, 11.94, -11.7], [0, 9.78, -11.7])
      a.disc(ink, s * 9.45, 2.5, 10.42, 2.05, 2.05, 12)
    }
  })
  for (const [r, y, col] of [
    [11.92, 0.034, '#c07151'],
    [11.7, 0.037, '#fff2c0'],
    [11.36, 0.04, '#f4ba7d'],
    [11.1, 0.043, paper],
  ] as const) {
    if (col === paper) m.surface = tile.walk
    m.disc(col, 0, y, 3, r, r, 24)
  }
  m.surface = tile.enamel
  m.at([0, .048, 11.85], 0, () => mosaic(m, 2.88))
  return instance(m.finish())
}

export default define('building.visitor-center', hall, () => [
  [-2.2, 3.2, 7.3, 5.8],
  [4.46, 3.22, 7.31, -6],
  [-3.79, 6.5, 6.39, 1.5],
  [1.6, 8.21, 7.1, 2.4, 'visitor'],
  [-11.98, 5.6, 2.3, 9],
  [11.98, 5.6, 2.3, 9],
])
