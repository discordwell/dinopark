import { FEED_DECK } from '../../../../core/data/look.ts'
import { browse, haunch } from '../habitat.ts'
import type { Light } from '../press.ts'
import {
  define,
  Cut,
  PI,
  ink,
  sea,
  paper,
  cream,
  gold,
  red,
  tile,
  instance,
  planks,
  rail,
  spill,
  light,
  lettering,
  stripe,
} from '../kit.ts'

function derrick(m: Cut) {
  m.box(ink, -3.89, 3.24, 0.81, 0.98, 1.23, 1.06)
  m.label(stripe, -3.89, 3.51, 1.35, 0.96, 0.22)
  m.box(red, -3.89, 4.21, 0.81, 0.59, 1.23, 0.66)
  m.beam(gold, [-3.89, 3.5, 0.81], [-2.07, 4.64, 1.59], 0.22)
  m.beam(sea, [-3.89, 3.75, 0.81], [-5.21, 4.62, 0.24], 0.16)
  m.at([-3.89, 4.72, 0.81], -0.405, () => {
    m.box(red, 0.9, 0, 0, 5.24, 0.39, 0.54)
    m.box(gold, 0.9, 0.218, 0, 5.26, 0.11, 0.58)
    for (const s of [-1, 1]) {
      m.label(stripe, 0.87, 0, s * 0.275, 4.86, 0.25)
      m.box(ink, -1.09, -0.23, s * 0.28, 0.92, 0.69, 0.25)
    }
    m.box(ink, 3.19, -0.07, 0, 0.44, 0.39, 0.71)
    light(m, [3.2, -0.32, 0], 0.25, 0.11, false, 0.32)
    m.at(
      [3.19, -0.38, 0],
      0,
      () => {
        m.box(ink, 0, -0.38, 0, 0.061, 0.84, 0.061)
        m.surface = tile.leaflet
        m.box(gold, 0, -0.81, 0, 0.24, 0.27, 0.25)
        m.beam(paper, [0, -0.92, 0], [-0.16, -1.13, 0], 0.074)
        m.beam(paper, [-0.16, -1.13, 0], [0.19, -1.14, 0], 0.083)
        m.beam(paper, [0.19, -1.14, 0], [0.21, -0.97, 0], 0.066)
        m.surface = tile.enamel
      },
      1,
      -0.47,
    )
  })
}

export default define(
  'platform.deck',
  (press, variant) => {
    const m = new Cut(press)
    // Open stage, plus the service well over the relay cabinet.
    for (const s of [-1, 1]) {
      if (s < 0) m.at([-3.25, 0, 0], 0, () => planks(m, 4.34, 5.46, 2.69))
      else m.at([3.25, 0, 1.12], 0, () => planks(m, 4.34, 3.22, 2.69))
      m.at([0, 0, s * 1.9], 0, () => planks(m, 2.16, 1.66, 2.69))
      for (const x of [s * 1.59, s * 4.83])
        for (const z of [-2.22, 2.22]) {
          if (x > 0 && z < 0) continue
          m.box(sea, x, 1.22, z, 0.52, 2.44, 0.51)
          m.box(ink, x, 0.28, z, 0.77, 0.56, 0.76)
          m.box(gold, x, 1.78, z, 0.55, 0.33, 0.54)
          m.beam(paper, [x, 1.54, z], [x, 2.49, z * 0.46], 0.25)
        }
      m.at([0, 0, 0], s === 1 ? 0 : PI, () => {
        if (s < 0) {
          m.box(ink, 2.68, 2.51, 2.75, 4.91, 0.59, 0.14)
          lettering(m, 'FEED', 2.68, 2.5, 2.84, 2.29, 0.39)
          return
        }
        m.box(ink, -2.68, 2.51, 2.75, 4.91, 0.59, 0.14)
        m.surface = tile.leaflet
        lettering(m, 'FEED', -2.68, 2.5, 2.84, 2.29, 0.39)
        m.surface = tile.enamel
        for (const d of [-1, 1]) {
          m.label(stripe, -2.68 + d * 1.79, 2.53, 2.84, 1.18, 0.37)
          // R227 (the coordinating session's, 2026-12-22): the one leg's lamp is out at night, where it was red; a red
          // lamp on a post is the sensor's alone, and a feeding deck stands beside many a sensor.
          if (d > 0 || !m.night) light(m, [d * 4.82, 2.12, 2.69], 0.42, 0.19, d < 0)
        }
      })
    }
    // 348, 2026-12-26: at night too, where the park's old relay cabinet stood open to the sky: one walks about up here now (core/breach/decks.ts).
    m.at([0, 0, 0], 0, () => planks(m, 2.16, 2.14, 2.69))
    // R227 (the coordinating session's, 2026-12-22): none by a place's sign, whose word it crossed.
    if (m.night && variant !== FEED_DECK.noBoom) derrick(m)
    rail(m, -5.26, 2.69, 0, 5.14, 4, PI / 2)
    rail(m, 5.26, 2.69, 1.12, 2.89, 3, PI / 2)
    rail(m, -2.66, 2.69, -2.54, 5.18, 5)
    if (m.night) {
      rail(m, -4.15, 2.69, 2.56, 2.28, 2)
      rail(m, 4.24, 2.69, 2.56, 2.09, 2)
      m.at([0.51, 1.59, 2.71], 0, () => rail(m, 0, 0, 0, 5.22, 5), 1, 0.46)
      spill(m, 1.6, 0.041, 1.86, 1.94, 1.37)
      m.at(
        [-1.3, 0.402, 1.74],
        0.42,
        () => {
          m.post(sea, 0, 0, 0, 0.29, 0.66, 0.39)
          m.post(gold, 0, 0.33, 0, 0.4, 0.07, 0.4)
          m.disc(ink, 0, 0.37, 0, 0.34, 0.34)
        },
        1,
        PI / 2,
      )
    } else {
      for (const x of [-3.53, 2.67]) {
        rail(m, x, 2.69, 2.56, x < 0 ? 3.48 : 5.2, 4)
        for (let i = -1; i <= 1; i++) {
          const a = x + i * 1.08
          m.tri(i ? red : gold, [a - 0.44, 3.68, 2.69], [a + 0.44, 3.68, 2.69], [a, 2.97, 2.69])
        }
      }
      // A short awning over the service counter leaves the whole front
      // row and the stairs in view. Guests stand at the bunting.
      for (const x of [-5, -0.56]) {
        m.box(sea, x, 3.78, -2.22, 0.15, 2.2, 0.15)
        m.beam(gold, [x, 3.95, -2.22], [x, 4.62, -0.55], 0.12)
      }
      for (let i = 0; i < 7; i++) {
        const x = -5.37 + 0.74 * i,
          col = i % 2 ? paper : gold
        m.quad(col, [x, 4.99, -2.68], [x + 0.74, 4.99, -2.68], [x + 0.74, 4.6, -0.26], [x, 4.6, -0.26])
        m.panel(col, x + 0.37, 4.47, -0.26, 0.74, 0.27)
        m.tri(col, [x, 4.34, -0.26], [x + 0.74, 4.34, -0.26], [x + 0.37, 4.17, -0.26])
      }
      m.box(sea, -3.68, 3.04, -0.87, 2.54, 0.72, 1.28)
      m.box(paper, -3.68, 3.4, -0.87, 2.7, 0.12, 1.4)
      if (variant === 1) m.at([-3.68, 3.46, -0.82], 0, () => browse(m), 0.35)
      else m.at([-3.76, 3.45, -0.8], 0.25, () => haunch(m), 0.48)
      // A broad gold handrail across the feeding gap.
      m.box(gold, -0.94, 3.77, 2.56, 1.98, 0.12, 0.23)
      m.box(ink, -0.94, 3.49, 2.56, 1.9, 0.42, 0.14)
      m.label(stripe, -0.94, 3.49, 2.64, 1.89, 0.29)
    }
    for (let j = 0; j < 14; j++) {
      const h = ((j + 1) * 2.69) / 14
      m.box(cream, 5.8 - j * 0.349, h / 2, -1.56, 0.35, h, 1.95)
      m.box(ink, 5.8 - j * 0.349, h, -1.56, 0.35, 0.06, 1.95)
    }
    // One stringer reads as a diagonal under the staircase even at far zoom.
    m.beam(sea, [1.19, 2.46, -2.57], [5.82, 0.079, -2.57], 0.13)
    m.beam(gold, [1.19, 2.6, -2.58], [5.82, 0.219, -2.58], 0.113)
    for (const z of [-2.5, -0.61]) {
      m.beam(gold, [5.77, 1.13, z], [1.26, 3.71, z], 0.13)
      for (let j = 0; j < 14; j += 3) m.box(sea, 5.8 - j * 0.349, 0.69 + j * 0.195, z, 0.097, 0.98, 0.097)
    }
    m.shadowShape((a) => {
      a.box(ink, 0, 2.48, 0, 10.83, 0.42, 5.44)
      a.box(ink, 3.6, 1, -1.56, 4.46, 2, 1.96)
      a.box(ink, -2.78, 4.69, -1.47, 5.18, 0.4, 2.42)
      for (const x of [-4.83, -1.59, 1.59, 4.83])
        for (const z of [-2.22, 2.22]) a.box(ink, x, 1.22, z, 0.52, 2.44, 0.51)
    })
    return instance(m.finish())
  },
  (_, __, variant) => [
    [4.82, 2.01, 2.88, 3.81],
    ...(variant === FEED_DECK.noBoom ? [] : [[-0.96, 4.2, 2.14, 3.4, undefined, 'sodium'] satisfies Light]),
  ],
)
