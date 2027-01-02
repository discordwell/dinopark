/**
 * The park (notes/design/01-mechanics.md section 10): what the builder writes, what operations
 * appends, and what the level generator reads. Plain JSON data. It stores decisions, never facts
 * that follow from them: pen cells, gates, habitat, hungry, defects, service roads, the walk's
 * moments, coverage and every rating are computed by pure functions in src/core, named beside
 * each field. The personal risk record is kept beside the park, not in it (`RiskRecord`).
 */
import type { Genes } from '../core/data/genes.ts'
import type { AssetName } from './asset-names.ts'
import type { MemberId, PenId, SiteCell, ViewId } from './ids.ts'
import type { OwnCoaster, OwnCorners, OwnPark } from './ownPark.ts'

// ---------------------------------------------------------------- catalog keys

export type SpeciesId = 'gallimimus' | 'stegosaurus' | 'triceratops' | 'diplodocus' | 'dilophosaurus' | 'velociraptor' | 'tyrannosaurus'
/** What a pack of fodder is made of. The lab's compys are never exhibited. */
export type PackSpecies = 'compy' | 'dilophosaurus' | 'velociraptor'
export type Terrain = 'open' | 'forest' | 'ridge' | 'water'
export type FenceTier = 1 | 2 | 3
export type ViewKind = 'platform' | 'deck' | 'glass'
export type Rounds = 'stun' | 'lethal'

// ---------------------------------------------------------------- what the builder places

export interface PenState {
  readonly id: PenId
  readonly species: SpeciesId
  /** The pen's top-left cell; its side comes from the species (rule 9). */
  readonly corner: SiteCell
  readonly tier: FenceTier
  /** 0 in version 1; a later DVE reuses the shape (O28). */
  readonly dve: number
  /** R150: the coat its animal was painted by day (FbPen.coat), for the night to dress it in; absent: as it came. */
  readonly coat?: string
  /** What its animal was born with (R290, core/data/genes.ts; drawn from `lookOf`); absent: a plain one. */
  readonly genes?: Genes
  /** R331: its animal got away by day and has not come home: the pen stands empty at the cut, and the animal is out, whatever its fence. */
  readonly strayed?: true
  /** R434: somebody rode its animal away by its gate as the night began. */
  readonly ridden?: true
  /** R445: the square before its big gate by day, where its deck stands; it is the same gate by night. Absent: a park of the old builder, whose gate is by its walk (r13). */
  readonly front?: SiteCell
  /** R445: the square of his keepers' lane that comes to it by day, where its keepers' gate stands by night too (breach/zones.ts). Absent: no lane comes to it, and the night chooses. */
  readonly lane?: SiteCell
  // derived (src/core/park/facts.ts): cells, gate (r13), habitat (r14), hungry (r15),
  // defect = defectRoll(mapSeed, id) < 0.35 and not inspected (r17)
}

export interface ViewState {
  readonly id: ViewId
  readonly pen: PenId
  readonly kind: ViewKind
  /** One walk cell for a platform or a deck; every cell of a glass tunnel, in walk order. */
  readonly cells: readonly SiteCell[]
  readonly dve: number
  // derived (src/core/ratings): gap, ridge, walk index, thrill, fear, moment order
}

export interface KeeperTunnel {
  readonly pen: PenId
  /** From the lab's door to the hatch, the pen cell nearest the lab (r16, r73). */
  readonly cells: readonly SiteCell[]
}

/** Later rounds append (O28). */
export interface FundingRound {
  readonly kind: 'seed' | 'seriesA' | 'seriesB' | 'bridge'
  readonly amountM: number
  /** Series A only: the demo moment's thrill that set it. */
  readonly demoThrill: number | null
}

export interface Member {
  readonly id: MemberId
  readonly name: string
}

// ---------------------------------------------------------------- what operations leaves

/** One console breach after it resolved (keeper-caught breaches are not stored, r48). */
export interface OperationsEvent {
  /** 1 to 6, then 7 to 9 in a bridge round. */
  readonly day: number
  readonly pen: PenId
  /** The station whose team the player chose. */
  readonly team: SiteCell
  readonly rounds: Rounds
  /** The team's path length in cells. */
  readonly pathCells: number
  /** The viewing point where guests were hurt (r51), or null. */
  readonly incident: ViewId | null
  /** The member injured stunning a strength-3 animal (r55), or null. */
  readonly injured: MemberId | null
}

export interface OperationsRecord {
  readonly events: readonly OperationsEvent[]
  /** 2 means the park was sold (r59). */
  readonly bridgeRounds: 0 | 1 | 2
  // derived: stunned pens (learned the way out, r54), incident views, injured members
}

/** A snapshot at the bell. */
export interface IpoRecord {
  readonly valuationAfterOperationsM: number
  readonly drillCells: number
  readonly drillLossM: number
  /** The IPO valuation (r58). */
  readonly valuationM: number
  /** False only when the park was sold. */
  readonly reached: boolean
  /** r60: past the contain line. Nothing in the breach takes it away. */
  readonly pastContainLine: boolean
}

// ---------------------------------------------------------------- the park

/**
 * home/areas (R253): a thing made by hand that stands on whole cells of a site: where, which way its front faces, how it
 * stands ('solid': a block; 'rooms': a building with rooms; 'open': a floor; 'rail': a floor with a rail round it), its
 * floors, its height and what is inside. The night as it is reads only where it stands and whether it is walked into.
 */
export interface ParkStand {
  readonly key: string
  readonly what: string
  readonly cells: readonly number[]
  readonly x: number
  readonly y: number
  readonly w: number
  readonly d: number
  readonly turn: 'north' | 'east' | 'south' | 'west'
  readonly walls: 'solid' | 'rooms' | 'open' | 'rail'
  readonly storeys: number
  readonly highM: number
  readonly inside: string
  /** What the player called it (a resort, the hotel); absent where it goes by what it is. */
  readonly name?: string
}

/** One of the island's own out on the island when the night comes, by name and with its record (R331). */
export interface ParkStray {
  /** What the night calls it by, where a pen's number stands for a pen's animal: its own pen where that is on this ground (`PenState.strayed`), else a number no pen has. */
  readonly pen: PenId
  /** Its own pen is on this ground. */
  readonly here: boolean
  readonly name: string
  readonly species: SpeciesId
  readonly coat?: string
  readonly genes?: Genes
  /** Days it has been out, and how often men went for it in vain. */
  readonly days: number
  readonly tries: number
}

/** One of his own that ran loose on a range of this ground by day, by its name (R425). `pen`: its number there, which no pen has; `ground`: the range (`ParkState.grounds`). */
export interface ParkRoamer {
  readonly pen: PenId
  readonly ground: number
  readonly name: string
  readonly species: SpeciesId
  readonly coat?: string
  readonly genes?: Genes
}

/** A hut's front: 0 to the south, 1 to the east, 2 to the north, 3 to the west. */
export type HutTurn = 0 | 1 | 2 | 3

export interface ParkState {
  readonly version: 1
  readonly rulesVersion: string
  readonly mapSeed: number
  /** SITE.width x SITE.height cells, generated from mapSeed and stored so later rules cannot move rivers. */
  readonly terrain: readonly Terrain[]
  readonly rounds: readonly FundingRound[]
  /** Cash is derived: the sum of `rounds` less `spentM` (`cashOf`). */
  readonly spentM: number
  /** Six, in roster order (r3). */
  readonly detail: readonly Member[]
  /** Top-left cell of each 2x2 building. The game places these two before the seed act (R34). */
  readonly visitorCenter: SiteCell
  readonly lab: SiteCell
  /**
   * R39: the command center the player occupies, where the purple glow is, the dome the claw comes
   * through and the door the breach starts from. Required before opening; null until placed.
   */
  readonly bunker: SiteCell | null
  /**
   * The builder lane, 2026-12-20 (the coordinator's 01:54Z, R179, 08 section 3.1): the cell outside the control room's
   * own door, beside `bunker`, set by the front-back conversion (frontback/night.ts parkStateOf). The tunnel comes out
   * on the edge between the two, where the builder stands the guard post by day (frontback/checkpoint.ts); under the
   * map's night the opening door is read from it (lane/way). Absent on parks the old builder made or the cut supplied.
   */
  readonly bunkerDoor?: SiteCell
  /** R39: the other command centers the player has built, any of which they may move into. */
  readonly otherCenters: readonly SiteCell[]
  readonly strongpoint: SiteCell | null
  readonly stations: readonly SiteCell[]
  /** Which way each of `stations` looks, by its cell, in quarter turns (src/level/hutTurn.ts). Absent, and for one not named: south, as every one did. */
  readonly hutTurns?: Readonly<Record<number, HutTurn>>
  readonly pens: readonly PenState[]
  readonly views: readonly ViewState[]
  /** Ordered, visitor center to visitor center; may repeat cells; each distinct cell is paid once (r18). */
  readonly walk: readonly SiteCell[]
  /**
   * r18: the order the player sets for the viewing points. Section 10 leaves it implicit; it is
   * stored because a walk that reuses its path passes a view more than once. A view's moment is the
   * first time the walk reaches it after the previous stop's moment (`walkCheck`).
   */
  readonly stops: readonly ViewId[]
  readonly keeperTunnels: readonly KeeperTunnel[]
  readonly operations: OperationsRecord | null
  readonly ipo: IpoRecord | null
  /** The next PenId and ViewId; ids are never reused. */
  readonly nextId: number
  /**
   * R76: the walk and its stops as they last stood finished, kept while the walk is open or being
   * re-routed so the value on screen holds; absent (or null) while the walk is whole or was never finished.
   */
  readonly finishedWalk?: { readonly walk: readonly SiteCell[]; readonly stops: readonly ViewId[] } | null
  /**
   * 06 rule 2 (core round nine): the park's open grounds as the cut gives them (`groundsAtCut`), for the night to walk and
   * the band to read; absent on a park that has none to give (the old core's parks).
   */
  readonly grounds?: readonly ParkGround[]
  /**
   * home/areas (2026-12-22, R253): what stands on an island area's site at the cut besides its pens and the zoo's own
   * buildings: the pieces of its heart and its resorts (src/core/areas/night.ts). Absent on every other park.
   */
  readonly stands?: readonly ParkStand[]
  /** He built no staff shelter: the airfield is where `strongpoint` says, and no house stands there. */
  readonly noShelter?: true
  /** What he laid on the ground by day and what the day set beside it, for the night's ground to be the same (core/frontback/meadow.ts). Absent: a park made by hand. */
  readonly laid?: LaidByDay
  /** R287: what the player built for pleasure, for the one night to stand where he put it (src/contract/ownPark.ts). Absent: he built none. */
  readonly own?: OwnPark
  /** R350: the walks that wear their pens' looks. Absent: none does. */
  readonly corners?: OwnCorners
  /** R324, R326: his coasters, with who answered them by day, for the one night to stand and run (src/core/breach/coasters.ts). Absent: he built none. */
  readonly coasters?: readonly OwnCoaster[]
  /** home/heart-cliffs (R275): pteranodons are kept somewhere on the island at the cut, whichever area the night is on. Absent on every other park. */
  readonly aviary?: true
  /** R331: every animal of the island's that got away by day and is out still. Absent: nobody is. */
  readonly strays?: readonly ParkStray[]
  /** R425: every animal of the island's that has a name and runs loose on one of this ground's ranges. Absent: none does. */
  readonly roamers?: readonly ParkRoamer[]
  /** His herds on this ground's ranges. Absent: there is none. */
  readonly herds?: readonly ParkHerd[]
  /**
   * R150 (core round eleven): the exhibit animal the player gave most attention by day (named, painted, moved,
   * looked at, a tower built on it; core's `leaderOf`), for the night to make its big one; null when the player did
   * nothing with any, absent on a park that keeps no count (the old core's).
   */
  readonly leader?: PenId | null
  /** The kind that leads a night on ground of his with no pen on it, a range of herds or a resort: what hunts there, out and in no pen. Absent: he has a pen here, and the most dangerous of those leads. */
  readonly led?: SpeciesId
  /**
   * Round twenty, gameplay (07 rule 17, build step 4): an island's pens at night as its rules read them (cut.ts
   * cutReading): `held` (the animal inside), `den` (breached from outside: its animal dead, a pair of the pack near it
   * feeding inside), `out` (breached from inside: its animal loose). The night takes each as given. Absent: the zoo's
   * night, where the fence decides.
   */
  readonly penNights?: readonly { readonly pen: PenId; readonly state: 'held' | 'den' | 'out' }[]
  /** What of his park the conversion could not say (core/convert), and why: the night is laid without it, and the page writes it in its log. Absent: nothing. */
  readonly unsaid?: readonly string[]
  /** R444: a calm night, visited: nobody has got out, and every fence stands. Never kept: a visit is in no save. */
  readonly shut?: true
  /**
   * Round twenty, gameplay (07 rule 17, section 12: "the other two patrol between their pens and the jobs"): an island's
   * leaders after the first whose pens the night placed. Absent: none patrol.
   */
  readonly patrollers?: readonly PenId[]
  /**
   * Round twenty, gameplay (07 section 11: "the plane at the strip's far end, wrecked, with the rest of the first zone's
   * pairs round it: the airstrip overrun"): an island's first-zone pairs that wait round the plane (cut.ts nightPairs'
   * `first.plane`). Absent: no plane (the zoo's night).
   */
  readonly overrunPairs?: number
}

/** A clump of ferns, rocks or a fallen trunk on an open square (core/frontback/growth.ts): `look` is which of CLUMPS (core/data/growth.ts), `yaw` its turn as three.js turns a thing. */
export interface Growth {
  readonly cell: number
  readonly at: { readonly x: number; readonly z: number }
  readonly yaw: number
  readonly look: number
}

/** A house of the day that is no pen, no resort and none of a heart's own pieces (`ParkStand`), as the day draws it: a keepers' yard, the halt an area's road ends at, the arches of the trail and of the jeeps. */
export interface DayHouse {
  readonly key: string
  readonly what: 'yard' | 'halt' | 'rideGate' | 'jeepGate'
  readonly at: { readonly x: number; readonly z: number }
  /** The way its front looks, as three.js turns a thing. */
  readonly facing: number
  readonly scale: number
  /** The squares it takes up; none for an arch. */
  readonly cells: readonly SiteCell[]
}

/** The ways he laid, square by square, and what stands beside them and on the ground left over by day. */
/** What lies over a square of his tunnels: of these a walk and a house lie thick on it, all else thin (round 15, the owner: "thinly covered"). `garden`: plain ground with something of his standing on it; `field`: a range or an empty pen. */
export type Overhead = 'sky' | 'garden' | 'staff' | 'field' | 'pen' | 'walk' | 'house'
/** A square of his keepers' tunnels. `joins`: the sides it goes on by, as `LaidByDay.joins`; `mouth`: a yard's arch stands on it. */
export interface TunnelSquare { readonly cell: SiteCell; readonly joins: number; readonly over: Overhead; readonly mouth?: true; /** An iron grate over it, open to rain and sound: its middle, metres, and whether its longer side goes north and south. The day has it at the same place (frontback/staffWay.ts `grates`). */ readonly grate?: { readonly x: number; readonly z: number; readonly northSouth: boolean } }
/** Where a pen's keepers come to it: up out of a tunnel by a door inside its fence, or by a gate in it from a back area. `out`: the unit step one takes who comes through it into the pen; `on`: the square it opens from, null where no way of his comes to it. */
export interface PenDoor { readonly pen: PenId; readonly lies: 'in the pen' | 'beside it'; readonly at: { readonly x: number; readonly z: number }; readonly out: { readonly x: number; readonly z: number }; readonly on: SiteCell | null }

export interface LaidByDay {
  readonly walk: readonly SiteCell[]
  /** Which way the paving of each of `walk` goes on, in their order, as bits (north 1, east 2, south 4, west 8): to the squares beside it, a house's door, a pen's front, the foot of a ride's stairs. */
  readonly joins: readonly number[]
  /** His keepers' lanes, and the squares before the doors they begin at. */
  readonly lane: readonly SiteCell[]
  readonly doors: readonly SiteCell[]
  /** Where his walk goes over his back area on a bridge, and on which of its sides the next square is a bridge as well, as the bits of `joins`. Absent: a park made by hand. */
  readonly bridges?: readonly { readonly cell: SiteCell; readonly on: number }[]
  /** His keepers' tunnels, and the doors of his pens. Absent: a park kept from before 2026-12-30. */
  readonly tunnels?: readonly TunnelSquare[]
  readonly penDoors?: readonly PenDoor[]
  /** The line of the riders' trail, from the stables' out gate to its home gate, metres. */
  readonly ride: readonly { readonly x: number; readonly z: number }[]
  readonly growth: readonly Growth[]
  /** The trees of the woods that still stand. `byWalk`: on a square of his walk, beside its paving (a leg begun before 2026-12-30 has none there). */
  readonly trees: readonly { readonly x: number; readonly z: number; readonly byWalk?: true }[]
  readonly houses: readonly DayHouse[]
  readonly lamps: readonly { readonly cell: number; readonly at: { readonly x: number; readonly z: number }; readonly facing: number }[]
  /** The benches with what was left on them, the beds, stands, sunshades and flags along the walk. */
  readonly beside: readonly { readonly key: string; readonly asset: AssetName; readonly at: { readonly x: number; readonly z: number }; readonly facing: number; readonly variant: number }[]
}

/** An open ground at the cut (core's `CutGround`, what the night reads of it). */
export interface ParkGround {
  readonly id: number
  readonly name: string
  readonly cells: readonly SiteCell[]
  /** Its gate on the path (a job's place), and its keeper gate on the lane (null: none). */
  readonly front: SiteCell
  readonly back: SiteCell | null
  /** How many animals live on it. */
  readonly head: number
  /** Its animals are hunters: the night's raptors. */
  readonly hunter: boolean
  /** Its hunters' kind at night, where it is a pack's (a ground of dilophosaurus is dilophosaurus); absent: velociraptors, or no hunters (core sixteen, gameplay's ask). */
  readonly species?: PackSpecies
  /** Its animals are out at night (an electric fence is open, as a pen's). */
  readonly out: boolean
}

/** What grazes on one of this ground's ranges, those with a name (`ParkRoamer`) not counted. */
export interface ParkHerd {
  readonly ground: number
  readonly species: SpeciesId
  readonly head: number
}

/** A park with every building, as operations, the IPO and the generator need it. */
export type OpenPark = ParkState & {
  readonly bunker: SiteCell
  readonly strongpoint: SiteCell
}

/** A park after the bell: frozen from here on. */
export type PublicPark = OpenPark & {
  readonly operations: OperationsRecord
  readonly ipo: IpoRecord
}

// ---------------------------------------------------------------- personal risk

/** R39: a day in a seat that watches a pen. */
export type RiskActKind = 'seat'

export interface RiskAct {
  readonly kind: RiskActKind
  /** The watched pen nearest the seat. */
  readonly pen: PenId | null
  /** The member on watch with you that day (r44). */
  readonly member: MemberId
  readonly points: number
}

/** Written by operations beside the park, one act for each day begun in a seat that watches a pen. The score is derived. */
export interface RiskRecord {
  /** In the order taken (r45). */
  readonly acts: readonly RiskAct[]
}
