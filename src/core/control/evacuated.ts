/**
 * Whether sending everybody out was needed (R387): the same escape played again with the same orders but that one. day-5, 2026-12-26: "nobody told me
 * whether it was needed", after $680K. It is worked out as the escape ends, from what is still in hand then, and kept nowhere.
 */
import { BILL } from '../data/control.ts'
import { playEscape } from './escape.ts'
import type { Escape } from './state.ts'

export interface Evacuated {
  /** $M paid to those who were sent home while something was loose. */
  readonly billM: number
  /** Guests who would have been hurt without it, more than were. */
  readonly spared: number
  /** Guests who were hurt and would not have been without it, by the count alone. */
  readonly fewer: number
}
/** Null where nobody was sent out. */
export function evacuationOf(e: Escape): Evacuated | null {
  if (!e.evacuated) return null
  const without = playEscape(e.park, e.case, e.orders.filter((o) => o.order.kind !== 'evacuate'))
  return { billM: e.paidOut * BILL.sentHome, spared: Math.max(0, without.guestsHurt - e.guestsHurt), fewer: Math.max(0, e.guestsHurt - without.guestsHurt) }
}
