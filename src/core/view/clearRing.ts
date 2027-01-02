/**
 * The one ring there is on the control screen, as the hand has it: about whom an animal is after, or, with the pointer on CLEAR, where a press would clear. After a press it is the one that was just cleared, till the
 * button is ready again or the pointer has left it and come back: the next crowd had been ringed at once, and two of three who pressed it on the great evening wrote that it had taken the wrong one (2027-01-02).
 */
import type { ClearNow } from '../control/clearing.ts'
import { ringOf, type Ring } from '../control/crowd.ts'
import { CLEAR } from '../data/control.ts'
import type { Escape } from '../control/state.ts'

export interface ClearRing {
  /** The pointer is on the button, or is not. */
  over(is: boolean): void
  /** A press has cleared round this animal. */
  cleared(beast: number): void
  /** The ring that is drawn; `hand`: as what a press would do, and not as what is so. */
  of(e: Escape, now: ClearNow): { readonly ring: Ring | null; readonly hand: boolean }
}
export function createClearRing(): ClearRing {
  let on = false, just: number | null = null
  return {
    over(is) { if (is && !on) just = null; on = is },
    cleared(beast) { just = beast },
    of(e, { to, ring }) {
      if (e.tick >= e.callsAt) just = null
      if (just !== null) return { ring: ringOf(e, e.beasts[just]!), hand: false }
      if (!on || !to) return { ring, hand: false }
      return { ring: ring && !ring.told ? ring : { at: to.at, metres: CLEAR.metres, left: 0, told: false }, hand: true }
    },
  }
}
