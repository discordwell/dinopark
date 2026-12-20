/**
 * The island's scripted players (07 section 20): sim.mjs's six and the two it prints under its table, with the numbers
 * they play by. Read by src/core/island/players.ts only. [sim, all: sim.mjs's players as written, so this table can be
 * set beside 07's]
 */
export type IslandPlayer = 'follower' | 'optimiser' | 'careful' | 'neglect' | 'firstTimer' | 'noSafari' | 'painter' | 'idle' | 'shown'
/** The six of 07 section 20's table, in its column order. */
export const ISLAND_PLAYERS: readonly IslandPlayer[] = ['follower', 'optimiser', 'careful', 'neglect', 'firstTimer', 'noSafari']
/** Core seventeen, step 2: the six and a seventh who sets each zone by the best number its switch shows (stranger X's way). */
export const SEVEN_PLAYERS: readonly IslandPlayer[] = [...ISLAND_PLAYERS, 'shown']

export interface IslandStyle {
  /** Clicks a month at most (the Ice Age's stakes come on top). */
  readonly perMonth: number
  /** A hunt zone's keep is this less PLAYER_RULES.huntKeepLess. */
  readonly keep: number
  /** Reads the sign: sets a keep at the first red head and acts on red. */
  readonly reads: boolean
  /** Prey first, raptors once the prey have doubled. */
  readonly preyFirst: boolean
  /** Stops the month's clicks at the first it cannot pay for. */
  readonly waits: boolean
  /** Money past which it opens land toward the town in the investors' letter. */
  readonly spareM: number
  /** Picks its safari's land for guests a dollar, not for price. */
  readonly picky?: boolean
  /** Never runs a safari: roams large plant-eaters and meets the hunter. */
  readonly noSafari?: boolean
}

export const ISLAND_STYLE: Readonly<Record<IslandPlayer, IslandStyle>> = {
  follower: { perMonth: 4, keep: 12, reads: true, preyFirst: true, waits: true, spareM: 150 },
  optimiser: { perMonth: 6, keep: 12, reads: true, preyFirst: true, waits: false, spareM: 80, picky: true },
  careful: { perMonth: 3, keep: 10, reads: true, preyFirst: true, waits: true, spareM: 200 },
  neglect: { perMonth: 4, keep: 99, reads: false, preyFirst: false, waits: true, spareM: 150 },
  /** Reads the sign only after a crash it saw, and misses "prey first" on odd seeds (players.ts). */
  firstTimer: { perMonth: 3, keep: 12, reads: false, preyFirst: true, waits: true, spareM: 1e9 },
  noSafari: { perMonth: 4, keep: 12, reads: true, preyFirst: true, waits: true, spareM: 150, noSafari: true },
  /** A follower who also paints one plant-eater of the zoo's every month (his "if you spent forever painting a dinosaur"). */
  painter: { perMonth: 4, keep: 12, reads: true, preyFirst: true, waits: true, spareM: 150 },
  /** Pens the crates and builds nothing past the landing. */
  idle: { perMonth: 2, keep: 99, reads: false, preyFirst: true, waits: true, spareM: 1e9 },
  /**
   * Core seventeen, step 2: stranger X's way (docs/play/island-x): opens land as the letters ask, stocks each zone from
   * the animal bar, and sets it by the best number its switch shows (guests in beds, then guests who would come, then
   * the pay a month), reading again each month; follows the assistant's lines (prey first, then raptors; the keep; the
   * field; the resort; the runway). players.ts shownPlan.
   */
  shown: { perMonth: 6, keep: 12, reads: true, preyFirst: true, waits: true, spareM: 1e9 },
}

/** What each player builds to raise a zone's rating, in order, and the rating it aims at (07 rule 10). */
export const ISLAND_SECURE: Readonly<Record<IslandPlayer, { readonly aim: number; readonly list: readonly ('station' | 'fence' | 'guestShelter' | 'guestEscape' | 'moat')[] }>> = {
  follower: { aim: 3, list: ['station', 'fence', 'guestShelter'] },
  optimiser: { aim: 3, list: ['fence', 'guestShelter', 'station'] },
  careful: { aim: 7, list: ['station', 'fence', 'guestShelter', 'guestEscape', 'station', 'moat'] },
  neglect: { aim: 3, list: ['station', 'fence', 'guestShelter'] },
  firstTimer: { aim: 3, list: ['station'] },
  noSafari: { aim: 3, list: ['station', 'fence', 'guestShelter'] },
  painter: { aim: 3, list: ['station', 'fence', 'guestShelter'] },
  idle: { aim: 0, list: [] },
  shown: { aim: 3, list: ['station', 'fence', 'guestShelter'] },
}

export const PLAYER_RULES = {
  /** The assistant's first herd: a dozen gallimimus; raptors once they have doubled. */
  seedPrey: 12,
  /** Raptors bought for a safari, and the large plant-eaters bought to roam. */
  raptors: 6,
  roamHerd: 6,
  /** Nobody builds a zone past this rating on purpose (the advisor's 3 to 7). */
  ratingMost: 7,
  /** A hunt zone's keep: the style's keep less this. */
  huntKeepLess: 4,
  /** Prey a hunt zone holds before a no-safari player brings raptors. */
  huntPreyBefore: 20,
  /** More prey under red only with this much money. */
  preyCashM: 40,
  /** Beds: a resort when this share of them is full or more want to come; the runway when the seats are this close to full. */
  bedsFull: 0.9,
  seatsMargin: 5,
  /** Beds stand empty when those who want to come are under this share of them: a second safari, then roam. */
  bedsEmpty: 0.8,
  /** Land scores: guests for the money, a roam zone's price padded by roamPadM and a picky safari's by safariPadM. */
  roamPadM: 45,
  safariPadM: 30,
  /** The optimiser: keep at most this, at C/optimiserDiv; a hunt zone's keep; a hunt zone's prey; money for roam and a second safari; a restaurant over this many prey. */
  optimiserKeepMost: 12,
  optimiserDiv: 8,
  optimiserHuntKeep: 6,
  optimiserHuntPrey: 10,
  optimiserRoamCashM: 50,
  optimiserSafariCashM: 40,
  optimiserSafariMost: 3,
  optimiserRestaurantPrey: 40,
  /** The careful player builds armouries up to this many in the investors' letter. */
  carefulArmouries: 2,
  /** The month at the zoo each moves on: the careful player waits for the clock's end; the optimiser tries each; the rest go at the lease. */
  movesAtClockEnd: ['careful'] as readonly IslandPlayer[],
  /** A first-timer clicks what is offered: the lobbyists on odd seeds. */
  lobbiesOnOddSeeds: ['firstTimer'] as readonly IslandPlayer[],
  /** The optimiser moves on the month that leaves it most money: what it holds at the cut and this many months of what it then earns. */
  optimiserEarningMonths: 6,
  /** The island's months, at most, before a game is called. */
  monthsMost: 40,
  /**
   * The shown player (core seventeen): the lots it stocks its zones with, in turn, zone by zone (stranger X's ten zones:
   * gallimimus, stegosaurus, triceratops, gallimimus, diplodocus, ...); raptors on a gallimimus zone once its herd
   * doubles; a zone more while the letter is short and this much money is left after its price.
   */
  shownLots: ['gallimimus', 'stegosaurus', 'triceratops', 'gallimimus', 'diplodocus'] as readonly ('gallimimus' | 'stegosaurus' | 'triceratops' | 'diplodocus')[],
  shownSpareM: 5,
  /**
   * Core eighteen (ISLAND_TOWN): in the Tourist Board's letter a player takes land toward the town only while this much
   * more than its price is left, for the letter's own guests (with $5M it cost the Tourist Board's letter on 9 to 18
   * seeds of 20; with 60 the optimiser's met it on 14 and the first-timer's on 11, 07's least 16 and 14; with 90 on
   * 19 and 15, and the follower beside the town on 7 seeds of 10, tools/island-table.ts, .audit/c18/town2.ts). [guess]
   */
  townSpareEarlyM: 90,
  /**
   * Core nineteen, step 1: the players who take the buy IslandView.holds names (the lift) while their letter is short:
   * the shown player each month (it reads the screen). The no-safari player could take it in a month it has nothing
   * else to click (players.ts planMonth), but then it meets the Tourist Board on 13..20 seeds and 07 section 7's
   * "refusing safaris costs the same date" no longer holds, so it stays out. [core's choice; undo: [] (no one), or
   * ['shown', 'noSafari']]
   */
  readsLift: ['shown'] as readonly IslandPlayer[],
} as const

/**
 * A person's pace on the island, for 07 section 2's first hour as built (tools/island-first-hour.ts): minutes for a
 * month's end, a click, the first click of a new kind, and those lost where a rule bites before it is read (a keep, a
 * station, a crash seen). [sim: sim.mjs's TIME for the first-timer; research day.md section 6]
 */
export const FIRST_HOUR_PACE = { monthMin: 0.3, clickMin: 0.35, newKindMin: 1.2, lost: { keep: 2, station: 1.5, crash: 3 } } as const

/**
 * Core twenty, step 1 (a): the bill reader, a follower who reads the month's statement (R187, ISLAND_COSTS on), so
 * that 06 section 10's "left over" is measured on a player who does not spend to zero by habit. From the first month
 * its island made money, it clicks nothing paid that would leave less than `reserveMonths` months of its running costs
 * (kept from the landing, the reserve stalls it: the island loses money until its safari runs); it sets on every zone a pack runs in the keep
 * the sign suggests, at once (the island has no keep on a plant-eater herd: the pack is what holds one down); and
 * where a zone's resorts' card showed a loss last month, it sets their budget a step down (full to half, half to shut),
 * and back to full when more wanted to come last month than the island's beds now hold. [core's; a scripted player,
 * not a rule]
 */
export const READER = { reserveMonths: 2 } as const
