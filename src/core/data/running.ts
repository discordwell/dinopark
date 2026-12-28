/**
 * Every number of the zoo's running day (R245, R246; docs/design/round-12/running-days.md): one clock from the first
 * morning, guests who come, walk, look, buy, tire and leave along it, and the parties' asks as dates on it. The rules
 * that read them live in src/core/running; the stars, prices, breakouts and the Act stay frontBack.ts's.
 *
 * Tags as in frontBack.ts: [measured] by tools/play/running.ts, [guess] nobody measured it.
 */

import type { PartyId } from './frontBack.ts'

/** One more whenever a rule in src/core/running changes what a tick or an act does with these numbers unchanged. */
export const RUN_EDITION = 11

export const RUN_CLOCK = {
  /** Ticks of the rules in a second of play at the first speed. */
  ticksASecond: 10,
  /** Ticks an hour of the open day lasts: seven seconds at the first speed. */
  hourTicks: 70,
  /** The day begins at this hour, the night at `night`, and the night runs in `nightTicks`. */
  dawn: 7,
  night: 21,
  nightTicks: 100,
  /** The gate sells from one hour to the other; at `closes` everyone inside turns for home. */
  gateFrom: 7.5,
  gateTo: 17,
  closes: 20,
  /** The three speeds, as multiples of the first: a day is 108, 36 and 18 seconds. */
  speeds: [1, 3, 6],
  /** While a letter is being read the game slows itself to this share of the first speed. It never stops for one. */
  letterSpeed: 0.35,
} as const

/** How the day's guests are spread over the gate's hours: [hour, weight], straight between. */
export const RUN_ARRIVALS: readonly (readonly [number, number])[] = [[7.5, 0.5], [9, 1.3], [11, 1.4], [13, 1], [15, 0.9], [17, 0.35]]

export const RUN_GUESTS = {
  /** People who come together: drawn from these. [guess] */
  party: [1, 2, 2, 3, 3, 4, 4, 5],
  /** Ticks a party takes to walk a cell; going home after closing; and running from an animal that is out. */
  ticksACell: 13,
  hurryTicks: 9,
  runTicks: 5,
  /** Cells a party walks before it is tired, at least and at most; it keeps enough of them to get home. [measured] */
  legs: [48, 84],
  /** Ticks a party stands at a platform, by the pen's stars. */
  lookTicks: [12, 28, 46, 70],
  /** Parties a platform holds at once: plain, a tower of three, of five. [measured] */
  room: { plain: 28, 3: 48, 5: 72 },
  /** Ticks a party waits for room at a platform before it gives up. */
  patience: 120,
  /** How many animals a party would like to see: drawn from these. [guess] */
  wants: [1, 2, 2, 3, 3, 4],
  /** The chance a party stops at a platform it passes on its way to another. */
  stopsOnTheWay: 0.5,
} as const

/** What people do who have come off a ride (running/stroll.ts). [guess] */
export const RUN_STROLL = {
  /** Metres from the foot of the stairs that still count as beside the ride. */
  within: 84,
  /** Ticks before each thing, and at the stairs where there is none. */
  stands: 24,
  watches: 34,
  /** The things a party goes to, at most; and one party in so many stays to watch where there is nothing. */
  most: 3,
  watchers: 2,
} as const

export const RUN_DRAW = {
  /** Ticks for a pen's draw to go from nothing to what its stars promise: word gets round over five hours. */
  riseTicks: 350,
  /** Ticks to fall by as much. */
  fallTicks: 140,
  /** The share of its draw a new pen has at once. */
  first: 0.2,
  /** And a new coaster: the zoo has watched it being built. */
  firstLoud: 0.6,
  /**
   * What those who came for a pen say of it: the share of the last few who got to see it. At nobody the pen draws
   * `least` of its stars' guests, at everybody all of them.
   */
  least: 0.4,
  /** How many parties' word counts. */
  memory: 16,
} as const

export const RUN_MONEY = {
  /** $M a guest pays at the gate. [measured: with `treatM` about the old day's 0.012 a guest] */
  gateM: 0.008,
  /** $M a guest spends at the stall by a platform after a look, by the pen's stars. */
  treatM: [0, 0.0015, 0.003, 0.005],
} as const

export const RUN_KEEPERS = {
  /** The hours a yard's keepers set out with the feed; each round costs half the yard's day. */
  rounds: [8, 14],
  ticksACell: 15,
  feedTicks: 26,
  /** Ticks between two who set out from one door, once each has an animal of his own (R410). */
  apart: 22,
  /** $M a day the vet costs for each animal no keeper feeds: a zoo that fed nobody saved on yards and was the richer for it. [the session's] */
  vetM: 0.4,
} as const

/**
 * When a small escape comes (R268). The page keeps the seconds of play since the last one was over, so the spacing is a
 * person's own time at any speed; everything else is the park's. [the session's; measured by tools/play/running.ts]
 */
export const RUN_ESCAPE = {
  /** Seconds of play after an escape before another can come: never more than one in four minutes. */
  restSeconds: 240,
  /** And after a try that a fence held, which cost him nothing: half of it, so that strong fences do not end the escapes. */
  heldSeconds: 120,
  /** The hours an animal can get out, with the zoo full. */
  from: 10,
  to: 16.5,
  /** The first comes on this day of the first round with keepers, at an hour of its own, once so many seconds have been played. */
  firstDay: 2,
  firstSeconds: 150,
  /** After the rest, the chance an hour with the THREAT needle at nothing, and what a full needle adds. */
  anHour: 0.035,
  threatAdds: 0.11,
  /** The pens' chances of a day (frontback/day.ts breakoutChance) added up that make the needle full: two hungry hunters and a fed one. */
  fullThreat: 0.25,
  /** The needle at least, once the first two are due and need only their hour. */
  dueThreat: 0.6,
  /** The animal that was out last is this much less likely to be the next. */
  again: 0.1,
  /** The share of the tries at an electric fence that it holds after the first, which it always does: of those at wire it holds none. An animal behind it is no less likely to try than behind wire, one alone of its kind as much as one of many. */
  holds: 0.5,
  /** Before the first of all is out: the chance at each half hour that the animal it would have been goes for its new strong fence, ahead of the first one's hour; and the seconds of play from a fence that held to the first, time to hear who is next. */
  firstTry: 0.35,
  nextSeconds: 20,
  /** Hours a new strong fence stands at least before anybody tries it. When it is tried is some hour from then to the end of the next day. */
  freshHours: 3,
  /** And so many fences hold before it at the most: then it is one behind wire, or where there is none one whose fence has held. */
  heldBefore: 2,
  /** Ticks the zoo goes on after an animal is out, before the chair turns: guests are seen to run. */
  beforeTicks: 16,
  /** Ticks the pen stays shut after its animal was led home and nobody was hurt. Any other end leaves it broken (control/result.ts). */
  shutTicks: 105,
  /** Guests within this many path cells of an animal that is out run for the gate. */
  scareCells: 5,
} as const

/** What people say of an escape: the share of its guests the zoo loses or gains the next hours, going back to nothing over so many days. [guess] */
export const RUN_TALK = {
  /** For each guest hurt, and at most. */
  aHurt: 0.035,
  most: 0.3,
  hurtDays: 5,
  /** For one that was over with nobody hurt and every animal home; and for a fence that held before everybody's eyes (R373: with nothing to tell of it a fence kept people away). */
  clean: 0.08,
  cleanDays: 1,
} as const

/**
 * The closing year once the island is named: word is out that the zoo is leaving, and each month it stays on draws this
 * much less, down to `least`. Four fresh players on the year by the button all waited it out for the money, and called it
 * "the best deal in the game and the dullest"; when to go is a question again. Told goodbye, the town comes once more
 * (`goodbye` of the draw more, that month), and falls away by `afterGoodbye` a month from then on. [the session's, guess]
 */
export const RUN_CLOSING = { fadesAMonth: 0.15, least: 0.25, goodbye: 0.6, afterGoodbye: 0.35 } as const

/** A night by lamplight in the closing year (evening.ts): what posters, lamps and a band cost; the share of its draw the zoo has more that day by the months the posters hung; how many times more come for the animal on them and for the ride; what a second night of either is worth of the first; the hour it can still be called for the same day, and the hour the lamps are lit. [guess] */
export const RUN_EVENING = { priceM: 6, posters: [0.08, 0.2, 0.32], star: 0.6, ride: 0.3, again: { pen: 0.5, ride: 0.8 }, till: 12, from: 18.5 } as const

/**
 * The town's last day (lastDay.ts, R382): the goodbye above, with on it what the player pays for. $M for an animal that goes round on foot or on a
 * float, a large one more; for rockets over a pen or a ride; for the ride that goes last. What is on it brings more people (`perM` of the draw for
 * each $M), and so does telling the town early (`told`, by the months ahead). [measured: tools/play/goodbyes.ts]
 */
/** Dawns after one he made something of was given or sold away on which word of it comes (R391), and dawns between two such words. */
export const GONE = { after: 2 } as const

export const LAST_DAY = {
  /** From this month of the closing year on the town asks for it: the fourth. */
  from: 3,
  walkM: { foot: { usual: 2, large: 4 }, float: { usual: 4, large: 7 } },
  /** So many go round at the most, and rockets go up over so many places. */
  walkers: 8,
  skyM: 1.5,
  skies: 6,
  rideM: 4,
  perM: 0.006,
  told: [0, 0.05, 0.1, 0.1],
  /** The hour until which it can still be named, or changed, for the same day. */
  till: 12,
  /** The gate shuts, and those who go round are fetched from their pens between two hours; they set out; and the last of them stands before the tent. */
  fetched: [17.1, 18],
  setsOut: 18.3,
  stands: 21,
} as const

/** What each month of the closing year offers (offers.ts, R269, R329). [guess] */
export const RUN_OFFERS = {
  /** DinoTopia's animals, as a share of their price. */
  saleShare: 0.5,
  /** What somebody pays for one of ours, in its prices: a sale in the zoo gives half. */
  buyerPays: 1.5,
  /** The same of a small zoo that wants company for the one it has. */
  companyPays: 1,
  /** $M for a month at a platform, a pen's own sign, a statue, and a month of tents by a fence. */
  paysM: { film: 2, sign: 1, museum: 5, camp: 3 },
  /** How many more come to an animal once the film crew, or those who said goodbye to it, have gone. */
  fame: { film: 0.4, class: 0.25 },
  /** What singing by the fence every night adds to the THREAT needle. */
  campThreat: 0.35,
} as const

export interface RunRound {
  /** Days the ask runs, its letter's day counted. */
  readonly days: number
  /** $M the party pays once its ask is met, with the next dawn's post: the number on its letter. */
  readonly grantM: number
}

/** $M the zoo opens with. */
export const RUN_START_M = 25

/**
 * The parties' asks on the running clock: their numbers of guests stay frontBack.ts's ROUNDS; the days and the money
 * are the clock's, since a zoo that runs earns between letters. [measured] The money was sent with each letter, and all
 * three fresh players of 2026-12-22 read "+$26M" under an ask as its pay: the last party's never came. Now it is (R283).
 */
export const RUN_ROUNDS: readonly RunRound[] = [
  { days: 3, grantM: 28 },
  { days: 4, grantM: 26 },
  { days: 5, grantM: 26 },
  { days: 4, grantM: 35 },
  { days: 4, grantM: 35 },
  { days: 5, grantM: 0 },
]

/** A missed ask: the share of its money that comes all the same (frontBack's BRIDGE gives 0.5 on the button's day). [the session's] */
export const RUN_MISSED = { nextGrantShare: 0.3 } as const

/**
 * R406: whoever has met an ask before its own day may have the party come on that day and look at what it would like to see. What it pays then, as a
 * share of what it pays now: if it is there, and if it is not. [measured: tools/play/wise/further.ts]
 */
export const FURTHER = {
  pays: {
    founders: { more: 1.7, less: 0.8 },
    welfare: { more: 1.4, less: 0.8 },
    investors: { more: 1.35, less: 0.75 },
  } as Readonly<Partial<Record<PartyId, { readonly more: number; readonly less: number }>>>,
  /** A wish that costs him next to nothing but the waiting pays less more, whoever has it. */
  wish: { close: 1.5 } as Readonly<Partial<Record<string, number>>>,
  /** The hour at which those who are still here are counted, and how many more than on his best evening. */
  dusk: { at: 19, more: 220 },
} as const

export const RUN_LETTERS = {
  /** Ticks into a morning before the post: the first letter, and the one after each stamp, comes with the next dawn. */
  postTicks: 10,
  /**
   * R308: a letter lies unopened till the player opens it, and asks for nothing till then; on the morning so many days on it
   * opens itself. The owner: "players will want to take some time to plan". [the session's; tools/play/pace.ts]
   */
  waits: 3,
  /** After the zoo's last ask so many mornings bring no letter at all; then the Ministry's, which lies there for one: at four, waiting for it was the best a player could do and the dullest (R373). */
  quietDays: 2,
  lastWaits: 1,
} as const
