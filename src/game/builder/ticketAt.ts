/**
 * Where the price of a way stands on the ground beside what is in the hand (assets/looks/brochure/hand.ts): never over the ticket with the stars and the guests, nor over another price. In the zoo it had lain
 * under that on one of four turns (whole-1, whole-4), on the island over its stars (jobs-4, 2026-12-30: "only '-4' could be read").
 */
import { ticketWide } from '../../assets/looks/brochure/hand.ts'

export interface Spot { readonly x: number; readonly z: number; readonly y: number }
export interface Ticket { readonly at: Spot; readonly text: string; readonly stars?: true }
/** Pixels a ticket is high, its foot with it. */
const HIGH = 36
/** Metres nearer to the eye it is looked for, a step, and how many steps, where no square of the way is clear. */
const NEARER = 5, STEPS = 24

export function ticketAt(cells: readonly Spot[], text: string, there: readonly Ticket[], toScreen: (p: Spot) => { readonly x: number; readonly y: number } | null): Spot {
  const placed = there.flatMap((t) => { const at = toScreen(t.at); return at ? [{ ...at, wide: ticketWide(t.text, t.stars) }] : [] }), wide = ticketWide(text)
  const clear = (p: Spot): boolean => { const at = toScreen(p); return !at || placed.every((t) => Math.abs(at.y - t.y) >= HIGH || Math.abs(at.x - t.x) >= (wide + t.wide) / 2) }
  const middle = cells.length >> 1, byMiddle = cells.map((c, i) => ({ c, d: Math.abs(i - middle) })).sort((a, b) => a.d - b.d).map(({ c }) => c)
  const on = byMiddle.find(clear)
  if (on) return on
  for (let k = 1; k <= STEPS; k++) for (const c of byMiddle) { const p = { x: c.x + k * NEARER, z: c.z + k * NEARER, y: c.y }; if (clear(p)) return p }
  return byMiddle[0]!
}
