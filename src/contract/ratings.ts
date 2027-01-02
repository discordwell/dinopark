/**
 * The ratings: what investors and guests think of the park (rules 20 to 35, tables 3.1 to 3.3).
 * Never stored: `ratePark(park, risk)` computes every number from the park and the risk record
 * (inspections give sweet spots), and each comes with the factors that made it, so a screen can
 * show the breakdown line by line.
 */
import type { PenId, ViewId } from './ids.ts'
import type { SpeciesId, ViewKind } from './park.ts'

/** Where a moment stands relative to the fence: inside (glass), at the fence (gap 0), near (1), far (2). */
export type Gap = 'inside' | 'fence' | 'near' | 'far'

/** One factor of a product or one term of a sum, named for the panel. */
export interface Factor {
  readonly label: string
  readonly op: 'times' | 'plus'
  readonly value: number
  /** The rule in section 2 of notes/design/01-mechanics.md this factor comes from. */
  readonly rule: number
}

export interface Moment {
  readonly view: ViewId
  readonly kind: ViewKind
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
  /** Indices into `park.walk`, from and to. */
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

/** One lever the board's card names, with what it is worth in valuation, in millions (r59). */
export interface GapToGate {
  readonly lever: 'fear' | 'proximity' | 'novelty' | 'finale' | 'lull' | 'capacity' | 'stations' | 'headline' | 'incidents' | 'drill' | 'cash' | 'animal'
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

/** The IPO valuation (r51, r52, r57, r58): the rating with what operations, the drill and the seat did. */
export interface IpoValuation {
  readonly ratingM: number
  readonly incidentsM: number
  readonly killsM: number
  readonly afterOperationsM: number
  readonly drillCells: number
  readonly drillLossM: number
  /** R39 (r58's test ride): what investors add when the seat watches the headline's pen at the bell. */
  readonly seatM: number
  readonly totalM: number
  readonly lines: readonly BreakdownLine[]
}

/** R66: why a builder command moves the value, said in `VALUE_CAUSES`' words (src/core/data/economy.ts). */
export type ValueCause =
  | 'outOfSight'
  | 'closer'
  | 'fartherOff'
  | 'scarier'
  | 'tooScary'
  | 'tooTame'
  | 'seenBefore'
  | 'lighterFence'
  | 'heavierFence'
  | 'upkeep'
  | 'price'
  | 'walkDone'
  | 'walkBroken'
  | 'longWalk'
  | 'turnedAway'
  | 'order'
  /** R85: a join that lets guests go on instead of walking back. */
  | 'loop'
  /** R93: the week's own moves (weekMoves): Series B's money, guests hurt, a keeper hurt, an animal shot. */
  | 'seriesB'
  /** The park can open: the bell's drill from the command center to the headline counts (r57, R76). */
  | 'drill'
  | 'guestsHurt'
  | 'keeperHurt'
  | 'animalShot'

/** R66: the honest change in value a builder command would make, and its main cause. */
export interface ValueChange {
  /** The value the gauge would show after the command less what it shows now (R76: the walk held while edited, an unseen animal at cost), in millions. */
  readonly deltaM: number
  readonly cause: ValueCause
  /** A new pen no moment sees: what it would add with a platform at its fence on the walk, that platform paid. Null otherwise. */
  readonly seenDeltaM: number | null
  /** R75: with seenDeltaM, the price of seeing it: the cheapest platform at its fence, with the spur it brings off a finished walk. */
  readonly seenCostM?: number | null
}

/** R66: the value against what the next round needs, as one figure for the top bar. */
export interface ValueGauge {
  /** The seed round's Series A raise, or the park's valuation (the IPO valuation once a week is played). */
  readonly valueM: number
  /** What the gate needs: the least Series A the demo can raise, or the IPO gate. */
  readonly targetM: number
  /** valueM / targetM, at least 0. */
  readonly share: number
  readonly gate: Gate
  /**
   * R76: while the walk is open or being re-routed, valueM holds the value as the walk last stood
   * finished and this is what finishing it would make the value (draw the gauge as pending); null otherwise.
   */
  readonly pendingM?: number | null
  /** R76: the part of valueM that is animals nobody sees yet, counted at what they cost ("out of sight"). */
  readonly outOfSightM?: number
}
