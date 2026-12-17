/**
 * The builder's discrete commands (the seed act, Series A, the bridge round, and rebuilding
 * between operations days, r56), and why one is refused.
 */
import type { MemberId, PenId, SiteCell, ViewId } from './ids.ts'
import type { FenceTier, SpeciesId } from './park.ts'

export type BuildingKind = 'visitorCenter' | 'lab' | 'bunker' | 'strongpoint'

/** R34: the game places the visitor center and the lab; the player places these two (r39, r41). */
export type PlacedBuilding = 'bunker' | 'strongpoint'

/** Something placed that `remove` can name. */
export type PlacedRef =
  | { readonly kind: 'pen'; readonly pen: PenId }
  | { readonly kind: 'view'; readonly view: ViewId }
  | { readonly kind: 'station'; readonly cell: SiteCell }
  | { readonly kind: 'tunnel'; readonly pen: PenId }
  | { readonly kind: 'building'; readonly building: PlacedBuilding }
  /** R39: a command center the player does not occupy. */
  | { readonly kind: 'center'; readonly corner: SiteCell }

export type BuilderCommand =
  /** r39, r41. R39: a second command center stands beside the one occupied. */
  | { readonly kind: 'placeBuilding'; readonly building: PlacedBuilding; readonly corner: SiteCell }
  /** R39: move into another command center the player built. */
  | { readonly kind: 'occupy'; readonly corner: SiteCell }
  /** r9 to r11 */
  | { readonly kind: 'placePen'; readonly species: SpeciesId; readonly corner: SiteCell }
  /** r12 */
  | { readonly kind: 'setTier'; readonly pen: PenId; readonly tier: FenceTier }
  /** r18, r19: extend the walk by these cells in order; each touches the one before. */
  | { readonly kind: 'extendWalk'; readonly cells: readonly SiteCell[] }
  /** Take this many cells off the end of the walk. */
  | { readonly kind: 'trimWalk'; readonly count: number }
  /** r18: the order of the viewing points, a permutation of `park.stops`. A new view is appended last. */
  | { readonly kind: 'orderStops'; readonly stops: readonly ViewId[] }
  /** r20, r21: a platform or deck on a walk cell, facing one pen. */
  | { readonly kind: 'placeView'; readonly view: 'platform' | 'deck'; readonly pen: PenId; readonly cell: SiteCell }
  /** r19, r22: a glass tunnel through one pen; extends the walk through these cells. */
  | { readonly kind: 'placeGlass'; readonly pen: PenId; readonly cells: readonly SiteCell[] }
  /** r36, r37 */
  | { readonly kind: 'placeStation'; readonly cell: SiteCell }
  /** r16 */
  | { readonly kind: 'placeTunnel'; readonly pen: PenId }
  | { readonly kind: 'remove'; readonly target: PlacedRef }
  /** r7: show the demo moment to investors. */
  | { readonly kind: 'presentDemo' }
  /** Open to guests. Refused with every reason the park cannot open. */
  | { readonly kind: 'openPark' }

export type BuilderCommandKind = BuilderCommand['kind']

/** Which round a builder command is made in; some commands belong to some rounds only. */
export type BuildRound = 'seed' | 'seriesA' | 'bridge' | 'betweenDays'

/** Why a command is refused. A screen turns each into a sentence with `describeRefusal`. */
export type Refusal =
  | { readonly code: 'notNow'; readonly command: BuilderCommandKind; readonly round: BuildRound }
  | { readonly code: 'outsideSite'; readonly cells: readonly SiteCell[] }
  | { readonly code: 'onWater'; readonly cells: readonly SiteCell[] }
  /** A command center or the strongpoint the visitor center cannot be walked to from without crossing water. */
  | { readonly code: 'cutOffByWater'; readonly corner: SiteCell }
  | { readonly code: 'occupied'; readonly cells: readonly SiteCell[]; readonly by: 'pen' | 'building' | 'station' | 'walk' | 'view' }
  /** r9: pens may not touch each other, water or buildings. */
  | { readonly code: 'penTouches'; readonly cells: readonly SiteCell[]; readonly what: 'pen' | 'water' | 'building' }
  | { readonly code: 'cannotAfford'; readonly costM: number; readonly cashM: number }
  | { readonly code: 'notOnWalk'; readonly cell: SiteCell }
  | { readonly code: 'walkNotJoined'; readonly at: SiteCell }
  | { readonly code: 'walkNotClosed' }
  /** r18: the walk does not reach this stop after the one before it. */
  | { readonly code: 'stopNotReached'; readonly view: ViewId }
  | { readonly code: 'notAPermutation'; readonly stops: readonly ViewId[] }
  /** r20: farther than gap 2 (or 3 from a ridge). */
  | { readonly code: 'cannotSeePen'; readonly cell: SiteCell; readonly pen: PenId }
  /** r21 */
  | { readonly code: 'deckNotAtFence'; readonly cell: SiteCell }
  | { readonly code: 'glassNotThroughPen'; readonly cells: readonly SiteCell[] }
  /** r4: the visitor center stands on the south edge. */
  | { readonly code: 'notSouthEdge'; readonly corner: SiteCell }
  /** r41 */
  | { readonly code: 'strongpointTooCloseToBunker'; readonly cells: number; readonly min: number }
  | { readonly code: 'strongpointTooFarFromWalk'; readonly cells: number; readonly max: number }
  | { readonly code: 'unknownPen'; readonly pen: PenId }
  | { readonly code: 'unknownView'; readonly view: ViewId }
  | { readonly code: 'alreadyPlaced'; readonly building: PlacedBuilding }
  /** R39: no command center stands at this corner, or it is the one occupied. */
  | { readonly code: 'notACenter'; readonly corner: SiteCell }
  | { readonly code: 'notStarter'; readonly species: SpeciesId }
  | { readonly code: 'demoPenTaken' }
  | { readonly code: 'trimTooLong'; readonly count: number; readonly length: number }
  | { readonly code: 'missing'; readonly what: PlacedBuilding | 'demoPen' | 'demoMoment' | 'walk' | 'view' }
  /** r36: these walk cells are more than 10 cells from a station along walk and roads. */
  | { readonly code: 'regulation'; readonly uncovered: readonly SiteCell[] }

/** The verdict on one command before it is applied. `costM` is what it would charge. */
export type CommandCheck =
  | { readonly ok: true; readonly costM: number; readonly riskPoints: number }
  | { readonly ok: false; readonly refusals: readonly [Refusal, ...Refusal[]] }

/**
 * The regulation overlay (r36): every walk cell and its distance in cells to the nearest station,
 * measured along the walk and service roads. Covered when at most REGULATION.radiusCells; null
 * when no station reaches it.
 */
export interface RegulationOverlay {
  readonly cells: readonly { readonly cell: SiteCell; readonly cells: number | null; readonly station: SiteCell | null; readonly covered: boolean }[]
  readonly uncovered: readonly SiteCell[]
  /** The owner's sentence as the game shows it (R10). */
  readonly sentence: string
}

/** Whether the walk is joined up and closed (r18), and where it first reaches each view. */
export type WalkCheck =
  | {
      readonly ok: true
      /** Each stop in `park.stops` order, with the index in `park.walk` of its moment. */
      readonly stops: readonly { readonly view: ViewId; readonly at: number }[]
    }
  | { readonly ok: false; readonly refusals: readonly [Refusal, ...Refusal[]] }

/** A pen's facts that follow from where things are (r13 to r17). */
export interface PenFacts {
  readonly pen: PenId
  readonly cells: readonly SiteCell[]
  /** Four times the side (r12). */
  readonly fenceCells: number
  /** r13: the fence cell nearest the walk. */
  readonly gate: SiteCell
  readonly habitat: boolean
  readonly hungry: boolean
  readonly tunnel: boolean
  readonly deck: boolean
  /** r17: has a defect the seat has not found. */
  readonly defect: boolean
  /** R39 (r42's sweet spot): within sight of the command center the player occupies. */
  readonly watched: boolean
}
