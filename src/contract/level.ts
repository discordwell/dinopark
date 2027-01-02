/**
 * BreachLevel: the contract between the two halves (notes/design/01-mechanics.md sections 2.9 to
 * 2.12 and 10). `generateBreachLevel(park, risk, seed)` in src/level builds it from the park and
 * the risk record alone, and resolves every random draw into it: tie rolls, the cull, the strike
 * distances and the member-death rolls. The breach runtime draws nothing.
 *
 * Two layers. The cell layer (`grid`, relays, packs, the tour) is the paper level the rules and the
 * simulation speak about, in site cells. The world layer (`geometry`) is the same level in world
 * metres for walking: colliders and a nav grid spec, built at `cellWorldMetres` per cell.
 */
import type { AreaDay, ParkPaper } from './paper.ts'
import type { Collider } from '../core/geom/shapes.ts'
import type { Genes } from '../core/data/genes.ts'
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import type { MemberId, PackId, PenId, RelayId, RiskActIndex, SiteCell, ViewId } from './ids.ts'
import type { HutTurn, PackSpecies, SpeciesId } from './park.ts'
import type { WayLevel } from './way.ts'
import type { OpeningOut } from './openingNight.ts'
import type { ZoneRoom } from './room.ts'
import type { ProwlLevel } from './prowl.ts'
import type { LandLevel } from './land.ts'
import type { HousesLevel } from './houses.ts'
import type { Stile } from '../core/breach/stiles.ts'
import type { OwnFloor, OwnLevel } from './ownPark.ts'
import type { LooseRounds } from './ownHands.ts'
import type { Find, HunterIs, LovedPen, Unasked, PassingLevel, TideLevel, RoadLevel, Skyline, YardYoung } from './journey.ts'

/**
 * The builder choice that put a threat where it is (r87, R14). Every lethal hit carries one.
 */
export type Cause =
  | { readonly kind: 'headline' }
  /** R334: the raptor that dropped into the command center. */
  | { readonly kind: 'opening' }
  /** Loose by fence tier or on a tie (r68). */
  | { readonly kind: 'fence'; readonly pen: PenId }
  /** Loose because it was stunned in operations (r72). */
  | { readonly kind: 'stun'; readonly pen: PenId; readonly day: number }
  /** A fodder pack from the lab hatchery, the IPO crowd or an operations incident (r78, r79). A loose exhibit's own packs carry its fence or stun cause. */
  | { readonly kind: 'feeding'; readonly site: 'lab' | 'crowd' | 'incident'; readonly view: ViewId | null }
  /** A hunting pack drawn by risk (r78). */
  | { readonly kind: 'scatter' }
  /** 06 rule 2 (core round nine): a pack of the park's own that lives on an open ground (`ParkState.grounds`), out at night. */
  | { readonly kind: 'ground'; readonly ground: number }

export type CellKind =
  | 'blocked' | 'path' | 'open' | 'forest'
  | 'emptyPen' | 'heldPen' | 'gate' | 'glass'
  | 'station' | 'strongpoint' | 'bunker'

/** The level in world metres. Plain data; `levelColliders` and `levelNav` in src/level build the indexes. */
export interface LevelGeometry {
  readonly bounds: Bounds
  /** Held pens' fences, buildings, water edges, tree trunks, glass tunnel walls. */
  readonly colliders: readonly Collider[]
  readonly navCellSize: number
  readonly agentRadius: number
  /** Where nothing attacks (r73, r91): keeper tunnels, station and strongpoint interiors. */
  readonly safeZones: readonly { readonly kind: 'underground' | 'station' | 'strongpoint' | 'center'; readonly cell: SiteCell; readonly bounds: Bounds }[]
  /**
   * r74, R21: the share of walking speed on each site cell at night, by cell index: 1 on firm ground
   * (the walk, service roads, glass, gates, buildings, viewing points, beside a station), 0.7 on
   * meadow and pen ground, 0.5 in forest (src/core/data/breach.ts GROUND).
   */
  readonly groundSpeed: readonly number[]
}

export interface LevelAnimal {
  readonly pen: PenId
  readonly species: SpeciesId
  readonly state: 'headline' | 'loose' | 'held'
  /**
   * Why a hit by it happened (r87). A held animal's is its fence: the fence held it and you walked
   * into its pen (r70).
   */
  readonly cause: Cause
  /** The pen's site cells, so the runtime never has to find a pen from the grid (two pens may touch). */
  readonly cells: readonly SiteCell[]
  /** R150: the coat its pen's animal was painted by day (PenState.coat); absent: as it came. */
  readonly coat?: string
  /** What its pen's animal was born with (PenState.genes); absent: a plain one. */
  readonly genes?: Genes
  /**
   * Round twenty (07 rule 17, build step 4): on an island's night, the pen's state as its rules read it
   * (ParkState.penNights): `held` (state 'held'), `out` (state 'loose': its animal ranges), `den` (state 'loose': its
   * animal lies dead in it, and a pair of the nearest pack feeds over it, busy and passable). Absent: the zoo's night.
   */
  readonly night?: 'held' | 'den' | 'out'
  /**
   * Round twenty (07 section 12: "the other two patrol between their pens and the jobs"): a leader's beat, its pen's
   * middle then the jobs nearest it, walked in turn (LEADER_PATROL). Absent: it wanders its ground.
   */
  readonly patrol?: readonly Vec2[]
  /** R343: it got away by day and is out on one of the journey's roads tonight: its pen stands here, and nobody walks this ground for it. Absent: not. */
  readonly away?: true
  /** R425: it ran loose on a range by day. `cells` is the piece of it where it is found, nobody stands there, and it comes to whoever waits by it (breach/roamers.ts). Absent: it has a pen. */
  readonly roams?: true
}

/** Some of what grazes on a range of his (breach/animals/herd.ts): where each stands as the night begins, and the range's squares, which they do not leave. */
export interface LevelHerd {
  readonly ground: number
  readonly species: SpeciesId
  readonly at: readonly Vec2[]
  readonly cells: readonly SiteCell[]
}

export interface LevelPack {
  readonly id: PackId
  readonly cell: SiteCell
  readonly species: PackSpecies
  readonly behaviour: 'feeding' | 'hunting'
  readonly strength: 1 | 2 | 3
  /** Three animals a pack (r81). */
  readonly count: number
  readonly cause: Cause
  /**
   * R89 (2026-12-17): "passes one feeding animal near enough to see whole, in the light of something,
   * that does the same: looks, and lets you pass." By sight it only looks: it lifts its head once as it
   * notices you (event `animalLooks`) and goes back to eating; it never turns on you for being seen.
   * What it hears and the companion's break move it as any pack. Absent: an ordinary pack.
   */
  readonly truce?: true
  /** 05 rule 1 (the door's pair): where in its cell the pack feeds, when not at the cell's centre. Absent: the centre. */
  readonly at?: Vec2
  /**
   * Round twenty (07 rule 17's den): the pen it feeds in, over that pen's dead animal, busy (`truce`) and passable. Absent:
   * it feeds where the band put it.
   */
  readonly den?: PenId
  /** R427: who each of them is by day, as many as `count`; null: nobody he knows. Absent: a night whose hunters are not told apart (breach/animals/alongside.ts `pensOfPacks` has whose they are). */
  readonly who?: readonly (HunterIs | null)[]
  /** R418: it is one alone, and was before he came (animals/lonely.ts). Absent: they are two, or three. */
  readonly lone?: true
}

export interface LevelRelay {
  readonly id: RelayId
  readonly cell: SiteCell
  /** The moment's viewing point and pen; null for the `lead` relay, which stands at no moment. */
  readonly view: ViewId | null
  readonly pen: PenId | null
  /**
   * `exhibit`: an exhibit's best moment; `moment`: any other moment on the walk (R20). R95(a) `lead`:
   * the route's first relay, seen from where the map is picked up: 05 rule 1's first job, which calls nothing.
   */
  readonly kind: 'lead' | 'exhibit' | 'moment'
  /**
   * home/rooms (R234): this job is the sensor of the zone of this place in `BreachLevel.rooms`, worked by hand in its
   * keeper room (src/core/breach/rooms.ts). Nothing of it stands above the ground: `box` is the foot of the room's mast.
   * Absent: a box with a lever, as ever.
   */
  readonly zone?: number
  /**
   * R95(a) (look's asks of 2026-12-17 18:20Z and 22:04Z): where the box and its mast stand, world metres:
   * on a pad of open ground in a free corner of the relay's cell, beside the walk's paving, clear of any
   * platform, building or fence. Reach, the horn and the search are measured to it.
   */
  readonly box: Vec2
  /**
   * Look's ask of 2026-12-18 14:27Z: the yaw of the box's front, radians, as three.js turns local +Z
   * toward +X (local (x, z) is world (x cos f + z sin f, -x sin f + z cos f) about `box`): toward the
   * middle of the first lamp's cell it powers, else its own cell's middle. The case collides as drawn in
   * that frame (LEVEL_WORLD.relayCase) and reach is from the drawn box's faces. Absent: 0.
   */
  readonly facing?: number
  /**
   * R57: the walk and service road cells whose lamps this relay powers, each cell under one relay. R95(c):
   * in the order they light: first the walk from the relay to the station it powers (a station's
   * `poweredBy`), relay end first, then the rest, nearest the relay first. 05 step 5 (a job lights nothing,
   * section 5's lit way): every one of them is lit all night, from the start.
   */
  readonly lamps: readonly SiteCell[]
}

export type TourWaypoint = { readonly relay: RelayId } | { readonly station: SiteCell }

/**
 * Every random draw the generator makes, as data. `generateBreachLevel` draws them from its seed
 * (`drawLevel` in src/level/generate.ts); a test passes some of them in instead, as section 9's
 * paper playtest does ("the cull takes Marsh, Abara, Lindqvist").
 */
export interface LevelDraws {
  /** r68: one roll in [0, 1) per pen whose strength ties its fence tier, in pen order; below 0.5 is loose. */
  readonly ties: readonly number[]
  /** r63: who the cull takes, in this order of preference; the cull takes the first it may (never the companion). */
  readonly cull: readonly MemberId[]
  readonly memberRolls: readonly number[]
}

/**
 * 05's decisions still held for the owner (Addendum 12, 2026-12-18): each true plays 05's rule, false the
 * published night's (73f2ef5e). `src/core/data/held.ts` holds the values the game plays.
 */
export interface Held05 {
  /** 05 decision 9: no flares. R153 (2026-12-19) took the flares out of the game, so this switch changes nothing either way. */
  readonly noFlares: boolean
}

export interface BreachLevel {
  readonly version: 1
  /** The held decisions this level was made with; absent (a hand-made level): HELD_05. */
  readonly held05?: Held05
  readonly rulesVersion: string
  readonly seed: number
  readonly cellWorldMetres: number

  // ---- the cell layer
  readonly grid: readonly CellKind[]
  /** Outside the bunker: the restart point before any station (r86). */
  readonly door: SiteCell
  readonly bunker: SiteCell
  readonly strongpoint: SiteCell
  /**
   * R95(e): the cell outside the strongpoint's door, the one side its walls leave open: the walk the
   * route arrives by (the tour's last cell before `strongpoint`), and R90's step.
   */
  readonly strongpointStep: SiteCell
  /**
   * 05 rule 7: the M jobs on the board (the band's, 5 to 7: BAND_05.jobs), in the tour's order; the shelter's door
   * opens at K of them, K = M - JOB.leftOver. Absent (a level from before R90): every relay.
   */
  readonly doorRelays?: readonly RelayId[]
  readonly lab: SiteCell
  /** r61: for a dilophosaurus or velociraptor headline, its pack's alpha breaks in. */
  readonly headline: { readonly pen: PenId; readonly species: SpeciesId; readonly alpha: boolean; readonly strength: 1 | 2 | 3 }
  /**
   * 05 rule 8: the big one, the band's (`Band.bigOne`): the headline if it is a large animal and no moat holds it,
   * otherwise the strongest large animal out; it has no actor of its own (`BreachState.headline` is it). Absent:
   * the night has none.
   */
  readonly bigOne?: { readonly pen: PenId; readonly species: SpeciesId }
  /**
   * Round twenty (07 section 11, build step 4): on an island's night the way out is the plane at the airstrip's far end,
   * the shelter (`strongpoint`) its door: `sockets` its missing parts (K, the jobs the door opens at, 05's sockets),
   * `at` where it stands, and `overrun` the first zone's pairs that wait round it, the night's last fights. Absent: the
   * zoo's night (the helicopter's pad).
   */
  readonly plane?: { readonly at: Vec2; readonly sockets: number; readonly overrun: readonly PackId[] }
  readonly animals: readonly LevelAnimal[]
  /** r70: every walkable cell within 5 cells of a loose large animal's pen. */
  readonly territories: readonly { readonly pen: PenId; readonly cells: readonly SiteCell[] }[]
  readonly tunnels: readonly { readonly pen: PenId; readonly labDoor: SiteCell; readonly hatch: SiteCell; readonly lengthCells: number; readonly open: boolean }[]
  readonly relays: readonly LevelRelay[]
  /** The order the generator expects, and every cell it walks. */
  readonly tour: { readonly waypoints: readonly TourWaypoint[]; readonly cells: readonly SiteCell[] }
  readonly packs: readonly LevelPack[]
  /** His herds on this ground. Absent: he has none here, or it is a night from before 2026-12-28. */
  readonly herds?: readonly LevelHerd[]
  /**
   * r84: the member-death rolls in [0, 1), in the order members take hits; the n-th member hit of
   * the breach uses entry n (cycling). Section 10 keeps a stream in the snapshot instead; drawing
   * them here keeps the runtime free of random state and lets a test inject them (section 9).
   */
  readonly memberRolls: readonly number[]
  /**
   * The park's stations and who waits at each. R60: a `dark` station is a refuge that saves, with no
   * one in it, nothing in its locker and no lamp lit; the rest are staffed, lit, and give the rifle,
   * rounds.
   */
  readonly stations: readonly {
    readonly cell: SiteCell
    readonly waiting: readonly MemberId[]
    readonly dark: boolean
    /** R74: a staffed station with no power until this relay is on: till then dark, as a dark station is. Absent: powered from the start. */
    readonly poweredBy?: RelayId
    /**
     * R121 (2026-12-18): the rounds its rack holds, given once and then empty for the night: at the first
     * rifle's station the rifle's first load, at each later one a rack's worth (the band's count); none
     * in a dark station.
     */
    readonly rounds: number
    /**
     * R164 (lane/pack, 2026-12-19): the rack under the second fight (`BAND_05.woundRoundsPerFight`); `withFight(act,
     * 'wound')` lays it in `rounds`' place. Absent (a level made before R164): the same as `rounds`.
     */
    readonly woundRounds?: number
    /** R333: whether a dressing hangs in its box, for one mending (src/core/breach/aid.ts). Absent (a night before the one night): it mends whoever comes in, as often as he comes. */
    readonly aid?: boolean
    /** Which way its open side looks (src/level/hutTurn.ts). Absent: south. */
    readonly turn?: HutTurn
  }[]
  /**
   * Round nine (04 section 7): what the night supplied that the player did not build, for the map's blue
   * ink: a dark refuge (a station with an empty rack, listed in `stations`) where the park's own left a
   * stretch of the walk more than about 90 s from one. Absent when nothing was supplied.
   */
  readonly supplied?: readonly { readonly kind: 'refuge'; readonly cell: SiteCell }[]
  /**
   * R39 (the builder lane's ask of 2026-12-17 10:22Z): the command centers the player built and did
   * not sit in, closed: each `corner` the building's as the park has it, `door` the cell inside its
   * door, a dark refuge as a dark station is (it saves; nobody in it, nothing in its locker). Absent
   * in levels made before.
   */
  readonly closedCenters?: readonly {
    readonly corner: SiteCell
    readonly door: SiteCell
    /** The cell outside its doorway, the side its dome's wall is open toward. */
    readonly step: SiteCell
  }[]
  readonly detail: {
    readonly injured: readonly MemberId[]
    /** The cull (r63 as amended by R52): the member in the room, whom the claw takes, first. */
    readonly culled: readonly MemberId[]
    /** R52: the member in the room with you at the cut, whom the claw takes; null if the whole detail is injured. */
    readonly inRoom: MemberId | null
    readonly scattered: readonly { readonly member: MemberId; readonly station: SiteCell; readonly act: RiskActIndex }[]
    /** Who lives and no station of his holds: they come out of the command center with him (breach/party.ts). On a landing where he built none, all of them. Absent: nobody. */
    readonly center?: readonly MemberId[]
    /**
     * R129 (6) (2026-12-18), "the row of faces starts whole": when the opening takes each culled member,
     * for the view to cross him out then and not before. The member in the room at the grab (`grab`,
     * `seconds` 0); each other one during the `outside` beat, `seconds` into it, one at a time. Every one
     * of them is gone once the map is taken. Absent on a level from before round eleven.
     */
    readonly cuts?: readonly { readonly member: MemberId; readonly beat: 'grab' | 'outside'; readonly seconds: number }[]
  }
  /** r66: the radio's lines at the bunker door, in order. */
  readonly rollCall: readonly string[]
  readonly start: { readonly rounds: number }
  readonly estimate: { readonly minutes: number; readonly tourCells: number; readonly packs: number; readonly relays: number }
  /** R11, R20: distinct public cells, and those on the tour's cells or beside one (edge-adjacent). Target share 0.7 or more. */
  readonly coverage: { readonly publicCells: number; readonly touredPublicCells: number; readonly share: number }
  readonly ending: { readonly containOffered: boolean; readonly headlineGate: SiteCell }

  // ---- the world layer
  readonly geometry: LevelGeometry
  /** In the bunker (the command center's cell), facing the door. The opening starts inside its own plan (R51). */
  readonly spawn: { readonly at: Vec2; readonly yaw: number }
  /**
   * R51: where the opening's fixed plan (src/core/data/opening.ts) stands. Its door is the middle of
   * the edge between the command center's cell (`bunker`'s door cell) and `door`, and `outward` is the
   * yaw looking out through it. The pair's bite lands at `OPENING_PLAN.bite` (`openingPoint` turns it
   * into world metres), 15 m out in `pairCell`, the cell outside the door. Draw the pair from
   * `OpeningState.pair`, not from `pairCell`'s centre.
   */
  readonly opening: {
    readonly door: Vec2
    readonly outward: number
    readonly pairCell: SiteCell
    /** R41 beat 5: the large animal (the park's tyrannosaurus if it has one, else the headline's species) and the small one (a gallimimus: a compy was a speck at any distance the fog allows). */
    readonly pair: { readonly large: SpeciesId; readonly small: SpeciesId | PackSpecies }
    /** R446, the one night: where the man is eaten before the door, and by whom; the one at the shutters is `pair.large`. */
    readonly out?: OpeningOut
  }
  /** home/paper-map, 2026-12-22 (src/contract/paper.ts): the printed map in the hands, laid by `withPaper` only (`&night=one`). Absent: today's map. No rule reads it. */
  readonly paper?: ParkPaper
  /** R445: every area of his as he left it, for the island on the back of the paper: on each leg of the journey (journey/legs.ts). No rule reads it. */
  readonly isleAsLeft?: readonly AreaDay[]
  /** lane/way, 2026-12-19 (src/contract/way.ts): the map's night's things, laid by `withWay` only. Absent: today's night. */
  readonly way?: WayLevel
  /** R287 (src/contract/ownPark.ts): what the player built for pleasure, laid by the one night only. Absent: he built none. */
  readonly own?: OwnLevel
  /** R231 (src/contract/prowl.ts): the pairs' rounds, laid by the one night only. Absent: no pair prowls. */
  readonly prowl?: ProwlLevel
  /** home/rooms, 2026-12-22 (src/contract/room.ts, R234 to R236): every zone of the park with its keeper room, laid by the one night only. Absent: the night has none. */
  readonly rooms?: readonly ZoneRoom[]
  /** The one night (`&night=one`, src/core/breach/oneNight.ts): what stands on it says its heights (Collider.band), and sight, light, shots and walks go by them (src/core/ground). Absent: all is asked on the ground plan. */
  readonly heights?: true
  /** The land (src/contract/land.ts): the ground with height, laid by the one night only (`&night=one`). Absent: the ground is flat. */
  readonly land?: LandLevel
  /** The houses (src/contract/houses.ts): an area's ready-built heart, laid by hand on compact by the one night only. Absent: none. */
  readonly houses?: HousesLevel
  /** lane/no-screen, 2026-12-22 (R238): the revolver's rounds lying in the night, laid by `withNoScreen` only. Absent: none. */
  readonly loose?: readonly LooseRounds[]
  /** R340 (src/contract/journey.ts): this level is a road between two of the night's areas, with no pen, hall or job on it. Absent: an area, or any park. */
  readonly road?: RoadLevel
  /** R381: what he built, as it is seen against the sky from this road (core/journey/skyline.ts). Absent: a night from before, and no road. */
  readonly skyline?: Skyline
  /** R339 (src/core/journey/byRoad.ts): an area he comes to by road: no control room, guard post or airfield is on it. Absent: they are. */
  readonly byRoad?: true
  /** He built no staff shelter: at the airfield no house stands (breach/oneNight.ts). */
  readonly noShelter?: true
  /** R371 (src/core/journey/goesBy.ts): in this area its largest animal goes by before him, to be seen. Absent: not here. */
  readonly goesBy?: true
  /** R339: its gate leads to a road and not to the town, so what R335 says of the last walk does not happen here. */
  readonly onward?: true
  /** What he calls the zone this is, for the back of its gate. Absent: a road, or a night of one park. */
  readonly called?: string
  /** R341 (src/core/journey/worse.ts): those who did not get away, where they lie. Absent: none is shown. */
  readonly lie?: readonly LyingDead[]
  /** R343 (src/core/journey/finds.ts): what is set where its ways are emptiest. Absent: nothing. */
  readonly finds?: readonly Find[]
  /** R377 (src/core/journey/passing.ts): the small things of its emptiest places. Absent: none. */
  readonly passing?: PassingLevel
  /** R377 (src/core/journey/tide.ts): what those that went to the town after the last sensor leave behind. Absent: neither the night's last area nor the road to the town. */
  readonly tide?: TideLevel
  /** 354: the keepers' stiles over its pens' fences (breach/stiles.ts), whose steps are among `decks`. Absent: none. */
  readonly stiles?: readonly Stile[]
  /** 348: the planks and stairs of its feeding decks, as floors one stands on (breach/decks.ts). Absent: a road, or no such night. */
  readonly decks?: readonly OwnFloor[]
  /** R389, 357: where the pipe stands on the wall of a later area's hall that somebody knocks on (breach/knocker.ts). Absent: none. */
  readonly hallPipe?: { readonly at: Vec2; readonly front: Vec2; readonly zone: number }
  /** R402: the keepers' boards that show the area's own way down, from its gate to its house (journey/waySigns.ts): each its middle, and the way its face looks (as an entity's facing). Absent: it has no way of its own. */
  readonly waySigns?: readonly { readonly at: Vec2; readonly facing: number; /** It stands at the way itself. */ readonly here?: true }[]
  /** R389: the one thing here he can do for an animal and nobody asks of him (breach/unasked.ts). Absent: none. */
  readonly unasked?: Unasked
  /** R389: the animals of this area he has done something for by day, by their pens (core/journey/loved.ts). Absent: a road, or no island's night. */
  readonly loved?: readonly LovedPen[]
  /** R413: every animal of this area one of his men looks after by day, each with its `carer` (core/journey/kept.ts). Absent: a road, or no island's night. */
  readonly kept?: readonly LovedPen[]
  /** R433: the hatchery's: whose young one of the player's own yard cries in its hall (core/journey/yard.ts). Absent: another area, a night of one park, or he has none there that is not grown. */
  readonly yard?: YardYoung
}

/** Somebody who did not get away. */
export interface LyingDead {
  readonly at: Vec2
  readonly facing: number
  readonly who: 'keeper' | 'guest'
  /** The pack on a keeper's back has the white cross on it, and a dressing in it, to be had once as a hut's is (breach/aid.ts). Absent: no cross. */
  readonly aid?: true
}
