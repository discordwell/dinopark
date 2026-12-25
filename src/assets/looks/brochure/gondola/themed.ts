// A line that is on the posters (R366): over each station a hoarding with the three animals it is for, and one of them on each side of every cabin.
// Three players took a theme, had more guests for it and saw no difference.
import type { SpeciesId } from '../../../../contract/park.ts'
import { type Cut, ink, paper, PI } from '../ink.ts'
import { profile } from '../plaque.ts'
import { round } from '../signs.ts'
import type { LineInks } from './seam.ts'

/** The hoarding: its middle over the ground, its half width, and a medallion's radius. Clear of the canopy's lamp at 22 m. */
const BOARD = { y: 28.6, half: 14.6, high: 10.4, r: 4.1 } as const

/** Over a station's canopy, facing +Z: the game turns it to who looks at the plan. */
export function themeBoard(m: Cut, who: readonly SpeciesId[], c: LineInks): void {
  for (const x of [-10.4, 10.4]) m.box(ink, x, 20.4, -0.5, 0.9, 8, 0.9)
  m.box(ink, 0, BOARD.y, 0, BOARD.half * 2 + 1, BOARD.high + 1, 0.8)
  m.panel(c.cabins, 0, BOARD.y, 0.44, BOARD.half * 2, BOARD.high)
  m.panel(c.lamps, 0, BOARD.y - BOARD.high / 2 + 0.55, 0.47, BOARD.half * 2, 0.6)
  who.slice(0, 3).forEach((s, i) => {
    const x = (i - (Math.min(3, who.length) - 1) / 2) * 9.4
    round(m, ink, x, BOARD.y + 0.35, 0.5, BOARD.r + 0.35)
    round(m, paper, x, BOARD.y + 0.35, 0.55, BOARD.r)
    profile(m, s, x, BOARD.y + 0.3, 0.62, 0.22, 0.254)
  })
  m.shadowShape((p) => p.box(ink, 0, BOARD.y, 0, BOARD.half * 2, BOARD.high, 0.8))
}
/** On both sides of a cabin's tub, or of a chair's back. */
export function themeCrest(m: Cut, who: SpeciesId, chair: boolean): void {
  for (const s of [-1, 1]) m.at([s * (chair ? 2.08 : 2.12), chair ? -2.6 : -3.25, 0], (s * PI) / 2, () => {
    round(m, ink, 0, 0, 0.02, 1.08)
    round(m, paper, 0, 0, 0.05, 0.96)
    profile(m, who, 0, 0, 0.09, 0.052, 0.06)
  })
}
