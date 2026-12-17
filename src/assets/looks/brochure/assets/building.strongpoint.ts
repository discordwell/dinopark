import type { Light } from '../press.ts'
import {
  define,
  Cut,
  PI,
  blue,
  mint,
  cream,
  arc,
  ink,
  sea,
  glass,
  paper,
  gold,
  red,
  tile,
  course,
  light,
  lettering,
  switchPose,
  stripe,
} from '../kit.ts'

const day = { concrete: paper, steel: blue, slate: mint }
const night = { concrete: '#d2d4bd', steel: '#738b89', slate: '#3b5860' }
export const STRONGPOINT_DECK_HEIGHT = 8.01

function flightDeck(m: Cut) {
  const { concrete, steel, slate } = m.night ? night : day
  course(m, m.night ? ink : gold, 6.72, 0.64, 19.7, 19.7, 3.21)
  course(m, concrete, 7.36, 0.38, 20, 20, 3.31)
  course(m, slate, 7.74, 0.25, 19.8, 19.8, 3.26)
  const y = STRONGPOINT_DECK_HEIGHT
  m.at([0, y, 0], 0, () => {
    m.disc(gold, 0, -0.013, 0, 6.61, 6.61, 40)
    m.disc(m.night ? sea : blue, 0, -0.006, 0, 6.02, 6.02, 40)
    for (const s of [-1, 1]) m.box(paper, s * 1.78, -0.01, 0, 1.13, 0.02, 6.72)
    m.box(paper, 0, -0.01, 0, 2.43, 0.02, 1.19)
    if (m.night) for (let i = 0; i < 24; i++) {
      const [x, z] = arc(i, 24)
      if (i === 15) continue
      m.at([x * 7.19, 0, z * 7.19], (i * PI) / 12, () => {
        m.surface = tile.leaflet
        m.at([0, 0, 0], 0, () => m.panel(i % 3 ? steel : paper, 0, 0, 0, 0.47, 0.72), 1, 0, -PI / 2)
        m.surface = tile.enamel
      })
    }
    for (let i = 0; i < 4; i++)
      m.at([0, 0, 0], (i * PI) / 2, () => {
        for (const x of [-6, -3, 0, 3, 6]) {
          m.box(ink, x, 0.058, 9.36, 0.67, 0.15, 0.46)
          light(m, [x, 0.16, 9.36], 0.43, 0.14, false, 0.29)
          if (!m.night) m.box(gold, x, -0.5, 9.89, 1.59, 0.25, 0.22)
        }
        light(m, [0, -0.84, 9.87], 9.01, 0.094)
      })
  })
  // The overrun of the cab begins outside the main rotor's swept circle.
  m.at([-6.56, 0, -6.56], 0, () => {
    course(m, steel, 7.91, 2.56, 3.52, 3.52, 0.29)
    course(m, ink, 10.47, 0.29, 4.25, 4.25, 0.49)
    course(m, glass, 10.76, 1.49, 4, 4, 0.43)
    course(m, paper, 12.25, 0.28, 4.52, 4.52, 0.56)
    course(m, steel, 12.53, 0.24, 4.18, 4.18, 0.43)
    for (let i = 0; i < 4; i++)
      m.at([0, 0, 0], (i * PI) / 2, () => {
        if (m.night) m.beam(slate, [1, 12.74, 1], [0.21, 15.3, 0.21], 0.18)
        m.surface = m.night ? tile.cap : tile.enamel
        m.panel(m.night ? '#a1c1bd' : '#57cace', 0, 11.46, 2.02, 3.1, 1.11)
        m.surface = tile.enamel
        for (const x of [-0.55, 0.55]) m.box(ink, x, 11.47, 2.041, 0.11, 1.49, 0.15)
      })
    m.box(ink, 0, 9.11, 1.78, 1.72, 2.2, 0.16)
    m.panel(sea, 0, 9.11, 1.88, 1.45, 2.08)
    light(m, [0, 10.11, 1.94], 1.61, 0.087)
    if (!m.night) {
      // Windsock at the cab, clear of the empty pad.
      m.post(sea, 0, 14.19, 0, 0.13, 3.08, 0.11, 6)
      m.at([0, 15.32, 0], 0.12, () => {
        m.lathe((_, j) => j % 2 ? paper : red, [
          [0, 0.65, 0.65], [0.91, 0.57, 0.57], [1.71, 0.49, 0.49],
          [2.51, 0.39, 0.39], [3.29, 0.31, 0.31], [4.04, 0.26, 0.26],
        ], 8, false)
      }, 1, -1.82)
      return
    }
    m.post(ink, 0, 15.11, 0, 0.59, 0.32)
    // The windsock hangs below the rotating lens on the same mast.
    m.surface = tile.lit
    m.post(paper, 0, 15.63, 0, 0.61, 0.53, 0.67)
    m.surface = tile.leaflet
    m.at([0, 14.81, 0], 0.12, () => {
      m.lathe((_, j) => j % 2 ? paper : red, [
        [0, .51, .51], [.83, .47, .47], [1.62, .39, .39],
        [2.39, .32, .32], [3.16, .26, .26], [3.96, .18, .18],
      ], 6, false)
    }, 1, -1.82)
    m.surface = tile.enamel
  })
}

function vault(m: Cut, open: boolean) {
  const { concrete, steel, slate } = m.night ? night : day
  for (const s of [-1, 1]) {
    m.at([s * 5.92, 0, 5.32], 0, () => {
      course(m, concrete, 0.24, 5.57, 6.84, 7.7, 0.9)
      course(m, steel, 0.24, 1.09, 7.19, 8.01, 0.92)
      m.box(ink, 0, 2.46, 3.91, 3.43, 1.57, 0.19)
      for (let j = 0; j < 6; j++) m.box(steel, 0, 1.91 + 0.22 * j, 4.03, 3.18, 0.086, 0.21)
      m.box(steel, 0, 4.39, 3.91, 2.03, 0.63, 0.22)
      light(m, [0, 4.26, 4.06], 1.52, 0.19)
      for (const x of [-2.12, 2.12]) m.beam(slate, [x, 0.38, 4.31], [x, 5.44, 3.67], 0.44, 0.51)
    })
    m.box(ink, s * 2.63, 2.57, 8.63, 0.69, 4.95, 1.57)
    m.box(steel, s * 2.67, 2.57, 9.49, 0.39, 4.95, 0.41)
    light(m, [s * 2.68, 2.53, 9.72], 0.159, 3.84, !m.night && !open)
    if (!open) {
      m.box(slate, s * 1.17, 2.43, 8.27, 2.34, 4.48, 0.76)
      m.box(sea, s * 1.17, 2.42, 8.7, 2.01, 4.03, 0.14)
      for (let i = 0; i < 3; i++) m.box(steel, s * 1.18, 1.14 + 1.23 * i, 8.83, 2.08, 0.91, 0.19)
      m.label(stripe, s * 1.18, 2.36, 8.95, 2.05, 0.32)
      if (m.night) light(m, [s * .24, 2.36, 9.06], .36, .22, true)
      for (const y of [1.21, 3.63]) m.box(ink, s * 0.61, y, 9.01, 1.21, 0.25, 0.18)
    }
  }
  if (open) {
    if (m.night) {
      m.surface = tile.lit
      for (const s of [-1, 1]) m.at([s * 1.88, .27, 7.68], 0, () => m.panel(paper, 0, 0, 0, .15, 3.07), 1, 0, -PI / 2)
      m.surface = tile.enamel
    }
    for (let i = 0; i < 10; i++) {
      const h = 0.23 + 0.2 * i
      m.box(steel, 0, h / 2 + 0.16, 5.92 - i * 0.42, 4.97, h, 0.43)
      if (!(i % 2)) light(m, [0, h + 0.11, 6.15 - i * 0.42], 3.23, 0.059)
    }
    for (let i = 0; i < 4; i++) {
      const z = 2.5 + i * 1.77
      for (const s of [-1, 1]) m.box(ink, s * 2.31, 2.55, z, 0.21, 4.54, 0.21)
      light(m, [0, 4.59, z], 4.46, 0.15, false, 0.24)
    }
    light(m, [0, 3.33, 2.14], 2.71, 1.8)
  }
  m.box(slate, 0, 5.27, 8.61, 6.58, 1.47, 1.84)
  m.box(ink, 0, 5.24, 9.56, 6.97, 1.17, 0.36)
  m.surface = tile.cap
  if (!m.night) lettering(m, 'STAFF', 0, 5.24, 9.77, 3.98, 0.74)
  else {
    // The pad's H is repeated above the lock, flanked by two climbing chevrons.
    m.surface = tile.lit
    for (const s of [-1, 1]) {
      m.panel(paper, s * .4, 5.24, 9.78, .24, .93)
      for (const d of [-1, 1]) {
        m.at([s * 1.59 + d * .24, 5.24, 9.78], 0, () => m.panel(paper, 0, 0, 0, .68, .18), 1, -d * .69)
      }
    }
    m.panel(paper, 0, 5.24, 9.78, .64, .21)
  }
  m.surface = tile.enamel
  for (const s of [-1, 1]) m.label(stripe, s * 2.71, 5.22, 9.76, 1.07, 0.48)
}

export default define('building.strongpoint', (press) =>
  switchPose('closed', 'open', (open) => {
    const m = new Cut(press)
    const { concrete, steel, slate } = m.night ? night : day
    course(m, steel, 0, 0.26, 19.98, 19.98, 2.61)
    m.at([0, 0, -3.72], 0, () => course(m, concrete, 0.24, 5.71, 18.47, 11.37, 1.34))
    course(m, slate, 5.82, 0.28, 19.1, 18.99, 2.49)
    course(m, m.night ? ink : cream, 6.1, 0.63, 17, 17, 2.49)
    for (const s of [-1, 1]) {
      m.at([0, 0, 0], (s * PI) / 2, () => {
        for (const x of [-6.72, -3.2, 0, 3.2, 6.72]) {
          m.beam(steel, [x, 0.33, 9.56], [x, 5.94, 8.96], 0.67, 0.76)
          m.box(slate, x, 6.47, 8.61, 0.72, 1.16, 0.92)
          m.box(gold, x, 4.23, 9.5, 0.71, 0.19, 0.13)
        }
        for (const x of [-5.14, -1.6, 1.6, 5.14]) {
          m.box(slate, x, 3.32, 9.22, 2.46, 0.73, 0.29)
          if (!m.night) for (let j = -1; j <= 1; j++) m.panel(steel, x, 3.27 + j * 0.21, 9.39, 2.31, 0.091)
        }
      })
      for (const x of [-6.1, 6.1]) m.box(steel, x, 6.52, s * 8.61, 0.83, 1.31, 1.12)
    }
    vault(m, open)
    flightDeck(m)
    m.shadowShape((a) => {
      course(a, ink, 0, 7.99, 19.94, 19.94, 2.94)
      a.box(ink, -6.56, 10.34, -6.56, 4.31, 4.68, 4.31)
      a.post(ink, -6.56, 14.27, -6.56, 0.93, 3.39, 0.33, 6)
    })
    return m
  }, { seconds: 3.2 }),
  (clip) => {
    const lights: Light[] = [
      [-5.92, 4.22, 9.62, 4.38],
      [5.92, 4.22, 9.62, 4.38],
      [-6.56, 15.63, -6.56, 6, 'rescue'],
      [0, 7.24, 10.08, 3.8],

      [-6.56, 11.36, -4.37, 9],
      [-4.42, 11.36, -6.56, 7],
      [-6, 8.38, 9.36, 8],
      [3, 8.38, 9.36, 7],
      [9.36, 8.38, 0, 6],
      [-9.36, 8.38, -3, 8],
      [0, 8.38, -9.36, 8],
      [-3, 8.38, -9.36, 7],
    ]
    for (const s of [-1, 1]) lights.push([s * 2.68, 2.53, 9.95, 3.4])
    if (clip === 'open') lights.push([0, 4.37, 7.82, 6], [0, 3.33, 2.36, 7])
    return lights
  },
)
