/** R418: the wiper before who sits at the jeep's wheel, which goes once over the glass by itself in the night's fourth car. By this lane's own hand. */
import type { Cut } from '../ink.ts'

/** Standing up from its pivot, the origin; seen mostly from behind it, through the glass (his eye is at -Z): its arm, the blade across that, and the rubber's worn edge. */
export function wiper(m: Cut): void {
  m.post('#1b2430', 0, 0, 0, 0.026, 0.03, 0.022, 8)
  m.beam('#2b3448', [0, 0, 0], [0.012, 0.3, 0.004], 0.015)
  m.beam('#141c2b', [0.03, 0.1, 0], [0.006, 0.5, 0], 0.02, 0.026)
  m.beam('#7d8794', [0.017, 0.13, -0.003], [-0.006, 0.47, -0.003], 0.008, 0.03)
}
