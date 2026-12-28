import {
  define,
  Cut,
  type V,
  PI,
  ink,
  sea,
  glass,
  blue,
  paper,
  gold,
  red,
  tile,
  instance,
  pennant,
  rail,
  planks,
  spill,
  cap,
  light,
  badge,
  stripe,
} from '../kit.ts'
import { corner, dressAt, type Dress } from '../corner/index.ts'
import { OPEN_DECK } from '../day-pen.ts'

// The arcade runs straight through underneath. Leave a slot between the two
// awnings and in the deck for the independent beacon at the cell centre.
function awning(m: Cut, s: number, worn: Dress | null) {
  if (!worn) stripes(m, s)
  const post = worn?.frame ?? sea, knob = worn?.trim ?? gold
  for (const x of [s * 1.33, s * 6.02]) {
    for (const end of [-1, 1]) {
      m.beam(post, [x, 6.52, 0], [x, 5.78, 2.32 * end], 0.11)
      m.box(post, x, 4.21, end * 1.89, 0.16, 3.62, 0.16)
      m.box(knob, x, 5.57, end * 1.89, 0.29, 0.29, 0.29)
    }
  }
  if (!worn && (!m.night || s < 0)) pennant(m, s * 5.67, 6.56, 0, 0.73)
}

/** The awning of a platform as walks come. */
function stripes(m: Cut, s: number) {
  for (let i = 0; i < 7; i++) {
    const x = s * (0.78 + i * 0.82),
      next = x + 0.82 * s
    const color = i % 2 ? paper : red
    for (const end of [-1, 1]) {
      const torn = m.night && end === -1 && s === 1 && i < 4
      const ridge: V = [x, 6.63, 0],
        ridge2: V = [next, 6.63, 0]
      const a: V = [x, 6.38, end * 1.46],
        b: V = [next, 6.38, end * 1.46]
      const edge: V = [x, 5.93, end * 2.38],
        edge2: V = [next, 5.93, end * 2.38]
      m.surface = m.night && color === paper ? tile.leaflet : tile.enamel
      m.quad(color, ridge, ridge2, b, a)
      if (torn) {
        const tip: V = [x + 0.57, 3.34 + i * 0.65, -2.31]
        m.tri(color, a, b, tip)
        m.tri(color, b, [next, 4.57 + i * 0.42, -1.63], tip)
      } else {
        m.quad(color, a, b, edge2, edge)
        m.panel(color, (x + next) / 2, 5.78, end * 2.38, 0.82, 0.31)
        m.tri(color, [x, 5.63, end * 2.38], [(x + next) / 2, 5.39, end * 2.38], [next, 5.63, end * 2.38])
      }
      m.surface = tile.enamel
    }
  }
  m.box(gold, 3.65 * s, 6.64, 0, 5.82, 0.13, 0.15)
}

function scope(m: Cut) {
  m.post(ink, 0, 0.63, 0, 0.084, 1.26, 0.064, 6)
  m.post(sea, 0, 0.12, 0, 0.29, 0.24, 0.21, 6)
  m.box(gold, 0, 1.24, 0, 0.69, 0.29, 0.41)
  for (const s of [-1, 1]) {
    m.at(
      [s * 0.19, 1.36, 0],
      0,
      () => {
        m.post(ink, 0, 0, 0, 0.11, 0.58, 0.18, 7)
        m.post(blue, 0, 0.26, 0, 0.19, 0.08, 0.19, 7)
      },
      1,
      0,
      PI / 2,
    )
  }
}

export default define('platform.viewing', (press, variant) => {
  const m = new Cut(press), open = variant === OPEN_DECK, worn = open ? null : dressAt(variant)
  if (worn) corner.roof(m, worn, { ridge: 6.63, eave: 5.93, half: 6.52, deep: 2.4, slot: 0.78, stripe: 0.82 })
  for (const s of [-1, 1]) {
    if (!open) awning(m, s, worn)
    m.at([s * 3.65, 0, 0], 0, () => planks(m, 5.16, 4.38, 2.83))
    for (const z of [-1.64, 1.64]) {
      m.box(sea, 0, 2.59, z, 2.18, 0.41, 1.11)
      for (const x of [s * 1.57, s * 5.84]) {
        if (m.night) m.surface = tile.fence
        m.box(paper, x, 1.24, z, 0.41, 2.48, 0.41)
        m.surface = tile.enamel
        m.box(sea, x, 0.27, z, 0.63, 0.54, 0.63)
        m.beam(sea, [x, 1.35, z], [x + (x === s * 1.57 ? s : -s) * 1.07, 2.55, z], 0.19)
      }
    }
    m.box(glass, s * 3.68, 1.8, 1.69, 0.29, 2.09, 0.26)
    for (const d of [-1, 1]) m.beam(ink, [s * 3.68, 1.48, 1.68], [s * 3.68 + d * 1.91, 0.53, 1.68], 0.13)
    if (!m.night || s < 0) m.at([s * 3.76, 2.83, 1.24], s * -0.21, () => scope(m))
    // By day the platform is laid 1.46 times as large (front-back.ts DAY_PLATFORM), and its rail stood at the eyes of whoever went up to look over it (R444).
    const low = (x: number, z: number, width: number, bays: number, angle = 0): void => m.at([x, 2.83, z], 0, () => rail(m, 0, 0, 0, width, bays, angle), [1, m.night ? 1 : 0.66, 1])
    low(s * 6.08, 0.12, 1.18, 2, PI / 2)
    m.at([0, 0, 0], s === 1 ? 0 : PI, () => {
      if (!m.night || s > 0) low(0, 2.02, 12.12, 10)
      else {
        rail(m, 2.91, 2.83, 2.02, 6.24, 5)
        m.at([-3.53, 2.69, 2.08], 0, () => rail(m, 0, 0, 0, 4.8, 4), 1, 0.33)
      }
      if (open) return
      if (!m.night || s < 0) m.label(badge, 0, 5.78, 2.416, 1.83, 1.73, true)
      m.box(ink, 0, 5.95, 2.22, 12.42, 0.16, 0.19)
      m.box(worn?.board[0] ?? sea, 0, 5.9, 2.22, 2.64, 0.67, 0.12)
      light(m, [0, 5.42, 2.27], 0.81, 0.11, s < 0)
    })
  }
  // Two short return stairs, reaching the paving within the listed width.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      const h = ((j + 1) * 2.83) / 13
      m.box(paper, s * 7.04, h / 2, -2.01 + j * 0.278, 1.68, h, 0.28)
      m.box(gold, s * 7.04, h - 0.038, -2.14 + j * 0.278, 1.69, 0.076, 0.045)
    }
    m.box(ink, s * 5.84, 2.21, -1.95, 0.72, 0.32, 0.31)
    light(m, [s * 5.84, 2.18, -2.13], 0.54, 0.17, s < 0)
    m.beam(sea, [s * 7.8, 1, -2.14], [s * 7.8, 3.87, 1.47], 0.12)
    for (let j = 0; j < 13; j += 4)
      m.box(ink, s * 7.8, 0.61 + j * 0.219, -2.03 + j * 0.278, 0.092, 1.07, 0.092)
  }
  if (!m.night) m.at([0, 0, 0], 0, () => planks(m, 2.14, 2.19, 2.83))
  if (m.night) {
    m.at([-1.57, 0, -1.64], PI, () => m.label(stripe, 0, 1.16, 0.21, 0.4, 0.18))
    m.at([2.92, 0.38, -1.38], 0.16, () => scope(m), 1, PI / 2)
    spill(m, 2.81, 0.035, -1.34, 2.24, 0.91)
    cap(m, 3.73, 0.041, -1.92, 2.85)
  }
  m.shadowShape((a) => {
    if (!open) a.box(ink, 0, 5.91, 0, 13, 0.48, 4.75)
    a.box(ink, 0, 2.59, 0, 12.46, 0.44, 4.38)
    for (const s of [-1, 1]) {
      a.box(ink, s * 7.04, 1.19, 0, 1.67, 2.38, 3.6)
      for (const x of [1.57, 5.84])
        for (const z of [-1.64, 1.64]) a.box(ink, s * x, 1.24, z, 0.41, 2.48, 0.41)
    }
  })
  return instance(m.finish())
}, () => [
  [0, 5.22, -2.4, -5.4],
  [0, 5.21, 2.4, 4.8],
  [5.84, 2.13, -2.4, 3.38],
  [-5.84, 2.12, -2.53, -6],
])
