/** Why not more guests come, as the Guests window says it (whyGuests.ts): the thing that is wrong, and nothing of what it costs, which stands beside it as a number. The island's own are areasWords.ts WHY_FEWER. */
import type { Lack } from '../frontback/rules.ts'
import { LEAVING } from './runWords.ts'

/** The sign for what a pen lacks, pointed at in the list of them. */
export const LACK_IS: Readonly<Record<Exclude<Lack, null>, string>> = { path: 'No path', bowl: 'Not fed', eye: 'Staff areas in view' }

/** "Bruno is", "3 pens are": one by its name, more by how many they are. */
export const areThey = (who: readonly string[], many: string): string => (who.length === 1 ? `${who[0]} is` : `${who.length} ${many} are`)
const at = (who: readonly string[]): string => (who.length === 1 ? who[0]! : `${who.length} pens`)

export const WHY_FEW = {
  /** The one animal that would bring the number beside it: "Too few kinds of animal +196" stood there, and the one he bought brought 105 (a41 of the fifteen jobs, 2026-12-29). */
  kinds: (who: readonly string[]) => `No ${who[0]} yet`,
  animals: (who: readonly string[]) => `One more ${who[0]}`,
  room: () => 'Too little land',
  hungry: (who: readonly string[]) => `${areThey(who, 'animals')} hungry`,
  works: (who: readonly string[]) => `Staff areas in view: ${at(who)}`,
  path: (who: readonly string[]) => `No path to ${at(who)}`,
  broken: (who: readonly string[]) => `Broken fence: ${at(who)}`,
  far: (who: readonly string[]) => `Too far to walk: ${at(who)}`,
  full: (who: readonly string[]) => `Too crowded: ${at(who)}`,
  news: (who: readonly string[]) => `${areThey(who, 'animals')} new`,
  leaving: () => LEAVING,
} as const
