/**
 * The move's screen words (the test page only). His lines are core's MOVE_LINES, shown as they stand; the two
 * heads below are the start of his own sentences, which core's lines leave off, so a card reads his sentence whole.
 */
import { MOVE_CLOCK, type MoveLineId } from '../../core/data/theMove.ts'
import type { MoveRefusal } from '../../core/frontback/move.ts'

/** A month as the island's top bar counts it (islandWords' personMonth): from 1, where the rules count from 0. */
const personMonth = (index: number): number => index + 1

export const MOVE_HEAD: Readonly<Partial<Record<MoveLineId, string>>> = {
  // (the owner, 2026-12-19) "The good news is that we're now the top-rated dinosaur park in the world!"
  goodNews: 'The good news is that',
  // (the owner, 2026-12-19) "The bad news is that this is because DinoTopia is closing up shop after a severe dinosaur-related incident!"
  badNews: 'The bad news is that this is because',
}

/**
 * What the screen shows in place of his note about the regulatory clock (R156; core's MOVE_LINES.clock, show
 * 'note'): the notice on its card, and the assistant's chat line. Both are ours (the builder lane, 2026-12-19),
 * not his: the notice in as few words as its picture allows, the chat line from his "your assistant says he's
 * looking for options". The calendar on screen is the timer.
 */
export const MOVE_NOTE = {
  notice: 'The park must shut down within a year.',
  options: "I'm looking for options.",
} as const

export const MOVE_WORDS = {
  /**
   * Round twenty-three, stranger Y (whole-y, frames/110): the closure year "took every tool away": no letter, no goal,
   * two buttons nothing explained and pens that no longer answered. The bar says who asks and what winning the year is;
   * each button says what it does before the click; a pen clicked says it is still the player's. The builder's words.
   */
  closureFrom: 'The Ministry',
  closureSays: 'The park must shut down within a year.',
  closureGoal: 'Keep the zoo earning while your assistant finds it a new home.',
  closureGoalFound: 'Move when you are ready, before the clock runs out.',
  // R259 (play-run-2, play-run-3: "no hint of the odds", "felt like being tricked"): the odds are said before the money goes.
  lobbyDoes: 'They fight the closure for you. A long shot, and the money is gone either way.',
  /** Round twenty-five: a month's takings by the cash as the month turns. */
  monthEarned: (earnedM: number): string => (earnedM >= 0 ? `+$${earnedM.toFixed(1)}M` : `−$${(-earnedM).toFixed(1)}M`),
  monthDoes: (earnedM: number): string => (earnedM >= 0 ? `The zoo earns $${earnedM.toFixed(1)}M a month.` : `The zoo costs $${(-earnedM).toFixed(1)}M a month.`),
  penGoes: (name: string, animal: string): string => `${name}, the ${animal}, is still yours: it goes where the zoo goes.`,
  goOn: 'Go on',
  nextMonth: 'Next month',
  lobby: 'Lobbyists',
  lobbyPaid: 'Lobbyists paid',
  move: 'Move to the island',
  // Round twenty-three (stranger Z): the landing's price was first seen after the click; it stands under the button.
  moveDoes: (priceM: number, leftM: number): string => `The landing costs $${priceM.toFixed(1)}M, leaving $${leftM.toFixed(1)}M.`,
  assistant: 'Your assistant',
  monthsLeft: (n: number): string => `${n} ${n === 1 ? 'month' : 'months'} left`,
  endForced: 'The clock ran out, and the park moved.',
  // Round twenty-three (stranger Z): `month` is the clock's own count from 0; the card says the calendar's leaf (month + 1),
  // where it said 5 under a calendar lit at 6.
  endMoved: (animals: number, month: number): string => `Moved in month ${Math.min(month + 1, MOVE_CLOCK.months)} with ${animals} ${animals === 1 ? 'animal' : 'animals'}.`,
  /**
   * The last card's sum, done as a sum is (round twenty-three; round twenty-two's two sentences read as a block at
   * 960 px): what the zoo carried, the landing taken off it, and what the island starts with. The builder's words.
   */
  sum: {
    carried: (cashM: number): string => `$${cashM.toFixed(1)}M`,
    carriedIs: 'carried from the zoo',
    landing: (priceM: number): string => `− $${priceM.toFixed(1)}M`,
    landingIs: 'the landing: the first land, the airstrip, the control room and a resort',
    left: (leftM: number): string => `= $${leftM.toFixed(1)}M`,
    leftIs: 'to start the island with',
  },
  toIsland: 'To the island',
  /** The first screen's Continue card for a run saved at the move (the island day). */
  /** The same card for a run saved on the island (round twenty-two: a reload opens the island). */
  // Round twenty-four: the month as the island's top bar counts it (from 1), not the rules' index.
  whereIsland: (month: number): string => `The island, month ${personMonth(month)}.`,
  /** The Continue card in the night over the island (round twenty-four, step 1: it said the island's month). */
  whereNight: 'The night on the island, after its last day.',
  /** The Continue card on the morning after, before its first month ends. */
  whereMorning: (month: number): string => `The island, the morning after the night, month ${personMonth(month)}.`,
  whereMove: (animals: number): string => `The move, with ${animals} ${animals === 1 ? 'animal' : 'animals'}.`,
} as const

/**
 * The card the island opens on the morning after its night (round twenty-four, step 1): that it is the morning after,
 * how the night ended, who fell and what was lost. The island's screen then shows each loss on its zone.
 */
/**
 * (2026-12-19, R185) The island's day is cut, not closed: at the cut the screen passes to the night with no card and no
 * line, as the zoo's breach does; what ended the day is said on the morning's card (MORNING_CARD.ended). Undo: `card:
 * true`, which puts NIGHT_CARD back over the island's last frame.
 */
export const ISLAND_CUT = { card: false } as const

/**
 * The card between the island's last day and its night, shown only with `ISLAND_CUT.card` (hand play, round
 * twenty-four: the investors' bell cut the island straight into the control room, with no word that the day was over
 * or why). Its button is the click the night's first look needs.
 */
export const NIGHT_CARD = {
  title: 'The last day is over',
  part: 'The Ice Age’s last part is staked. That was the island’s last day.',
  bell: 'The investors’ date has passed. That was the island’s last day.',
  falls: 'Night falls on the island.',
  go: 'Into the night',
} as const

export const MORNING_CARD = {
  title: 'The morning after the night',
  /** What ended the island's day (R185: said the morning after, not at the cut). */
  ended: (by: 'part' | 'bell'): string => (by === 'part' ? 'The day ended when the Ice Age’s last part was staked.' : 'The day ended on the investors’ date.'),
  plane: 'The night is over. The airstrip is open, and guests land again today.',
  town: (opensMonth: number): string => `You ran for the town. The airstrip is shut until month ${personMonth(opensMonth)}.`,
  fallen: (names: readonly string[]): string => (names.length === 0 ? 'None of your staff fell in the night.' : `Fell in the night: ${names.join(', ')}.`),
  lost: (lots: readonly string[]): string => (lots.length === 0 ? 'No animal was lost.' : `Animals lost: ${lots.join(', ')}.`),
  go: 'To the island',
} as const

/**
 * Where a man fell in the night over the island, said by the island's own parts (round twenty-four, step 2; the zoo's
 * card says "the Shelter"): the strip's control room, the plane (whose door is the night's shelter, 07 section 11),
 * a zone's station by the zone's land, the airstrip (the landing's visitor center and lab).
 */
export const NIGHT_PLACE = {
  control: 'control room',
  shelter: 'plane',
  airstrip: 'airstrip',
  station: (land: string): string => `station on the ${land.toLowerCase()}`,
  keeperYard: (land: string): string => `keepers' yard on the ${land.toLowerCase()}`,
} as const

/** A refused click's three words, as the hand's tickets say them. */
export const MOVE_TICKET = (r: MoveRefusal): string =>
  r.code === 'cash' ? `NEED $${r.priceM.toFixed(1)}M` : r.code === 'not-yet' ? 'NOT YET' : r.code === 'same' ? 'NO CHANGE' : 'MOVED'
