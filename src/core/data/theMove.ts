/**
 * The move off the zoo's site (06, "Zoo, then island"; R150): the regulatory clock, the assistant's lines and
 * the lobbyists. Read by src/core/frontback/move.ts only. Every line quoted below is the owner's, word for word,
 * his spelling kept (move.test.ts checks each against notes/owner-notes.md); who says it and how it shows are
 * core's guesses, as are the numbers marked so.
 */

/**
 * His name for the park that closed (the owner, 2026-12-19). A published series of books has nearly this name,
 * so it lives here only and every line that says it is built from this constant.
 */
export const DINOTOPIA = 'DinoTopia'

/** The lines of the move, in the order he gives them. */
export type MoveLineId = 'goodNews' | 'badNews' | 'clock' | 'noDice' | 'nothingGreat' | 'lease' | 'resorts'
/** Who says a line: the news of the day, or the player's assistant. [core's guess] */
export type MoveVoice = 'news' | 'assistant'
/**
 * How the screen shows it: a card the player reads and closes, a line in the assistant's chat [core's guess], or
 * 'note': his description of what the game does, kept here as he wrote it and never shown (R156).
 */
export type MoveShow = 'card' | 'chat' | 'note'

export interface MoveLine {
  readonly text: string
  readonly voice: MoveVoice
  readonly show: MoveShow
}

export const MOVE_LINES: Readonly<Record<MoveLineId, MoveLine>> = {
  // (the owner, 2026-12-19) "The good news is that we're now the top-rated dinosaur park in the world!"
  goodNews: { text: "we're now the top-rated dinosaur park in the world!", voice: 'news', show: 'card' },
  // (the owner, 2026-12-19) "The bad news is that this is because DinoTopia is closing up shop after a severe dinosaur-related incident!"
  badNews: { text: `${DINOTOPIA} is closing up shop after a severe dinosaur-related incident!`, voice: 'news', show: 'card' },
  // (the owner, 2026-12-19) the regulatory clock, his sentence whole. It is his note to us, not a line (R156): kept
  // as the description it is and never shown. The screen shows what it describes: the notice, the calendar and the
  // assistant's chat line (src/game/move/moveWords.ts). Edited by the builder lane, 2026-12-19 (was show: 'card').
  clock: {
    text: "you now have to expand to keep up, and the game will give you a regulatory clock. You're told that you have to shut down within a year, you get an in-game timer, and your assistant says he's looking for options.",
    voice: 'news',
    show: 'note',
  },
  // (the owner, 2026-12-19) a month after the lobbyists are paid: "no dice; they're confirmed"
  noDice: { text: "no dice; they're confirmed", voice: 'assistant', show: 'chat' },
  // (the owner, 2026-12-19) "He'll say, like, "I'm looking into other options but nothing great.""
  nothingGreat: { text: "I'm looking into other options but nothing great.", voice: 'assistant', show: 'chat' },
  // (the owner, 2026-12-19) "and then six months later is like "Great news! ...""
  lease: { text: "Great news! I've convinced Tuvalu to grant us a 99-year lease to one of their outlying islands!", voice: 'assistant', show: 'chat' },
  // (the owner, 2026-12-19) "and then he introduces the main mechanic." One slip of the keys corrected (2026-12-26, the owner: "yes you can correct all mistyping").
  // R168 (2026-12-19): the line begins as he began it, with the assistant's own "See...".
  resorts: {
    text: "See... now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortunately, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts.",
    voice: 'assistant',
    show: 'card',
  },
}

/** The colours a crate can be painted, the first as crates come. The screen's inks have the same names (game/running/packCard.ts). */
export const CRATE_WOODS = ['plain', 'red', 'gold', 'green', 'sky', 'violet', 'white'] as const
export const MOVE_CLOCK = {
  /** His "shut down within a year": the clock runs this many months, and at its end the move is taken for the player (R150). */
  months: 12,
  /** A month of the calendar in seconds of play, for the screen. [his side's guess: about a minute] */
  secondsAMonth: 60,
  /** Days of the zoo's takings and upkeep a month earns. [core's guess] */
  daysAMonth: 1,
  /** The month "I'm looking into other options but nothing great." is said, unpaid. [core's guess] */
  nothingGreatMonth: 1,
  /** His "after a month": the lobbyists' answer comes this many months after they are paid. */
  noDiceAfter: 1,
  /** His "six months later": the lease line comes this many months after "nothing great" (month 7). */
  leaseAfter: 6,
  /** His "paying for lobbyists does decrease the timer to when you're allowed to move by 3 months". */
  lobbyCutsMonths: 3,
  /** From this month on he may shut the gate and pack, whether the assistant has found a place or not (R329). [the session's] */
  leaveFrom: 1,
  /** What the lobbyists cost, $M. [core's guess] */
  lobbyM: 10,
} as const

/**
 * What the island council sends with its letter, $M (R273, R373), as every party's letter brought money in the zoo. The runway, the hotel and the
 * command center are the council's own and stand there. It goes by what the zoo came to (running/council.ts): it was the same $24M for everybody, and
 * for one who reckons nothing he built after the last ask was worth anything (wise-1, 2026-12-24). [measured: tools/play/wise/zoo.ts]
 */
export const LANDING = {
  leastM: 13,
  /** For its best day: nothing at `from` guests, all of it at `to`. */
  best: { m: 19, from: 1200, to: 3600 },
  /** For those who came the month the town was told goodbye. */
  goodbye: { m: 5, to: 3000 },
  /** For how it looked: a point for each rail whose view is clean, one for so many kinds of thing to stop for on the way to it, one for a pen in a look of its own; and points for each ride, and each night by lamplight. */
  looks: { m: 10, to: 27, stops: 3, ride: 2, evening: 1 },
  /** For a zoo nobody counted: one packed before there was a count, or made by hand for a test. */
  usualM: 24,
} as const
