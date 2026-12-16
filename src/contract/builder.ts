/**
 * The builder's discrete commands (seed act, Series A and the bridge round, and the tuning allowed
 * between console days), and why one is refused.
 */
import type { MemberId, PenId, SiteCell, StationId, TunnelId, ViewingPointId } from './ids.ts'
import type { BuildingKind, FenceTier, SpeciesId } from './park.ts'

/** Something placed that a `remove` can name. */
export type PlacedRef =
  | { readonly kind: 'pen'; readonly id: PenId }
  | { readonly kind: 'viewingPoint'; readonly id: ViewingPointId }
  | { readonly kind: 'station'; readonly id: StationId }
  | { readonly kind: 'tunnel'; readonly id: TunnelId }
  | { readonly kind: 'building'; readonly building: BuildingKind }

export type BuilderCommand =
  | { readonly kind: 'placeBuilding'; readonly building: BuildingKind; readonly corner: SiteCell }
  /** `errand` sends a detail member to escort the delivery instead of paying the escort (a risky act). */
  | { readonly kind: 'placePen'; readonly species: SpeciesId; readonly corner: SiteCell; readonly errand: MemberId | null }
  | { readonly kind: 'setFence'; readonly pen: PenId; readonly tier: FenceTier }
  /** Extend the walk by these cells, in order; each must touch the previous one. Glass cells go through `placeGlass`. */
  | { readonly kind: 'extendWalk'; readonly cells: readonly SiteCell[] }
  /** Take this many cells off the end of the walk. */
  | { readonly kind: 'trimWalk'; readonly count: number }
  | { readonly kind: 'placeViewingPoint'; readonly viewKind: 'platform' | 'deck'; readonly pen: PenId; readonly cell: SiteCell }
  | { readonly kind: 'placeGlass'; readonly pen: PenId; readonly cells: readonly SiteCell[] }
  | { readonly kind: 'placeStation'; readonly cell: SiteCell }
  | { readonly kind: 'placeTunnel'; readonly pen: PenId }
  | { readonly kind: 'remove'; readonly target: PlacedRef }
  /** Fix an inspected pen's defect (free). */
  | { readonly kind: 'fixDefect'; readonly pen: PenId }
  /** Start the first-person walk into a pen: the seed act's demo walk, or an inspection (a risky act). */
  | { readonly kind: 'walkIntoPen'; readonly pen: PenId }
  /** Seed act: show the demo moment to investors. */
  | { readonly kind: 'presentDemo' }
  /** Series A or the bridge round: open to guests. Refused with every reason the park cannot open. */
  | { readonly kind: 'openPark' }

export type BuilderCommandKind = BuilderCommand['kind']

/** Why a command is refused. A screen turns each into a sentence with `describeRefusal`. */
export type Refusal =
  | { readonly code: 'notNow'; readonly command: BuilderCommandKind }
  | { readonly code: 'outsideSite'; readonly cells: readonly SiteCell[] }
  | { readonly code: 'blocked'; readonly cells: readonly SiteCell[]; readonly by: 'water' | 'pen' | 'building' | 'station' | 'path' }
  | { readonly code: 'penTouches'; readonly cells: readonly SiteCell[]; readonly what: 'pen' | 'water' | 'building' }
  | { readonly code: 'cannotAfford'; readonly costM: number; readonly cashM: number }
  | { readonly code: 'notOnWalk'; readonly cell: SiteCell }
  | { readonly code: 'notBesidePen'; readonly cell: SiteCell; readonly pen: PenId }
  | { readonly code: 'deckNotAtFence'; readonly cell: SiteCell }
  | { readonly code: 'glassNotThroughPen'; readonly cells: readonly SiteCell[] }
  | { readonly code: 'tooClose'; readonly what: 'strongpointToBunker'; readonly paperMetres: number; readonly minPaperMetres: number }
  | { readonly code: 'tooFar'; readonly what: 'strongpointToWalk'; readonly paperMetres: number; readonly maxPaperMetres: number }
  | { readonly code: 'unknown'; readonly target: string }
  | { readonly code: 'alreadyPlaced'; readonly building: BuildingKind }
  | { readonly code: 'walkNotJoined'; readonly at: SiteCell }
  | { readonly code: 'walkNotClosed' }
  | { readonly code: 'memberUnavailable'; readonly member: MemberId }
  | { readonly code: 'noDefect'; readonly pen: PenId }
  | { readonly code: 'starterOnly'; readonly species: SpeciesId }
  | { readonly code: 'demoWalkTaken' }
  | { readonly code: 'missing'; readonly what: BuildingKind | 'demoPen' | 'demoMoment' | 'walk' | 'viewingPoint' }
  | { readonly code: 'notOnWalkOrder'; readonly view: ViewingPointId }
  /** The 500 m rule (R10): these walk cells are not covered. */
  | { readonly code: 'regulation'; readonly uncovered: readonly SiteCell[] }

/** The verdict on one command before it is applied. `costM` is what it would charge. */
export type CommandCheck =
  | { readonly ok: true; readonly costM: number }
  | { readonly ok: false; readonly refusals: readonly [Refusal, ...Refusal[]] }

/**
 * The regulation overlay: every public cell (walk, viewing points, visitor center) and how far it
 * is from the nearest station along the walk and service roads, in paper metres. A cell is covered
 * when that distance is at most REGULATION.radiusPaperMetres. `null` distance means no station
 * reaches it at all.
 */
export interface RegulationOverlay {
  readonly cells: readonly { readonly cell: SiteCell; readonly paperMetres: number | null; readonly covered: boolean; readonly station: StationId | null }[]
  readonly uncovered: readonly SiteCell[]
  /** The owner's sentence as the game shows it (R10). */
  readonly sentence: string
}

/** Whether the walk is joined up and closed, and the order in which it reaches each viewing point. */
export type WalkCheck =
  | {
      readonly ok: true
      /** Each viewing point with the index in `walk.cells` where the walk first reaches it, in that order. */
      readonly stops: readonly { readonly view: ViewingPointId; readonly at: number }[]
    }
  | { readonly ok: false; readonly refusals: readonly [Refusal, ...Refusal[]] }

/** Which round a builder command is made in; some commands are allowed only in some rounds. */
export type BuildRound = 'seed' | 'seriesA' | 'bridge' | 'tuning'

/** A pen's facts that follow from where things are (rules: habitat, hungry, vet care, tunnel). */
export interface PenFacts {
  readonly pen: PenId
  readonly cells: readonly SiteCell[]
  readonly fenceCells: number
  readonly habitat: boolean
  readonly hungry: boolean
  readonly vetCare: boolean
  readonly tunnel: boolean
  readonly hasDeck: boolean
}
