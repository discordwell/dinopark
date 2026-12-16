/**
 * The ratings: what investors and guests think of the park. Every number is computed by
 * `rate(park)` from the park alone, and each comes with the factors that made it, so a screen can
 * show the breakdown line by line.
 */
import type { PenId, ViewingPointId } from './ids.ts'
import type { SpeciesId, ViewingKind } from './park.ts'

/** Where a moment stands relative to the fence: inside (glass), at the fence (gap 0), near (1), far (2). */
export type Gap = 'inside' | 'fence' | 'near' | 'far'

/** One factor of a product or one term of a sum, named for the panel. */
export interface Factor {
  readonly label: string
  readonly op: 'times' | 'plus'
  readonly value: number
  /** The rule in docs/design/01-mechanics.md this factor comes from, such as "r19". */
  readonly rule: string
}

export interface Moment {
  readonly view: ViewingPointId
  readonly kind: ViewingKind
  readonly pen: PenId
  readonly species: SpeciesId
  /** Position among the walk's moments, 0 first. */
  readonly order: number
  readonly gap: Gap
  readonly reveal: boolean
  readonly finale: boolean
  /** 1 for the species' first moment, then smaller (the novelty rule). */
  readonly novelty: number
  readonly thrill: number
  readonly fear: number
  readonly thrillFactors: readonly Factor[]
  readonly fearFactors: readonly Factor[]
}

/** A stretch of the walk with no moment, long enough to cost thrill. */
export interface Lull {
  /** Walk route indices, from and to. */
  readonly from: number
  readonly to: number
  readonly cells: number
  readonly thrillCost: number
}

export type FearBand = 'tooTame' | 'right' | 'tooScary'

export interface Headline {
  readonly species: SpeciesId
  readonly pen: PenId
  readonly closeness: number
}

export interface Ratings {
  readonly moments: readonly Moment[]
  readonly lulls: readonly Lull[]
  readonly thrill: number
  /** The mean of the three scariest moments. */
  readonly fear: number
  readonly fearBand: FearBand
  readonly fearFit: number
  /** What guests say about the fear, for the panel (table 3.3). */
  readonly guestQuote: string
  readonly appeal: number
  readonly capacity: number
  readonly guestsPerDay: number
  readonly ticketDollars: number
  readonly revenueM: number
  readonly operatingCostM: number
  readonly profitM: number
  readonly headline: Headline | null
  readonly multiple: number
  /** Profit times the multiple plus unspent cash, before operations' penalties and bonuses. */
  readonly valuationM: number
  /** Every line a ratings panel shows, top to bottom. */
  readonly breakdown: readonly BreakdownLine[]
}

export interface BreakdownLine {
  readonly label: string
  readonly value: number
  readonly unit: 'points' | 'guests' | 'dollars' | 'millions' | 'times' | 'percent'
  readonly factors: readonly Factor[]
}

/** Which bar the valuation is measured against. */
export type Gate = 'seriesA' | 'ipo' | 'contain'

/** One lever the board's card names, with what it is worth in valuation, in millions (rule: bridge card). */
export interface GapToGate {
  readonly lever: 'fear' | 'proximity' | 'novelty' | 'finale' | 'lull' | 'capacity' | 'stations' | 'headline' | 'incidents' | 'drill' | 'cash'
  readonly worthM: number
  /** The board's sentence, such as "guests want to stand closer to a predator". */
  readonly sentence: string
}

export interface GateReport {
  readonly gate: Gate
  readonly targetM: number
  readonly valuationM: number
  readonly reached: boolean
  /** The two largest gaps, largest first (the bridge card shows these). */
  readonly gaps: readonly [GapToGate, GapToGate]
}

/** The IPO valuation: the ratings' valuation with what operations and risk added or took away. */
export interface IpoValuation {
  readonly baseM: number
  readonly incidentsM: number
  readonly killsM: number
  readonly drillM: number
  readonly testRideM: number
  readonly totalM: number
  readonly lines: readonly BreakdownLine[]
}
