/**
 * Money, ratings and funding (docs/design/01-mechanics.md rules 4 to 8, 18 to 35, 57 to 60 and
 * tables 3.1 to 3.3). Logic reads these by name and writes no number of its own.
 */
import type { Gap, ValueCause } from '../../contract/ratings.ts'

export const MONEY = {
  /** r4 */
  seedRoundM: 28,
  /** r7: Series A pays this plus `seriesAPerThrillM` per point of demo thrill, if the thrill reaches the gate. */
  seriesABaseM: 80,
  seriesAPerThrillM: 3,
  demoGateThrill: 3,
  /**
   * r11: the delivery fee an errand waived. R39 took the errand away, and with it the only choice the
   * fee made, so a pen's price is its price: 0. (At 5 the section-9 thrill-seeker, who waived three,
   * could no longer afford its own park.)
   */
  deliveryM: 0,
  /** r8, r35: unspent money counts toward valuation at face value. */
  cashToValuation: 1,
  /** Share of the price refunded when a part is removed [contract J]. */
  removeRefund: 0.5,
} as const

/** Table 3.2: a moment's proximity factors and the headline's closeness by gap. */
export const PROXIMITY: Readonly<Record<Gap, { readonly thrill: number; readonly fear: number; readonly closeness: number }>> = {
  inside: { thrill: 2.0, fear: 1.0, closeness: 0.5 },
  fence: { thrill: 1.5, fear: 1.0, closeness: 0.5 },
  near: { thrill: 1.0, fear: 0.7, closeness: 0.3 },
  far: { thrill: 0.6, fear: 0.4, closeness: 0.15 },
}

/** r20 and the note under table 3.2: a ridge cell sees one cell farther, counted as one gap closer. */
export const SIGHT = {
  maxGap: 2,
  ridgeGapBonus: 1,
} as const

/** Table 3.2: bonuses, novelty, reveals, the finale and lulls (r23 to r27). */
export const BONUS = {
  deckThrill: 1.5,
  deckFear: 1.2,
  ridgeThrill: 1.25,
  hungryThrill: 1.2,
  sweetSpotThrill: 1.15,
  revealThrill: 1.25,
  revealQuietCells: 5,
  finaleThrill: 1.5,
  habitatVisibility: 0.8,
  /**
   * First, second and later moments of a species. R83: it was 1, a half, then a quarter for ever, so
   * a $2M platform on a pen already seen added a fixed share of guests however many stood there; a
   * first-timer spent Series B on twenty of them and tripled its park. A second look is a quarter, a
   * third adds nothing.
   */
  novelty: [1, 0.25, 0] as readonly number[],
  /** A stretch of more than this many quiet cells is a lull. */
  lullCells: 12,
  lullThrill: 3,
  /**
   * r27b (R85): thrill lost for each walk cell guests walk again, a spur's way back. A join that turns
   * two spurs into a loop gives it back: small beside an animal, never needed to open.
   */
  walkBackThrill: 0.15,
} as const

/** r14, r15 */
export const PEN_FACTS = {
  habitatForestShare: 1 / 3,
  hungryRangeCells: 3,
  hungryStrength: 1,
} as const

/** r28 to r30 and table 3.3: the fear band. */
export const FEAR = {
  scariestCount: 3,
  low: 4,
  high: 7,
  fitPerPointBelow: 0.1,
  fitPerPointAbove: 0.15,
  fitFloor: 0.4,
  quotes: { tooTame: 'Is that it?', right: 'I screamed. Again!', tooScary: 'I want my money back.' },
} as const

/** r31 to r35 */
export const GUESTS = {
  perAppeal: 40,
  /**
   * R83: was 4,000. With one price for every ticket the visitor center's cap would be the ceiling of
   * every large park's value, so the most dangerous park and a first-timer's would be worth the same.
   */
  maxPerDay: 8000,
  /**
   * R83: one price, whatever the park. It was $30 plus $1 per point of appeal, so appeal paid twice
   * (more guests, each paying more) and the value grew with the square of the park: one Series B
   * rebuild multiplied a first-timer's park 2.75 times (docs/design/economy-account.md). Set where
   * the careful park, which keeps its Series B in the bank, rings the bell at about the gate: $80
   * with R83's rules, $88 once R85's walk back and R86's injured keepers took 11% off it, and $80
   * again (R92) once R93's four days and R94's gentler plant-eaters brought fewer sirens, the base
   * running cost fell to $1M and the demo was seen from Series A's first frame: careful at 1.00 and
   * the first-timer at 2.52 gates at $82 (seeds 1 to 20), so $80 keeps the first-timer under 2.5.
   */
  ticketDollars: 80,
  daysPerYear: 365,
  /**
   * The park's own running cost a year, before stations, pens and animals. It was 4: a lone
   * gallimimus demo did not cover it, so making the park's first animal seen showed -$10.4M in the
   * hand, the most basic good move read as a loss (firstView.test.ts).
   */
  operatingBaseM: 1,
  /** Stations and pens carry their upkeep in PARTS; this is the share of the animals' prices. */
  animalPriceShare: 0.1,
  multipleBase: 6,
} as const

/** r51, r52, r57 to r60 */
export const FUNDING = {
  /**
   * R24, R67, R83: what the IPO needs. Kept: on R83's rules the careful park, which keeps its Series B
   * in the bank, rings the first bell at 0.98 to 1.08 times it (p10 to p90, seeds 1 to 30) and misses
   * on 9 of 30, then makes it after the bridge on 8; the advisor's follower rings it at 0.79 times and
   * makes it after the bridge on all 30.
   */
  ipoGateM: 355,
  /**
   * R6, R24, R67, R83: contain is earned by danger. Measured on R83's rules over seeds 1 to 30
   * (`pnpm play:node arc all 1 30 4 noNight`): the thrill-seeker's first bell is $1,091M to $1,578M,
   * the first-timer's $557M to $1,073M (2 of 30 above $1,000M), the careful park's never above $420M.
   */
  containLineM: 1000,
  bridgeRoundM: 20,
  bridgeDays: 3,
  /**
   * Rule 59a (round six): the share of the founder's stake the bridge round's investors take for its
   * money. The bridge is a second chance that costs the founder, never a better road: a careful park
   * that misses, spends its banked Series B in the bridge and rings again ends at up to 2.18 times
   * the gate it just missed (careful seed 22; `node tools/play-node.ts bridge ... 1 30 2`, every
   * first bell that went public played through a forced bridge too). It needs at least 54.2%; at 55%
   * no player of seven on seeds 1 to 30 ends ahead through the bridge.
   */
  bridgeStakeShare: 0.55,
  /**
   * R75: Series B, the first half's third round. After day `afterDay` of the opening days (R93: two of four) the board pays
   * `profitYears` times what the park earns a year as it stands (r33), so a better park gets more
   * ("If your build is great you get more so it's a virtuous cycle"), and the player builds once
   * more before the remaining days and the bell.
   */
  seriesB: { afterDay: 2, profitYears: 1 },
  incidentValuationShare: 0.1,
  killValuationShare: 0.02,
  killAnimalPriceShare: 0.5,
  /** r57: the drill loses this share per cell of path beyond `drillFreeCells`, at most `drillMaxShare`. */
  drillPerCellShare: 0.02,
  drillFreeCells: 6,
  drillMaxShare: 0.3,
} as const

/** Dollars in a million: revenue is guests times ticket times days, in dollars (r32). */
export const DOLLARS_PER_M = 1_000_000

/**
 * The rule each factor and breakdown line names (Factor.rule), so logic writes no rule number.
 * Bonuses that another rule defines (hungry r15, habitat r14, sweet spot r42, deck r21) are applied
 * in the moment by r23's "times its bonuses (table 3.2)", so they cite r23 and name their own rule
 * in the label.
 */
export const CITE = {
  proximity: 20,
  bonus: 23,
  awe: 23,
  visibility: 23,
  novelty: 24,
  reveal: 25,
  finale: 26,
  lull: 27,
  walkBack: 27,
  fear: 28,
  fearFit: 29,
  appeal: 30,
  guests: 31,
  ticket: 32,
  revenue: 32,
  operating: 33,
  multiple: 34,
  valuation: 35,
  cash: 8,
  demo: 7,
  incident: 51,
  kill: 52,
  drill: 57,
  seat: 58,
  ipoGate: 59,
  containLine: 60,
} as const

/** r59: the board card's sentence for each lever it can name. */
export const BOARD = {
  fear: { tooTame: 'Guests want to be more scared: a scarier animal closer, or a lighter fence.', right: 'Guests are scared just right.', tooScary: 'Guests are too scared: a heavier fence or fewer predators up close.' },
  proximity: 'Guests want to stand closer to a predator.',
  novelty: 'Guests see the same animal too often: a new species is worth more than a second look.',
  finale: 'End the walk on your best moment.',
  lull: 'The walk drags: long stretches with nothing to see cost thrill.',
  capacity: 'Guests are turned away at the gate: add viewing points.',
  stations: 'Security costs too much a year for the park it covers.',
  headline: 'Investors pay for seeing your most dangerous animal up close.',
  incidents: 'Guests were hurt: answer breaches faster from a nearer station.',
  drill: 'The underwriters timed the drill: your command center is too far from the headline.',
  cash: 'Unspent money counts at face value.',
  // R67: the lever that closes a large gap names the animal, never a sum.
  animal: 'Guests want more to see: a {species} pen on the walk.',
} as const

/**
 * R69: a park that misses the bell says why in its own terms, on the IPO card, one sentence. The
 * first that fits: it makes no money; what went wrong this week took more than it fell short by;
 * otherwise what it earns and what investors pay for it. `{...}` are filled from the ratings.
 */
export const MISS_WHY = {
  noProfit: 'The park loses {loss} a year: {guests} guests a day at {ticket} don’t cover its running costs, and investors pay nothing for a loss.',
  operations: 'The park was worth the IPO until this week: guests hurt, animals shot and the drill took {lost} off it.',
  earns: 'The park clears {profit} a year from {guests} guests a day, and investors pay {multiple} times that{headline}. It needed {gap} more.',
  headline: ' for the {species} they can see',
} as const

/** R66: the one or two words beside a part in hand that say why the value would move. */
export const VALUE_CAUSES: Readonly<Record<ValueCause, string>> = {
  outOfSight: 'out of sight',
  closer: 'closer',
  fartherOff: 'farther off',
  scarier: 'scarier',
  tooScary: 'too scary',
  tooTame: 'too tame',
  seenBefore: 'seen before',
  lighterFence: 'lighter fence',
  heavierFence: 'heavier fence',
  upkeep: 'upkeep',
  price: 'price',
  walkDone: 'walk done',
  walkBroken: 'walk broken',
  longWalk: 'long walk',
  turnedAway: 'turned away',
  order: 'order',
  loop: 'no walking back',
  seriesB: 'Series B',
  drill: 'drill',
  guestsHurt: 'guests hurt',
  keeperHurt: 'keeper hurt',
  animalShot: 'animal shot',
}
