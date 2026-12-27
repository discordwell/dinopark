/** What a jeep on the road wants before it runs (R340), lying in the wet where somebody left it: its battery, or a wheel. By this lane's own hand. */
import { type Cut, cream, gold, ink, paper, red, sea, tile } from '../ink.ts'

export function part(m: Cut, wheel: boolean): void {
  if (wheel) {
    // Flat on its side, a jack's handle across it.
    m.post('#2b3448', 0, 0, 0, 0.47, 0.19, 0.45, 12)
    m.post('#141c2b', 0, 0.19, 0, 0.44, 0.02, 0.4, 12)
    m.post(paper, 0, 0.2, 0, 0.29, 0.02, 0.27, 10)
    m.post(sea, 0, 0.215, 0, 0.2, 0.02, 0.17, 8)
    m.post(gold, 0, 0.23, 0, 0.08, 0.03, 0.07, 6)
    m.beam(cream, [-0.62, 0.03, 0.3], [0.3, 0.25, -0.34], 0.045)
    return
  }
  // Its lid red, its two posts bright, its leads trailing off it.
  m.at([0, 0, 0], 0.35, () => {
    m.box('#3a465c', 0, 0.13, 0, 0.38, 0.26, 0.24)
    m.box(red, 0, 0.275, 0, 0.4, 0.05, 0.26)
    m.box(paper, 0, 0.14, 0.122, 0.26, 0.12, 0.006)
    m.box(gold, 0.02, 0.14, 0.127, 0.05, 0.09, 0.006)
    m.post(gold, -0.12, 0.3, 0, 0.032, 0.05, 0.028, 6)
    m.post(cream, 0.12, 0.3, 0, 0.032, 0.05, 0.028, 6)
    m.beam(cream, [-0.13, 0.3, 0], [0.13, 0.36, 0.02], 0.025)
    m.beam(red, [-0.12, 0.34, 0], [-0.34, 0.03, 0.2], 0.03)
    m.beam(ink, [0.12, 0.34, 0], [0.42, 0.03, 0.12], 0.03)
    m.beam(red, [-0.34, 0.03, 0.2], [-0.5, 0.02, 0.05], 0.03)
  })
}

/** The wiper before who sits at its wheel (R418), standing up from its pivot, seen from both sides of the glass: its arm, the blade across that, and the rubber's worn edge. */
export function wiper(m: Cut): void {
  m.post('#1b2430', 0, 0, 0, 0.026, 0.03, 0.022, 8)
  m.beam('#2b3448', [0, 0, 0], [0.012, 0.3, 0.004], 0.015)
  m.beam('#141c2b', [0.03, 0.1, 0], [0.006, 0.5, 0], 0.02, 0.026)
  m.beam('#7d8794', [0.017, 0.13, -0.003], [-0.006, 0.47, -0.003], 0.008, 0.03)
}

/** An arrow of its dashboard, lit: `hand` -1 to the left of who sits in it, who looks along +Z. */
export function arrow(m: Cut, hand: 1 | -1): void {
  const was = m.surface
  m.surface = tile.lit
  m.at([0, 0, 0], Math.PI, () => {
    m.panel(ink, 0, 0, -0.004, 0.13, 0.075)
    m.tri(gold, [hand * 0.056, 0, 0], [0, hand * 0.034, 0], [0, hand * -0.034, 0])
    m.panel(gold, hand * -0.027, 0, 0, 0.055, 0.028)
  })
  m.surface = was
}
