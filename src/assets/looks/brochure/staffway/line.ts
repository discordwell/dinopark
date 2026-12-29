/**
 * The line in the hand, like an underground map's: which tunnel serves which pen, laid over all there is while he sets down a pen or a yard, or has the window of one
 * open. Bright blue with a pearl at each square; amber, broken and crossed where it ends too far off, so that the two are told apart without their colours.
 * The owner chose it with look B (2026-12-29); what lies in the grass under it has changed since, and this has not.
 */
import { type Cut, type V, PI, paper } from '../ink.ts'
import { flat } from '../terrain.ts'
import { SQUARE, type Door, type Lit, type Run } from './seam.ts'

const edge = '#09293c', half = SQUARE / 2
const ink = (lit: Lit): string => (lit === 'tooFar' ? '#ff682d' : '#16e7ff')

/** One square of it. */
export function line(m: Cut, joins: Run['joins'], lit: Lit): void {
  const far = lit === 'tooFar', col = ink(lit)
  const strip = (from: number, to: number): void => {
    const stop = to === half ? to : to - 0.43
    flat(m, edge, 0, 0.49, -(from + to) / 2, 5.4, to - from)
    flat(m, col, 0, 0.55, -(from + stop) / 2, 3.75, stop - from)
  }
  for (let i = 0; i < 4; i++) if (joins & (1 << i)) m.at([0, 0, 0], (-i * PI) / 2, () => { if (far) { strip(3, 6.2); strip(8.2, half) } else strip(2.7, half) })
  m.disc(edge, 0, 0.62, 0, 4.3, 4.3, 12)
  m.disc(col, 0, 0.68, 0, 3.48, 3.48, 12)
  if (far) for (const i of [0, 1]) m.at([0, 0.75 + i * 0.04, 0], (i * PI) / 2, () => flat(m, paper, 0, 0, 0, 1.12, 5.4))
  else m.disc(paper, 0, 0.76, 0, 2.23, 2.23, 12)
}

/** Its end, from the fence to a pen's door. */
export function lineIn(m: Cut, from: Door['from'], lit: Lit): void {
  m.at([0, 0, 0], from === 'behind' ? 0 : from === 'left' ? PI / 2 : -PI / 2, () => {
    for (const [col, y, w] of [[edge, 0.52, 2.7], [ink(lit), 0.59, 1.875]] as const) m.quad(col, [-w, y, -4.6], [w, y, -4.6], [w / 2, y, -1.75], [-w / 2, y, -1.75])
  })
}

/** Round an arch that springs at `spring` and is `r` from its middle to its outer edge, just before `z`; with gaps where it ends too far off. */
export function ring(m: Cut, lit: Lit, r: number, spring: number, z: number): void {
  const arch = (out: number, before: number): V[] => [[-r - out, 0, z + before], ...Array.from({ length: 13 }, (_, i): V => { const a = PI - (i * PI) / 12; return [(r + out) * Math.cos(a), spring + (r + out) * Math.sin(a), z + before] }), [r + out, 0, z + before]]
  for (const [out, inner, before, col] of [[0.6, -0.31, 0, edge], [0.43, -0.17, 0.075, ink(lit)]] as const) {
    const a = arch(out, before), b = arch(inner, before)
    for (let i = 1; i < a.length; i++) if (!before || lit !== 'tooFar' || i % 2) m.quad(col, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
  }
}
