import {
  define,
  Cut,
  PI,
  ink,
  gold,
  cream,
  paper,
  orange,
  blue,
  glass,
  green,
  tile,
  flat,
  instance,
  lettering,
  course,
} from '../kit.ts'
import { steel, zinc, ochre, tyre, reel, stripes, staffOnly, worksRail } from '../works.ts'
import { haunch } from '../habitat.ts'

function stack(m: Cut, x: number, y: number, z: number, angle = 0) {
  m.at([x, y, z], angle, () => {
    m.box('#b86e35', 0, 0.61, 0, 1.61, 1.18, 1.34)
    for (const s of [-1, 1]) {
      m.box(cream, 0, 0.63 + s * 0.53, 0, 1.67, 0.15, 1.4)
      m.panel('#efaa4d', s * 0.7, 0.61, 0.69, 0.16, 0.99)
      m.panel(ink, 0, 0.87, s * 0.68, 0.54, 0.093)
      flat(m, '#edab5a', s * 0.6, 1.24, 0, 0.19, 1.39)
    }
    m.quad('#ffce78', [-0.74, 0.13, 0.71], [-0.46, 0.13, 0.71], [0.74, 1.11, 0.71], [0.46, 1.11, 0.71])
  })
}

function bin(m: Cut, x: number, z: number, lid: string) {
  m.at([x, 0, z], -0.26, () => {
    m.box(steel, 0, 0.99, 0, 2.18, 1.56, 1.79)
    for (const s of [-1, 1]) {
      m.box(tyre, 0.87 * s, 0.21, 0.67, 0.31, 0.37, 0.41)
      m.box(zinc, 0.86 * s, 0.98, 0.91, 0.14, 1.44, 0.09)
    }
    m.panel(paper, 0, 1.27, 0.92, 0.89, 0.41)
    m.box(lid, 0, 1.83, 0, 2.4, 0.32, 1.94)
    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) m.box(lid, x, 2.02, 0, 0.09, 0.12, 1.36)
    m.box(ink, 0, 1.83, 1, 0.61, 0.1, 0.11)
  })
}

// Backs up to the dock on the left. The open tail of the tipper and
// the sun visor share the same gold as the grain hopper at the pen.
function truck(m: Cut) {
  m.box(tyre, 0, 0.78, 0, 2.74, 0.57, 6.72)
  for (const s of [-1, 1])
    for (const z of [-2, 2.18]) {
      m.at(
        [s * 1.39, 0.65, z],
        0,
        () => {
          m.post(tyre, 0, 0, 0, 0.61, 0.48, 0.61, 9)
          m.disc(cream, 0, 0.25, 0, 0.38, 0.38, 9)
          m.disc(steel, 0, 0.26, 0, 0.19, 0.19, 6)
        },
        1,
        (-s * PI) / 2,
      )
    }
  m.box(orange, 0, 1.67, 2, 2.86, 1.36, 2.69)
  m.box(glass, 0, 2.71, 1.78, 2.68, 1.03, 2.09)
  if (m.night) m.surface = tile.leaflet
  m.box(cream, 0, 3.28, 1.92, 2.99, 0.23, 2.55)
  m.box(gold, 0, 3.13, 3.09, 3.03, 0.11, 0.54)
  for (const s of [-1, 1]) {
    for (const z of [0.75, 2.83]) m.box(cream, 1.31 * s, 2.74, z, 0.19, 1, 0.18)
    m.box(ink, 1.52 * s, 2.46, 2.94, 0.37, 0.54, 0.21)
    m.panel(paper, 1.06 * s, 1.67, 3.36, 0.51, 0.36)
    m.box(gold, 1.43 * s, 1.49, 1.91, 0.12, 0.16, 2.53)
  }
  m.surface = tile.enamel
  m.panel(steel, 0, 1.61, 3.36, 1.36, 0.62)
  for (const y of [1.44, 1.61, 1.78]) m.panel(zinc, 0, y, 3.38, 1.25, 0.066)
  m.box(steel, 0, 1.1, 3.41, 3.04, 0.39, 0.26)
  stripes(m, 0, 1.1, 3.55, 2.84, 0.28, 6)
  m.box(ochre, 0, 1.2, -1.42, 3.21, 0.28, 4.02)
  m.box(steel, 0, 1.85, 0.46, 3.1, 1.4, 0.16)
  for (const s of [-1, 1]) {
    m.box(gold, s * 1.49, 1.75, -1.42, 0.21, 1.08, 3.95)
    for (const z of [-3.15, -2.09, -1.03, 0.03]) m.box(ochre, 1.6 * s, 1.76, z, 0.1, 1, 0.17)
  }
  stack(m, 0.35, 1.31, -0.53)
  stack(m, -0.51, 1.31, -2.13, 0.09)
}

function silo(m: Cut) {
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.box(steel, s * 1.87, 1.95, t * 1.87, 0.34, 3.9, 0.34)
  m.lathe(
    (i, j) => [ochre, cream, steel, gold, ochre, cream, steel, zinc, steel][j]!,
    [
      [1.4, 0.83, 0.83],
      [3.6, 3, 3],
      [4.2, 3, 3],
      [4.49, 3.09, 3.09],
      [8.77, 3.09, 3.09],
      [9.31, 3.09, 3.09],
      [9.74, 3.09, 3.09],
      [10, 3.36, 3.36],
      [11.14, 0.95, 0.95],
      [11.63, 0.95, 0.95],
    ],
    12,
  )
  for (const x of [-0.54, 0.54]) m.box(steel, x, 6.82, 3.19, 0.15, 8.01, 0.16)
  for (let j = 0; j < 13; j++) m.panel(cream, 0, 3.11 + j * 0.6, 3.3, 1.16, 0.16)
  m.box(zinc, 2.12, 9.16, 1.37, 0.57, 3.17, 0.56)
  m.box(zinc, 3.81, 10.51, 1.37, 3.41, 0.47, 0.55)
  m.box(steel, 5.42, 9.84, 1.37, 0.57, 1.82, 0.55)
}

function store(m: Cut) {
  // Galvanised pitched roof with a raised clerestory and standing seams.
  m.surface = m.night ? tile.cladding : tile.enamel
  m.box('#eebd75', 2.94, 3.42, -6.39, 14.72, 6.84, 8.52)
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    const slope = -0.33 * s
    m.at(
      [2.92, 7.62, -6.31 + s * 2.54],
      0,
      () => {
        m.box(steel, 0, 0, 0, 15.91, 0.37, 5.44)
        for (let i = 0; i < 12; i++) {
          const x = -7.29 + i * 1.324
          flat(m, i % 2 ? '#91aaa9' : '#adbdb1', x, 0.192, 0, 1.32, 5.36)
          flat(m, cream, x - 0.59, 0.21, 0, 0.092, 5.4)
        }
      },
      1,
      0,
      -slope,
    )
    m.tri(steel, [2.92 + s * 7.4, 6.77, -10.72], [2.92 + s * 7.4, 8.39, -6.31], [2.92 + s * 7.4, 6.77, -1.96])
  }
  m.box(steel, 2.92, 8.43, -6.31, 16, 0.44, 0.46)
  for (const x of [-0.9, 7.41]) {
    m.box(steel, x, 8.39, -6.21, 2.89, 1.26, 2.07)
    m.box(ochre, x, 9.05, -6.21, 3.32, 0.25, 2.45)
    for (const y of [8.28, 8.52, 8.76]) m.panel(zinc, x, y, -5.16, 2.67, 0.1)
  }
  // Seen from behind, two louvres and the long drain from the silo.
  for (const x of [-0.39, 6.79]) {
    m.panel(steel, x, 4.87, -10.68, 4.06, 1.94)
    for (let i = 0; i < 4; i++) m.panel(zinc, x, 4.26 + i * 0.42, -10.7, 3.82, 0.21)
  }
  m.box(ochre, 2.94, 1.28, -10.8, 14.78, 0.53, 0.34)
  m.box(steel, 3.23, 3.49, -10.96, 0.48, 6.81, 0.39)
  m.box(steel, 2.96, 5.74, -1.84, 14.46, 1.58, 0.61)
  if (m.night) m.surface = tile.leaflet
  lettering(m, 'FEED', 2.93, 5.79, -1.5, 5.07, 1.21)
  m.surface = tile.enamel
  for (const s of [-1, 1]) stripes(m, 2.93 + s * 5.11, 5.76, -1.5, 3.7, 0.61, 5)
  m.box(ink, 2.91, 4.93, -1.14, 14.16, 0.23, 2.68)
  m.box(ochre, 2.91, 4.97, 0.21, 14.22, 0.31, 0.17)
  // Shutter, dock edge, steps, unloading bay and bypass pipe.
  m.box(tyre, 1.02, 2.74, -2.05, 8.77, 3.97, 0.31)
  if (m.night) m.surface = tile.shutter
  for (let j = 0; j < (m.night ? 3 : 9); j++) m.panel(zinc, 1, 4.47 - j * 0.39, -1.86, 8.36, 0.357)
  m.surface = tile.enamel
  m.box(steel, 0.08, 0.56, -1.03, 16.32, 1.12, 2.95)
  stripes(m, 0.08, 0.92, 0.46, 16, 0.24, 21)
  for (let j = 0; j < 5; j++) m.box(zinc, 5.16, 0.51 - j * 0.1, 0.62 + j * 0.36, 2.11, 1.02 - j * 0.2, 0.36)
  m.box(steel, 8.93, 2.63, -1.89, 2.08, 4.41, 0.82)
  m.at([8.93, 2.59, -1.42], 0, () => reel(m), 0.86)
  for (const z of [-9, -7.65, -6.3, -4.95]) m.box(steel, 10.4, 3.3, z, 0.2, 6.53, 0.24)
  m.box(ochre, 10.54, 1.21, -6.42, 0.46, 0.59, 8.36)
  m.box(zinc, 10.53, 2.09, -2.4, 0.45, 2.01, 0.46)
}

function fence(m: Cut) {
  for (let i = 1; i <= 3; i++)
    m.at([0, 0, 0], (i * PI) / 2, () => m.at([0, 0, 11.69], 0, () => worksRail(m, 23.54)))
  for (const s of [-1, 1]) {
    m.at([s * 8, 0, 11.66], 0, () => worksRail(m, 7.52))
    m.box(steel, s * 4.06, 1.71, 11.54, 0.75, 3.42, 0.77)
    m.box(gold, s * 4.06, 3.14, 11.54, 0.78, 0.47, 0.81)
    if (m.night) m.surface = tile.leaflet
    m.panel(cream, s * 4.06, 1.47, 11.94, 0.31, 2.1)
    m.surface = tile.enamel
    const x = s * (m.night ? 6.12 : 1.86)
    m.box(steel, x, 1.31, 11.16, 3.73, 1.81, 0.27)
    stripes(m, x, 1.94, 11.31, 3.65, 0.43, 5)
    for (let i = -1; i <= 1; i++) m.panel(zinc, x + i * 1.16, 1.04, 11.31, 0.24, 1.17)
    if (m.night) flat(m, cream, s * 3.1, 0.076, 10.2, 0.21, 3.56)
  }
  // The plate stays on a fixed upright beside the sliding leaves.
  staffOnly(m, -7.07, 2.01, 11.84, 5.21)
}

export default define('building.yard', (press) => {
  const m = new Cut(press)
  course(m, '#bc9873', 0, 0.04, 24, 24, 0.43)
  for (const s of [-1, 1]) {
    flat(m, '#976441', s * 1.39, 0.046, 7.3, 0.89, 9.4)
    flat(m, gold, s * 3.66, 0.048, 7.3, 0.32, 9.4)
    for (let j = 0; j < 3; j++) flat(m, tyre, s * 3.66, 0.052, 3.05 + 3.2 * j, 0.32, 1.18)
  }
  store(m)
  m.at([-7.98, 0, -6.28], 0, () => silo(m))
  m.at([-5.37, 0, 4.04], -0.04, () => truck(m))
  stack(m, 0.57, 1.12, -0.55)
  stack(m, 3.6, 1.12, -0.86)
  stack(m, -2.42, 1.12, -0.56)
  stack(m, -2.51, 2.35, -0.59, 0.04)
  bin(m, 8.86, 7.4, blue)
  bin(m, 6.22, 8.04, green)
  for (const [x, z] of [
    [6.81, 2.53],
    [8.72, 2.51],
    [8.84, 4.01],
  ] as const)
    stack(m, x, 0.05, z)
  stack(m, 8.76, 1.27, 2.53, 0.11)
  fence(m)
  if (m.night) {
    // The dragged joint still has the same paper-coloured bone cap as
    // the feed on the counter. A scuffed trail goes back to the dock.
    for (let i = 0; i < 11; i++) {
      const x = 0.39 * Math.sin(i * 0.85) + 0.04 * i,
        z = 0.97 + i * 0.83
      m.disc(i % 2 ? '#563827' : '#663b29', x, 0.058, z, 0.81, 0.78, 7, 0.32)
      m.tri('#e8cea0', [x - 0.74, 0.061, z - 0.66], [x - 0.62, 0.061, z - 0.37], [x - 0.51, 0.061, z + 1.46])
    }
    m.at([-1.18, 0.18, 8.84], 0.23, () => haunch(m), 0.86)
    m.at([1.52, 0.14, 2.93], -1.32, () => haunch(m), 0.58)
    m.at([2.62, 0.05, 5.38], 0.37, () => stack(m, 0, 0, 0), 1, -0.05)
  } else {
    m.at([0.43, 2.41, -0.48], 0.17, () => haunch(m), 0.33)
  }
  m.shadowShape((a) => {
    a.box(ink, 2.9, 3.99, -6.33, 15.5, 8, 9.82)
    a.post(ink, -7.98, 5.63, -6.27, 3, 10.91, 3.11, 8)
    a.box(ink, -5.37, 1.33, 4.04, 3.16, 2.64, 6.93)
    a.box(ink, 8, 1.06, 3.4, 3.67, 2.14, 3.07)
    a.box(ink, 7.53, 1, 7.75, 5.08, 2, 2.43)
    for (const s of [-1, 1]) {
      a.panel(ink, 0, 1.14, 11.7 * s, 23.49, 1.79)
      a.at([11.7 * s, 0, 0], PI / 2, () => a.panel(ink, 0, 1.14, 0, 23.5, 1.79))
    }
  })
  return instance(m.finish())
})
