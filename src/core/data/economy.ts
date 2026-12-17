/**
 * Money, ratings and funding (docs/design/01-mechanics.md rules 4 to 8, 18 to 35, 57 to 60 and
 * tables 3.1 to 3.3). Logic reads these by name and writes no number of its own.
 */
import type { Gap } from '../../contract/ratings.ts'

export const MONEY = {
  /** r4 */
  seedRoundM: 28,
  /** r7: Series A pays this plus `seriesAPerThrillM` per point of demo thrill, if the thrill reaches the gate. */
  seriesABaseM: 80,
  seriesAPerThrillM: 3,
  demoGateThrill: 3,
  /** r11: the delivery fee an errand waives. */
  deliveryM: 5,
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
  /** First, second, third and later moments of a species. */
  novelty: [1, 0.5, 0.25] as readonly number[],
  /** A stretch of more than this many quiet cells is a lull. */
  lullCells: 12,
  lullThrill: 3,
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
  maxPerDay: 4000,
  ticketBaseDollars: 30,
  ticketPerAppealDollars: 1,
  daysPerYear: 365,
  operatingBaseM: 4,
  /** Stations and pens carry their upkeep in PARTS; this is the share of the animals' prices. */
  animalPriceShare: 0.1,
  multipleBase: 6,
} as const

/** r51, r52, r57 to r60 */
export const FUNDING = {
  ipoGateM: 600,
  /** R6: set so that a greedy builder passes about half the time. */
  containLineM: 850,
  bridgeRoundM: 20,
  bridgeDays: 3,
  incidentValuationShare: 0.1,
  killValuationShare: 0.02,
  killAnimalPriceShare: 0.5,
  testRideValuationShare: 0.1,
  /** r57: the drill loses this share per cell of path beyond `drillFreeCells`, at most `drillMaxShare`. */
  drillPerCellShare: 0.02,
  drillFreeCells: 6,
  drillMaxShare: 0.3,
} as const
