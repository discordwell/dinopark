/**
 * BreachLevel: the contract between the two halves. `generateBreachLevel(park, risk, seed)` in
 * src/level builds it from the park alone; the breach simulation reads only this and the park.
 *
 * Coordinates are world metres on the ground plane (Vec2, x east and z south). Site cell (x, y)
 * spans [x, x + 1) * cellWorldMetres by [y, y + 1) * cellWorldMetres. Distances in rules stay in
 * paper metres; a field that holds one says so in its name.
 */
import type { Collider } from '../core/geom/shapes.ts'
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import type { AnimalId, IncidentId, MemberId, PackSiteId, PenId, RelayId, RiskActId, SiteCell, StationId, TunnelId, ViewingPointId } from './ids.ts'
import type { FenceTier, PackSpecies, SpeciesId } from './park.ts'

/**
 * The builder choice that put a threat where it is (R14). Every death in the breach carries one;
 * the target is that over 80% of deaths carry a cause other than `none`.
 */
export type BuilderCause =
  | { readonly kind: 'headline'; readonly pen: PenId }
  | { readonly kind: 'fenceTier'; readonly pen: PenId; readonly tier: FenceTier }
  | { readonly kind: 'stun'; readonly pen: PenId; readonly incident: IncidentId }
  | { readonly kind: 'feedingSite'; readonly view: ViewingPointId; readonly incident: IncidentId | null }
  | { readonly kind: 'valuation' }
  | { readonly kind: 'lab' }
  | { readonly kind: 'scatter'; readonly act: RiskActId }
  | { readonly kind: 'none' }

/** What a site cell is in the walked world, for drawing the ground and for the tour count. */
export type GroundKind =
  | 'open' | 'forest' | 'ridge' | 'water'
  | 'path' | 'glass' | 'road'
  | 'penEmpty' | 'penHeld'
  | 'building'

export interface LevelGeometry {
  readonly bounds: Bounds
  /** Fences, walls, buildings, water edges, tree trunks. Plain data; build a ColliderSet from them. */
  readonly colliders: readonly Collider[]
  /** Nav grid cell size and agent radius, in world metres. Build with `levelNav(level)`. */
  readonly navCellSize: number
  readonly agentRadius: number
  /** One per site cell, index as SiteCell. */
  readonly ground: readonly GroundKind[]
  /** Areas where nothing attacks (R7, R13): keeper tunnels underground, station interiors. */
  readonly safeZones: readonly { readonly kind: 'underground' | 'station' | 'strongpoint'; readonly bounds: Bounds }[]
}

/** Why an animal is loose or held (rule: who is loose), for the roll call screen and the tests. */
export type LooseReason =
  | { readonly loose: true; readonly why: 'strength'; readonly strength: number; readonly tier: FenceTier }
  | { readonly loose: true; readonly why: 'tieOnSeed' }
  | { readonly loose: true; readonly why: 'clever' }
  | { readonly loose: true; readonly why: 'stunned'; readonly incident: IncidentId }
  | { readonly loose: true; readonly why: 'headline' }
  | { readonly loose: false; readonly why: 'held' | 'tieOnSeed' }

/** An exhibited animal and where it stands when the breach starts. */
export interface LevelAnimal {
  readonly id: AnimalId
  readonly species: SpeciesId
  readonly pen: PenId
  readonly loose: LooseReason
  readonly hungry: boolean
  /** Effective strength in the breach (species strength, plus one if hungry). */
  readonly strength: number
  readonly spawn: Vec2
  /** For a loose large animal: the walkable site cells it holds. Empty for held animals and packs. */
  readonly territory: readonly SiteCell[]
  readonly cause: BuilderCause
}

export interface PackSpawn {
  readonly species: PackSpecies
  readonly strength: number
  /** Animals in the pack. */
  readonly count: number
  readonly cause: BuilderCause
}

/** A place where packs feed or wait: a relay, or a viewing point where guests were hurt (R13). */
export interface PackSite {
  readonly id: PackSiteId
  readonly at: Vec2
  readonly cell: SiteCell
  readonly relay: RelayId | null
  readonly view: ViewingPointId | null
  readonly packs: readonly PackSpawn[]
}

export interface LevelRelay {
  readonly id: RelayId
  readonly at: Vec2
  readonly cell: SiteCell
  readonly view: ViewingPointId
  /** `bestMoment` is an exhibit's best moment; `padding` was added or kept to fit the minutes band. */
  readonly why: 'bestMoment' | 'padding'
}

export interface LevelStation {
  readonly id: StationId
  readonly at: Vec2
  readonly cell: SiteCell
  /** The members waiting here when the breach starts (R5), farthest stations first. */
  readonly waiting: readonly MemberId[]
}

/** A keeper tunnel (R7): from the lab to the pen's hatch. Opens only when that pen's animal is loose. */
export interface LevelTunnel {
  readonly id: TunnelId
  readonly pen: PenId
  readonly hatch: Vec2
  readonly labEnd: Vec2
  readonly open: boolean
  /** The underground walk, as waypoints from hatch to lab end. */
  readonly path: readonly Vec2[]
}

/**
 * The headline's strikes (R13). It hunts in strikes; the walking distance between strikes is
 * drawn from the seed when the level is generated. Its call is heard `callPaperMetres` before a
 * strike. It cannot be killed, its hit is always lethal, and it never strikes underground or in a
 * station.
 */
export interface StrikeSchedule {
  readonly animal: AnimalId
  readonly species: SpeciesId
  readonly pen: PenId
  /** Paper metres of walking before each strike, in order. The last repeats if the run goes on. */
  readonly walkPaperMetres: readonly [number, ...number[]]
  readonly callPaperMetres: number
  /** Seconds out of sight that end a strike. */
  readonly loseSightSeconds: number
}

/** What the radio says at the bunker door (R5): every survivor, where each waits, and why. */
export interface RollCallEntry {
  readonly member: MemberId
  readonly name: string
  readonly status:
    | { readonly kind: 'withYou' }
    | { readonly kind: 'waiting'; readonly station: StationId; readonly because: RiskActId }
    | { readonly kind: 'culled' }
    | { readonly kind: 'injured'; readonly incident: IncidentId }
  /** The sentence the radio speaks. */
  readonly line: string
}

/** One stop on the tour the generator plans: the order a scripted player and the estimate use. */
export type TourStop =
  | { readonly kind: 'relay'; readonly relay: RelayId }
  | { readonly kind: 'station'; readonly station: StationId }
  | { readonly kind: 'strongpoint' }

export interface BreachLevel {
  readonly version: 1
  readonly seed: number
  readonly cellWorldMetres: number
  readonly geometry: LevelGeometry
  /** In the bunker, facing the door. */
  readonly start: { readonly at: Vec2; readonly yaw: number }
  /** Outside the bunker door: where a death before the first station restarts you (R12). */
  readonly bunkerDoor: Vec2
  readonly animals: readonly LevelAnimal[]
  readonly packSites: readonly PackSite[]
  readonly relays: readonly LevelRelay[]
  readonly stations: readonly LevelStation[]
  readonly tunnels: readonly LevelTunnel[]
  readonly headline: StrikeSchedule
  /** How many members the cull kills in the bunker (R4); one always leaves with you. */
  readonly culled: readonly MemberId[]
  readonly withYou: readonly MemberId[]
  readonly rollCall: readonly RollCallEntry[]
  readonly strongpoint: { readonly at: Vec2; readonly door: Vec2; readonly headlinePen: PenId; readonly headlineGate: Vec2 }
  /** Earned at the IPO (R6); deaths in the breach do not remove it. */
  readonly containEarned: boolean
  readonly tour: readonly TourStop[]
  readonly estimate: { readonly minutes: number; readonly tourCells: number; readonly fights: number }
  /** R11: the share of distinct public cells the tour walks. Target 0.7 or more. */
  readonly coverage: { readonly publicCells: number; readonly touredCells: number; readonly share: number }
  readonly startRounds: number
  readonly startFlares: number
}
