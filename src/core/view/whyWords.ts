/** Why not more guests come, as the Guests window says it (whyGuests.ts): the thing that is wrong, and nothing of what it costs, which stands beside it as a number. The island's own are areasWords.ts WHY_FEWER. */
import { LEAVING, WAY_NAMES } from './runWords.ts'


/** "Bruno is", "3 pens are": one by its name, more by how many they are. */
export const areThey = (who: readonly string[], many: string): string => (who.length === 1 ? `${who[0]} is` : `${who.length} ${many} are`)
/** Pens and rides each by what they are: "3 pens" stood there of a coaster and two gondolas, and one looked for the crowded pen for 34 pictures (2027-01-02). */
const at = (pens: readonly string[], rides: readonly string[] = []): string => [pens.length > 1 ? `${pens.length} pens` : pens, rides.length > 1 ? `${rides.length} rides` : rides].flat().join(', ')

export const WHY_FEW = {
  /** The one animal that would bring the number beside it: "Too few kinds of animal +196" stood there, and the one he bought brought 105 (a41 of the fifteen jobs, 2026-12-29). */
  kinds: (who: readonly string[]) => `No ${who[0]} yet`,
  animals: (who: readonly string[]) => `One more ${who[0]}`,
  room: () => 'Too little land',
  hungry: (who: readonly string[]) => `${areThey(who, 'animals')} hungry`,
  works: (who: readonly string[]) => `Staff areas in view: ${at(who)}`,
  path: (who: readonly string[]) => `No path to ${at(who)}`,
  broken: (who: readonly string[]) => `Broken fence: ${at(who)}`,
  far: (who: readonly string[], rides?: readonly string[]) => `Too far to walk: ${at(who, rides)}`,
  full: (who: readonly string[], rides?: readonly string[]) => `Too crowded: ${at(who, rides)}`,
  /** Of the rating alone. */
  shut: (who: readonly string[], rides?: readonly string[]) => `Closed: ${at(who, rides)}`,
  /** Nothing is wrong with it, and there is more to be had: by the name of its card's button. */
  round: (who: readonly string[]) => `${WAY_NAMES.round}: ${at(who)}`,
  leaving: () => LEAVING,
} as const
