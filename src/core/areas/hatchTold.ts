/**
 * One of those who came home with him says a word of a pen's hatch, once (R428): the first time after that night that a pen's card is open and its hatch shows on the ground.
 * Where none of them lives nobody does. The words are view/seatWords.ts.
 */
import { hasSeat } from './frontSeat.ts'
import type { Isle } from './state.ts'

/** Who is to say it now; null while nobody is. */
export function hatchToTell(isle: Isle): string | null {
  const men = isle.crew?.men ?? []
  return isle.hatch === undefined && men.length > 0 && hasSeat({ isle, cut: false }) ? men[(isle.seed + isle.day) % men.length]!.name : null
}
/** It has been said; null where nobody was to say it. */
export const hatchSaid = (isle: Isle): Isle | null => (hatchToTell(isle) === null ? null : { ...isle, hatch: isle.day })
