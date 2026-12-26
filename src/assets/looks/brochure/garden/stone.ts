/** A stone with the names of the men a night cost (R390). */
import { ink, type Cut } from '../ink.ts'
import { lettering } from '../lettering.ts'

export function stone(m: Cut, names: readonly string[]): void {
  m.box('#e9dcc0', 0, 0.2, 0, 4.8, 0.4, 2)
  m.at([0, 1.3, -0.2], 0, () => {
    m.box('#fff1d2', 0, 0, 0, 4.2, 2, 0.6)
    names.forEach((n, i) => lettering(m, n.toUpperCase(), 0, 0.7 - i * 0.45, 0.33, Math.min(3.6, n.length * 0.4), 0.34, ink))
  })
}
