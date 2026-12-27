/**
 * The words of the zoo's last year and of its last card. His lines are core's MOVE_LINES, shown as they stand; the two
 * heads below are the start of his own sentences, which core's lines leave off, so a card reads his sentence whole.
 */
import type { MoveLineId } from '../../core/data/theMove.ts'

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
  /** Beside his word about resorts, which "puts me off a little: I don't want a resort, I want my eight" (day-7, 2026-12-27; R421): what stays. */
  yours: 'They are still your animals, and it is your ground.',
} as const

export const MOVE_WORDS = {
  // R259 (play-run-2, play-run-3: "no hint of the odds", "felt like being tricked"): the odds are said before the money goes.
  lobbyDoes: 'They fight the closure for you. A long shot, and the money is gone either way.',
  goOn: 'Go on',
  lobby: 'Lobbyists',
  move: 'Move to the island',
  /** The same before the island is named (R329); what it does stands under it. */
  leave: 'Shut the gate and pack',
  leaveDoes: (cashM: number, councilM: number, startM: number): string => `Nobody has found us a place yet. We wait for one with everything in crates, and earn nothing till then. Only the houses and the walks stay behind. Your $${cashM.toFixed(1)}M, and $${councilM.toFixed(1)}M from whoever takes us in: $${startM.toFixed(1)}M to start with.`,
  /** Before the assistant's news, for one who did not stay for it. */
  waited: (months: number): string => `The gate is shut and everything is in crates. ${months === 1 ? 'A month' : `${['Two', 'Three', 'Four', 'Five', 'Six'][months - 2] ?? months} months`} later:`,
  // Round twenty-three (stranger Z): what the click does to the money stands under the button, before it.
  moveDoes: (cashM: number, councilM: number, startM: number): string => `Your $${cashM.toFixed(1)}M, and $${councilM.toFixed(1)}M from the island council: $${startM.toFixed(1)}M to start with.`,
  /** After it, what the money is for over there: he had 47M in the closing year, and "money is no longer a limit" (day-6, D278). */
  nextPieceM: 30, // the island's cheapest piece with a heart; its own prices are not in what the plain address loads (plainAddress.test.ts), and said.test.ts holds the two together
  next: (m: number): string => `One piece of the island is ours as we land. The next costs $${m}M.`,
  endForced: 'The clock ran out, and the park moved.',
  /** The last card, under a photograph of it: how long, who came, and who goes with him. */
  endDays: (open: number, guests: number, best: number): string => `${open} days. ${guests.toLocaleString('en-US')} people came, ${best.toLocaleString('en-US')} of them on the best one.`,
  endGo: (animals: number): string => (animals === 1 ? 'And one animal goes with us:' : `And ${animals} animals go with us:`),
  /** What was made for them, and the rides (R329): read from the packing list, as the crates are. */
  endThings: (looks: number, statues: number, garden: boolean, gondola: string | null, drawings: readonly string[], shipped: readonly string[] = []): string => {
    const all = [...(looks ? [looks === 1 ? 'the look of one pen' : `the looks of ${looks} pens`] : []), ...(statues ? [statues === 1 ? 'a statue' : `${statues} statues`] : []), ...(garden ? ['the garden'] : []), ...(gondola ? [`the cabins of ${gondola}`] : []), ...shipped.map((d) => `all of ${d}`), ...drawings.map((d) => `the drawing of ${d}`)]
    return all.length ? `With them: ${all.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : ''
  },
  /**
   * The last card's sum, done as a sum is (round twenty-three; round twenty-two's two sentences read as a block at
   * 960 px): what the zoo carried, what the island council adds, and what the island starts with. The builder's words.
   */
  sum: {
    carried: (cashM: number): string => `$${cashM.toFixed(1)}M`,
    carriedIs: 'carried from the zoo',
    landing: (councilM: number): string => `+ $${councilM.toFixed(1)}M`,
    left: (startM: number): string => `= $${startM.toFixed(1)}M`,
    leftIs: 'to start the island with',
  },
  toIsland: 'To the island',
  /** From any of these pages, till the island has begun (day-3, D80). */
  back: 'Back to the zoo',
} as const

