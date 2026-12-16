/**
 * Money, ratings and funding numbers (section 3 of docs/design/01-mechanics.md: tables 3.1 to 3.3).
 * Logic reads these by name and writes no number of its own.
 */
import type { Gap } from '../../contract/ratings.ts'

export const MONEY = {
  /** r2: the seed round. */
  seedRoundM: 28,
  /** r4: Series A pays this plus `seriesAPerThrillM` per point of demo thrill. */
  seriesABaseM: 80,
  seriesAPerThrillM: 3,
  /** r4: the demo moment's thrill must reach this. */
  demoGateThrill: 3,
  /** r11 folded into the errand (R1): the escort an errand saves. */
  escortFeeM: 5,
  /** r5: unspent money counts toward valuation at this rate. */
  cashToValuation: 1,
  /** Share of the price refunded when a part is removed. */
  removeRefund: 0.5,
} as const

/** Table 3.2: a moment's proximity factors by gap. */
export const PROXIMITY: Readonly<Record<Gap, { readonly thrill: number; readonly fear: number; readonly closeness: number }>> = {
  inside: { thrill: 2.0, fear: 1.0, closeness: 0.5 },
  fence: { thrill: 1.5, fear: 1.0, closeness: 0.5 },
  near: { thrill: 1.0, fear: 0.7, closeness: 0.3 },
  far: { thrill: 0.6, fear: 0.4, closeness: 0.15 },
}

/** Rule 14: gaps in cells from the fence, and the sight a ridge adds. */
export const SIGHT = {
  maxGapCells: 2,
  ridgeExtraCells: 1,
} as const

/** Table 3.2: thrill and fear bonuses. */
export const BONUS = {
  deckThrill: 1.5,
  deckFear: 1.2,
  ridgeThrill: 1.25,
  hungryThrill: 1.2,
  sweetSpotThrill: 1.15,
  revealThrill: 1.25,
  /** r19: cells without a moment before a reveal. */
  revealQuietCells: 5,
  finaleThrill: 1.5,
  habitatVisibility: 0.8,
  /** r18: first, second, third and later moments of a species. */
  novelty: [1, 0.5, 0.25] as readonly number[],
  /** r21: a stretch longer than this without a moment is a lull and costs `lullThrill`. */
  lullCells: 12,
  lullThrill: 3,
} as const

/** Rule 8 and 9: habitat and hungry. */
export const PEN_FACTS = {
  habitatForestShare: 1 / 3,
  hungryRangeCells: 3,
  hungryStrength: 1,
} as const

/** Table 3.3 and rules 22 to 24: the fear band. */
export const FEAR = {
  scariestCount: 3,
  low: 4,
  high: 7,
  fitPerPointBelow: 0.1,
  fitPerPointAbove: 0.15,
  /** r23: appeal never falls below this share of thrill. */
  fitFloor: 0.4,
  quotes: { tooTame: 'Is that it?', right: 'I screamed. Again!', tooScary: 'I want my money back.' },
} as const

/** Rules 25 to 29: guests, ticket, revenue, costs, the multiple. */
export const GUESTS = {
  perAppeal: 40,
  maxPerDay: 4000,
  ticketBaseDollars: 30,
  ticketPerAppealDollars: 1,
  daysPerYear: 365,
  operatingBaseM: 4,
  /** Operating cost also takes this share of the animals' prices (stations and pens are in PARTS.upkeepM). */
  animalPriceShare: 0.1,
  multipleBase: 6,
} as const

/** Rules 43, 45 and the rulings R3 and R6: the gates and what operations moves. */
export const FUNDING = {
  ipoGateM: 600,
  /** R6: the contain line above the gate. Set by the simulation so a greedy builder earns it about half the time. */
  containLineM: 750,
  bridgeRoundM: 20,
  /** r43 */
  incidentValuationShare: 0.1,
  killValuationShare: 0.02,
  killAnimalPriceShare: 0.5,
  /** r38 */
  testRideValuationShare: 0.1,
} as const
