/**
 * One of those who came home with him says a word of a pen's hatch, once (R429): with a pen's card open and its hatch shown on the ground, some days after that night, and some
 * after the word about the front seat (seatTold.ts, D326), which comes first. Where none of them lives nobody does. The words are view/seatWords.ts.
 */
import { hasSeat } from './frontSeat.ts'
import { seatWaits } from './seatTold.ts'
import type { Isle } from './state.ts'

/** Days after the night, and after the other word. */
const AFTER = 3

/** Who is to say it now; null while nobody is. */
export function hatchToTell(isle: Isle): string | null {
  const men = isle.crew?.men ?? []
  if (isle.hatch !== undefined || !men.length || !hasSeat({ isle, cut: false }) || seatWaits(isle)) return null
  return isle.day - Math.max(isle.big!.came!, isle.seat?.said ? isle.seat.on ?? 0 : 0) >= AFTER ? men[(isle.seed + isle.day) % men.length]!.name : null
}
/** It has been said; null where nobody was to say it. */
export const hatchSaid = (isle: Isle): Isle | null => (hatchToTell(isle) === null ? null : { ...isle, hatch: isle.day })
