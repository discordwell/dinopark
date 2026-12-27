/**
 * Every number of the running zoo (R245, R246, R442; docs/design/13-the-park-builder.md, "Time"): one clock from the first
 * month to the last on the island, guests who come, walk, look, buy, tire and leave along it, and the parties' asks as dates
 * on it. Every length is in months, or a share of one. The rules that read them live in src/core/running; the stars, prices,
 * breakouts and the Act stay frontBack.ts's.
 *
 * Tags as in frontBack.ts: [measured] by tools/play/running.ts, [guess] nobody measured it.
 */

import type { PartyId } from './frontBack.ts'

/** One more whenever a rule in src/core/running changes what a tick or an act does with these numbers unchanged. */
export const RUN_EDITION = 11

export const RUN_CLOCK = {
  /** Ticks of the rules in a second of play at the first speed: the one number for how fast everything goes, the months and the people. */
  ticksASecond: 10,
  /** Ticks of a month: 108 seconds at the first speed, 36 and 18 at the others. */
  monthTicks: 1080,
  /** What is asked again and again while a month runs (does an animal try its fence) is asked so many times in it. */
  steps: 30,
  /** The three speeds, as multiples of the first. */
  speeds: [1, 3, 6],
  /** While a letter is being read the game slows itself to this share of the first speed. It never stops for one. */
  letterSpeed: 0.35,
  // (the owner, 2026-12-27) "the timeframe should measured in months it's like rollercoaster tycoon they don't show you the individual day!"
  /** The month of the year the first zoo opens in, from 0: March. The date runs on from there to the island. */
  opensIn: 2,
} as const

/**
 * What comes once a month or lies about till its turn, and when in the month: shares of it, so that no two come together and the first of a month
 * brings nothing. `news`: the regulator's and the assistant's lines of the closing year; `party`: what a party pays that came to look; `offer`: the closing
 * year's offer, and DinoTopia's animal; `shed`: a new kind for the garden; `fares`: word of one that was given away; `carers`: the keepers settle who goes to whom.
 */
export const RUN_WHEN = { news: 0.12, party: 0.2, offer: 0.3, shed: 0.44, fares: 0.6, carers: 0.9 } as const

/** A pen that was broken: the men of one yard mend one at a time, so many months each. */
export const RUN_MENDS = { months: 0.5 } as const

/**
 * An evening he calls (R442): a night by lamplight, the town's last day, a day of his own on the island. It has the last third of its month, and nothing
 * else ever gets dark by day. All are shares of the month. `till`: it can be called or changed for this month until then; `falls`: the light begins to go;
 * the town comes, those who go round are fetched and are gone from their pens, they set out, the last of them stands before the tent, it is over, and the
 * town goes home. `light`: the hour of a day whose light lies on the park at each, straight between: it is day again as the next month begins.
 */
export const EVENING_TIMES = {
  till: 0.5, falls: 2 / 3,
  comes: [0.667, 0.73], fetched: 0.68, away: 0.731, sets: 0.746, stands: 0.912, over: 0.94, goes: [0.95, 0.978],
  light: [[2 / 3, 13], [0.7, 17.2], [0.746, 18.6], [0.912, 21], [0.94, 24], [0.975, 29.5], [1, 37]],
} as const

export const RUN_GUESTS = {
  /** People who come together: drawn from these. [guess] */
  party: [1, 2, 2, 3, 3, 4, 4, 5],
  /** Ticks a party takes to walk a cell; and running from an animal that is out. */
  ticksACell: 13,
  runTicks: 5,
  /** Cells a party walks before it is tired, at least and at most; it keeps enough of them to get home. [measured, 2026-12-27: 48 to 84 while the gate shut at seven and sent home whoever was far off] */
  legs: [42, 76],
  /** Ticks a party stands at a platform, by the pen's stars. */
  lookTicks: [12, 28, 46, 70],
  /**
   * Parties a platform holds at once: plain, a tower of three, of five. [measured: tools/play/running.ts, 2026-12-27: 28, 48 and 72 while a day's guests came
   * within nine hours of it; they come at one rate the whole month now, and a rail was never full]
   */
  room: { plain: 16, 3: 28, 5: 41 },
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
  /** Months for a pen's draw to go from nothing to what its stars promise: word gets round in a third of one. */
  rises: 0.324,
  /** Months to fall by as much. */
  falls: 0.13,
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
  /** $M a guest spends at the stall by a platform after a look, by the pen's stars. [measured, 2026-12-27: nobody is sent home at seven any more, so each looks at a sixth more pens: a sixth less at each] */
  treatM: [0, 0.0013, 0.0026, 0.0043],
} as const

export const RUN_KEEPERS = {
  /** When in the month a yard's keepers set out with the feed. What a yard costs runs out tick by tick and not with them. */
  rounds: [0.2, 0.7],
  ticksACell: 15,
  feedTicks: 26,
  /** Ticks between two who set out from one door, once each has an animal of his own (R410). */
  apart: 22,
  /** $M a month the vet costs for each animal no keeper feeds: a zoo that fed nobody saved on yards and was the richer for it. [the session's] */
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
  /** The first comes in this month of the first round with keepers, the one its letter was opened in the first, once so many seconds have been played. [measured: about the sixth minute, as it was] */
  firstMonth: 3,
  firstSeconds: 150,
  /** At a moment of its own, a share of its month: the earliest, and so much later at the most; and the first of the closing year, so that a hurried player's second falls in the third month. */
  moment: { from: 0.1, spread: 0.8, closing: 0.25 },
  /** After the rest, the chance a month with the THREAT needle at nothing, and what a full needle adds; each step of the month has its share of it (RUN_CLOCK.steps). */
  aMonth: 0.245,
  threatAdds: 0.77,
  /** The pens' chances of a month (frontback/day.ts breakoutChance) added up that make the needle full: two hungry hunters and a fed one. */
  fullThreat: 0.25,
  /** The needle at least, once the first two are due and need only their hour. */
  dueThreat: 0.6,
  /** The animal that was out last is this much less likely to be the next. */
  again: 0.1,
  /** The share of the tries at an electric fence that it holds after the first, which it always does: of those at wire it holds none. An animal behind it is no less likely to try than behind wire, one alone of its kind as much as one of many. */
  holds: 0.5,
  /** Before the first of all is out: the chance at each step that the animal it would have been goes for its new strong fence, ahead of the first one's moment; and the seconds of play from a fence that held to the first, time to hear who is next. */
  firstTry: 0.16,
  nextSeconds: 20,
  /** Months a new strong fence stands before anybody tries it: some moment between these two, its own for each. */
  fresh: [0.2, 1.4],
  /** And so many fences hold before it at the most: then it is one behind wire, or where there is none one whose fence has held. */
  heldBefore: 2,
  /** Ticks the zoo goes on after an animal is out, before the chair turns: guests are seen to run. */
  beforeTicks: 16,
  /** Months the pen stays shut after its animal was led home and nobody was hurt. Any other end leaves it broken (control/result.ts). */
  shut: 0.1,
  /** Guests within this many path cells of an animal that is out run for the gate. */
  scareCells: 5,
} as const

/** What people say of an escape: the share of its guests the zoo loses or gains, going back to nothing over so many months. [guess] */
export const RUN_TALK = {
  /** For each guest hurt, and at most. */
  aHurt: 0.035,
  most: 0.3,
  hurtMonths: 5,
  /** For one that was over with nobody hurt and every animal home; and for a fence that held before everybody's eyes (R373: with nothing to tell of it a fence kept people away). */
  clean: 0.08,
  cleanMonths: 1,
} as const

/**
 * The closing year once the island is named: word is out that the zoo is leaving, and each month it stays on draws this
 * much less, down to `least`. Four fresh players on the year by the button all waited it out for the money, and called it
 * "the best deal in the game and the dullest"; when to go is a question again. Told goodbye, the town comes once more
 * (`goodbye` of the draw more, that month), and falls away by `afterGoodbye` a month from then on. [the session's, guess]
 */
export const RUN_CLOSING = { fadesAMonth: 0.15, least: 0.25, goodbye: 0.6, afterGoodbye: 0.35 } as const

/** A night by lamplight in the closing year (evening.ts): what posters, lamps and a band cost; the share of its draw the zoo has more that month by the months the posters hung; how many times more come for the animal on them and for the ride; what a second night of either is worth of the first. When it falls in its month: EVENING_TIMES. [guess] */
export const RUN_EVENING = { priceM: 6, posters: [0.08, 0.2, 0.32], star: 0.6, ride: 0.3, again: { pen: 0.5, ride: 0.8 } } as const

/**
 * The town's last day (lastDay.ts, R382): the goodbye above, with on it what the player pays for. $M for an animal that goes round on foot or on a
 * float, a large one more; for rockets over a pen or a ride; for the ride that goes last. What is on it brings more people (`perM` of the draw for
 * each $M), and so does telling the town early (`told`, by the months ahead). [measured: tools/play/goodbyes.ts]
 */
/** Months after one he made something of was given or sold away in which word of it comes (R391), and months between two such words. */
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
  /** Months the ask runs: to the end of the one they lead to, the letter's own counted when it came in the first half of it. */
  readonly months: number
  /** $M the party pays once its ask is met, with the next post: the number on its letter. */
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
  { months: 3, grantM: 28 },
  { months: 4, grantM: 26 },
  { months: 5, grantM: 26 },
  { months: 4, grantM: 35 },
  { months: 4, grantM: 35 },
  { months: 5, grantM: 0 },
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
  /** So many people in the zoo at one moment: so many times the most there have ever been. */
  inside: { times: 1.2 },
} as const

export const RUN_LETTERS = {
  /** Ticks before the first letter of all. */
  firstTicks: 10,
  /** Months from a stamp to the post: what the party pays, and the next letter. [measured, 2026-12-27: it came the morning after, 0.4 to 1 of a day on; with 0.33 the zoo's news was a tenth sooner] */
  post: 0.6,
  /**
   * R308: a letter lies unopened till the player opens it, and asks for nothing till then; so many months on it opens itself.
   * The owner: "players will want to take some time to plan". [the session's; tools/play/pace.ts]
   */
  waits: 3,
  /** After the zoo's last ask so many months bring no letter at all; then the Ministry's, which lies there for one: at four, waiting for it was the best a player could do and the dullest (R373). */
  quiet: 2,
  lastWaits: 1,
} as const
