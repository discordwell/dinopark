/**
 * The move off the zoo's site (06; R150): the regulatory clock, the assistant's lines and
 * the lobbyists. Read by src/core/frontback/move.ts only. Every line below that is shown is the owner's, word for
 * word, his spelling kept (move.test.ts holds each by its print); who says it and how it shows are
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
 * 'note': a description of what the game does, kept here and never shown (R156).
 */
export type MoveShow = 'card' | 'chat' | 'note'

export interface MoveLine {
  readonly text: string
  readonly voice: MoveVoice
  readonly show: MoveShow
}

export const MOVE_LINES: Readonly<Record<MoveLineId, MoveLine>> = {
  // Owner's wording, 2026-12-19: the good news. It stays as it is.
  goodNews: { text: "we're now the top-rated dinosaur park in the world!", voice: 'news', show: 'card' },
  // Owner's wording, 2026-12-19: the bad news, which is the reason for the good. It stays as it is.
  badNews: { text: `${DINOTOPIA} is closing up shop after a severe dinosaur-related incident!`, voice: 'news', show: 'card' },
  // (the owner, 2026-12-19) the regulatory clock. It is a note to us, not a line (R156): kept
  // as the description it is and never shown. The screen shows what it describes: the notice, the calendar and the
  // assistant's chat line (src/game/move/moveWords.ts). Edited by the builder lane, 2026-12-19 (was show: 'card').
  clock: {
    text: 'The regulator sets a day by which the zoo has to close; a calendar counts down to it, and the assistant searches for another site.',
    voice: 'news',
    show: 'note',
  },
  // Owner's wording, 2026-12-19: the lobbyists' answer, a month after they are paid.
  noDice: { text: "no dice; they're confirmed", voice: 'assistant', show: 'chat' },
  // Owner's wording, 2026-12-19: the assistant has found no good place yet.
  nothingGreat: { text: "I'm looking into other options but nothing great.", voice: 'assistant', show: 'chat' },
  // Owner's wording, 2026-12-19: half a year after that, the lease.
  lease: { text: "Great news! I've convinced Tuvalu to grant us a 99-year lease to one of their outlying islands!", voice: 'assistant', show: 'chat' },
  // Owner's wording, 2026-12-19: the assistant explains the island's main rule of play. One slip of the keys corrected, with his leave (2026-12-26).
  // R168 (2026-12-19): the line begins as he began it, with the assistant's own first word.
  resorts: {
    text: "See... now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortunately, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts.",
    voice: 'assistant',
    show: 'card',
  },
}

/** The colours a crate can be painted, the first as crates come. The screen's inks have the same names (game/running/packCard.ts). */
export const CRATE_WOODS = ['plain', 'red', 'gold', 'green', 'sky', 'violet', 'white'] as const
export const MOVE_CLOCK = {
  /** The clock runs this many months (the owner's), and at its end the move is taken for the player (R150). */
  months: 12,
  /** A month of the calendar in seconds of play, for the screen. [his side's guess: about a minute] */
  secondsAMonth: 60,
  /** Days of the zoo's takings and upkeep a month earns. [core's guess] */
  daysAMonth: 1,
  /** The month the `nothingGreat` line is said, unpaid. [core's guess] */
  nothingGreatMonth: 1,
  /** The owner's: the lobbyists' answer comes this many months after they are paid. */
  noDiceAfter: 1,
  /** The owner's: the lease line comes this many months after `nothingGreat` (month 7). */
  leaseAfter: 6,
  /** The owner's: lobbyists, once paid, let the player move this many months sooner. */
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
