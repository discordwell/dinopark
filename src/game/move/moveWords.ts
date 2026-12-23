/**
 * The move's screen words (the test page only). His lines are core's MOVE_LINES, shown as they stand; the two
 * heads below are the start of his own sentences, which core's lines leave off, so a card reads his sentence whole.
 */
import { MOVE_CLOCK, type MoveLineId } from '../../core/data/theMove.ts'
import type { MoveRefusal } from '../../core/frontback/move.ts'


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
  // Round twenty-three (stranger Z): what the click does to the money stands under the button, before it.
  moveDoes: (councilM: number, startM: number): string => `The island council adds $${councilM.toFixed(1)}M: $${startM.toFixed(1)}M to start with.`,
  assistant: 'Your assistant',
  monthsLeft: (n: number): string => `${n} ${n === 1 ? 'month' : 'months'} left`,
  endForced: 'The clock ran out, and the park moved.',
  // Round twenty-three (stranger Z): `month` is the clock's own count from 0; the card says the calendar's leaf (month + 1),
  // where it said 5 under a calendar lit at 6.
  endMoved: (animals: number, month: number): string => `Moved in month ${Math.min(month + 1, MOVE_CLOCK.months)} with ${animals} ${animals === 1 ? 'animal' : 'animals'}.`,
  /** The running zoo's last card, under a photograph of it: how long, who came, and who goes with him. */
  endDays: (open: number, guests: number, best: number): string => `${open} days. ${guests.toLocaleString('en-US')} people came, ${best.toLocaleString('en-US')} of them on the best one.`,
  endGo: (animals: number): string => (animals === 1 ? 'And one animal goes with us:' : `And ${animals} animals go with us:`),
  /**
   * The last card's sum, done as a sum is (round twenty-three; round twenty-two's two sentences read as a block at
   * 960 px): what the zoo carried, what the island council adds, and what the island starts with. The builder's words.
   */
  sum: {
    carried: (cashM: number): string => `$${cashM.toFixed(1)}M`,
    carriedIs: 'carried from the zoo',
    landing: (councilM: number): string => `+ $${councilM.toFixed(1)}M`,
    landingIs: 'from the island council, with its first letter',
    left: (startM: number): string => `= $${startM.toFixed(1)}M`,
    leftIs: 'to start the island with',
  },
  toIsland: 'To the island',
} as const

/** A refused click's three words, as the hand's tickets say them. */
export const MOVE_TICKET = (r: MoveRefusal): string =>
  r.code === 'cash' ? `NEED $${r.priceM.toFixed(1)}M` : r.code === 'not-yet' ? 'NOT YET' : r.code === 'same' ? 'NO CHANGE' : 'MOVED'
