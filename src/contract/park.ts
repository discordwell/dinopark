/**
 * The park: everything the builder writes and the operations act appends to, and everything the
 * level generator reads. Plain JSON data. It stores decisions, never facts that follow from them:
 * whether a pen is hungry or a habitat, the order of cells on the guest walk, station coverage and
 * every rating are computed by pure functions in src/core (see docs/dev/architecture.md).
 */
import type {
  IncidentId,
  MemberId,
  PenId,
  RiskActId,
  Seed,
  SiteCell,
  StationId,
  TunnelId,
  ViewingPointId,
} from './ids.ts'

// ---------------------------------------------------------------- the site

export type Terrain = 'open' | 'forest' | 'ridge' | 'water'

/** The island as the map seed draws it (rule: the site). Never changes after the run starts. */
export interface Site {
  readonly mapSeed: Seed
  /** Cells across (x) and down (y). SITE in src/core/data/site.ts sets both. */
  readonly width: number
  readonly height: number
  /** One entry per cell, index `y * width + x`. */
  readonly terrain: readonly Terrain[]
}

// ---------------------------------------------------------------- the catalog keys

export type SpeciesId = 'gallimimus' | 'stegosaurus' | 'triceratops' | 'dilophosaurus' | 'velociraptor' | 'tyrannosaurus'
/** Small predators that the breach turns into fodder packs. The lab's compys are never exhibited. */
export type PackSpecies = 'compy' | 'dilophosaurus' | 'velociraptor'
export type FenceTier = 1 | 2 | 3
export type ViewingKind = 'platform' | 'deck' | 'glass'
export type BuildingKind = 'visitorCenter' | 'lab' | 'bunker' | 'strongpoint'

// ---------------------------------------------------------------- what the builder places

export interface Pen {
  readonly id: PenId
  readonly species: SpeciesId
  /** The pen's low corner (smallest x and y). Its side comes from the species table. */
  readonly corner: SiteCell
  readonly fence: FenceTier
  /** The pen was walked into in first person (an inspection, or the seed act's demo walk). */
  readonly inspected: boolean
  /**
   * Whether this pen has a hidden defect, rolled from the run seed when the pen is placed.
   * The player sees it only once `inspected`; until then screens show "unknown".
   */
  readonly defect: 'none' | 'present' | 'fixed'
  /** True for the seed act's demo pen. */
  readonly demo: boolean
}

/**
 * A moment on the guest walk. A platform or deck stands on a walk cell outside the pen, facing it;
 * a glass tunnel is a run of walk cells through the pen. Its distance to the fence (the gap) is
 * derived from where it stands, not stored.
 */
export type ViewingPoint =
  | { readonly id: ViewingPointId; readonly kind: 'platform' | 'deck'; readonly pen: PenId; readonly cell: SiteCell }
  | { readonly id: ViewingPointId; readonly kind: 'glass'; readonly pen: PenId; readonly cells: readonly SiteCell[] }

/**
 * The guest walk, as the player draws it: cells in walking order, like a coaster's track. It leaves
 * the visitor center, passes the viewing points in the order it reaches them, and returns; it may
 * reuse its own path, and each distinct cell is paid once. Glass tunnel cells are walk cells inside
 * a pen. `walkCheck(park)` says whether it is joined up and closed.
 */
export interface GuestWalk {
  readonly cells: readonly SiteCell[]
}

export interface Station {
  readonly id: StationId
  readonly cell: SiteCell
}

/** A keeper tunnel joins the lab to one pen; its entrance is inside that pen. */
export interface KeeperTunnel {
  readonly id: TunnelId
  readonly pen: PenId
}

/** A building's footprint corner; its size comes from the parts table. */
export interface Placed {
  readonly corner: SiteCell
}

export interface Buildings {
  readonly visitorCenter: Placed | null
  readonly lab: Placed | null
  readonly bunker: Placed | null
  readonly strongpoint: Placed | null
}

// ---------------------------------------------------------------- money and funding

export type FundingRound = 'seed' | 'seriesA' | 'bridge'

export interface FundingEntry {
  readonly round: FundingRound
  readonly amountM: number
  /** The demo moment's thrill that set Series A; null for the other rounds. */
  readonly demoThrill: number | null
}

/** Money in millions of dollars. Cash is what is left; spending is in the ledger. */
export interface Money {
  readonly cashM: number
  readonly funding: readonly FundingEntry[]
  readonly spentM: number
}

// ---------------------------------------------------------------- the detail and personal risk

/** The five named members of the security detail. They are the console's teams and the breach's lives. */
export interface Member {
  readonly id: MemberId
  readonly name: string
}

export type RiskActKind = 'inspect' | 'errand' | 'testRide'

/** One act the game calls dangerous. Each sends one member away (R5) and adds to the risk score. */
export interface RiskAct {
  readonly id: RiskActId
  readonly kind: RiskActKind
  /** The pen inspected, the pen whose animal the errand escorted, or the deck's pen for a test ride. */
  readonly pen: PenId
  /** The member this act left away from you, who waits at a station in the breach. */
  readonly member: MemberId
  readonly points: number
}

export interface RiskRecord {
  readonly acts: readonly RiskAct[]
  /** The sum of the acts' points. Kept with the acts so the generator reads one number. */
  readonly score: number
}

// ---------------------------------------------------------------- what operations leaves behind

export type Rounds = 'stun' | 'lethal'

/** One small breach after it resolved. The breach reads stuns (R8), hurt guests (R13) and injuries. */
export interface IncidentRecord {
  readonly id: IncidentId
  readonly day: number
  readonly pen: PenId
  readonly rounds: Rounds
  readonly station: StationId
  /** Cells the team travelled along paths and roads. */
  readonly responseCells: number
  readonly guestsHurt: number
  /** The viewing point nearest where guests were hurt, which becomes a feeding site; null if none were hurt. */
  readonly hurtAt: ViewingPointId | null
  readonly killed: boolean
  /** A stunned animal learns the way out and is loose in the breach whatever its fence (R8). */
  readonly stunned: boolean
  /** A member injured on the response misses the breach. */
  readonly injured: MemberId | null
}

/** The underwriters' drill at the IPO (R3): a timed response from the bunker, ignoring posted members. */
export interface DrillRecord {
  readonly responseCells: number
  readonly guestsHurt: number
  readonly valuationCostM: number
}

export interface OperationsHistory {
  readonly daysRun: number
  readonly incidents: readonly IncidentRecord[]
  readonly drill: DrillRecord | null
}

/** The bell's verdict. `sold` is the second miss: you keep no stake but the breach still comes. */
export interface IpoRecord {
  readonly valuationM: number
  readonly gateM: number
  readonly reached: boolean
  /** The valuation reached the contain line above the gate (R6). Deaths later do not remove it. */
  readonly containEarned: boolean
  readonly sold: boolean
}

// ---------------------------------------------------------------- the park

export interface ParkState {
  readonly version: 1
  readonly site: Site
  readonly money: Money
  readonly buildings: Buildings
  readonly pens: readonly Pen[]
  readonly viewingPoints: readonly ViewingPoint[]
  readonly walk: GuestWalk
  readonly stations: readonly Station[]
  readonly tunnels: readonly KeeperTunnel[]
  readonly detail: readonly Member[]
  readonly risk: RiskRecord
  readonly operations: OperationsHistory
  /** Every IPO bell rung, first and (after a bridge round) second. */
  readonly ipo: readonly IpoRecord[]
  /** Counters for the next id of each kind, so ids never repeat after a removal. */
  readonly nextId: number
}

/** A park with every building the regulator asks for, as the operations act and the generator need it. */
export type OpenPark = ParkState & {
  readonly buildings: { readonly [K in BuildingKind]: Placed }
}
