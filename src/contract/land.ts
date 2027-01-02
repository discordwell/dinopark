/**
 * The land (notes/design/round-13/land-by-rule.md; 10 section 3; R255, R263): the night's ground with height, laid by rule from
 * what the player placed by day (`landOf`, src/core/land/lay.ts), laid by the one night (`withOneNight`,
 * src/core/breach/oneNight.ts). Absent `BreachLevel.land` every night is as it was.
 *
 * The height is two layers and the places where one passes over the other:
 * - the **top**: guests' ground at 0, and the spoil thrown up between one way and the next (a bank rises with the distance
 *   from the nearest path, pen or clearing), the stream's bed below it;
 * - the **cut**: what a zoo digs, with a wall round it: a sunk pen, the keepers' yard, the keepers' roads, a ramp out;
 * - a **crossing**: a footbridge over a cut or the stream.
 *
 * An edge of the cut stops whoever stands below it, and nobody above it: you can drop into a cut and not climb out of it but
 * by a ramp, steps or a stream's bank. Everything here is data; src/core/land/ground.ts turns it into the grids that the
 * rules and the picture both read.
 */
import type { Kind } from '../core/data/areas.ts'
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import type { PenId, SiteCell } from './ids.ts'
import type { Overhead } from './park.ts'

/** A point of a way: world x and z, and the way's height there. */
export type LandPoint = readonly [x: number, z: number, y: number]

/** What a way is, which decides its ground and its sides. */
export type LandWayKind =
  /** The guests' walk: paved. */
  | 'walk'
  /** A service road at the guests' level: gravel, no walls. */
  | 'drive'
  /** A gardener's trodden track or a gap through a bank: earth. */
  | 'track'
  /** The keepers' road, sunk between walls: gravel. */
  | 'road'
  /** Steps out of a cut, between walls. */
  | 'steps'
  /** The stream in its bed; its banks slope and are walked anywhere. */
  | 'stream'

export interface LandWay {
  readonly id: string
  readonly kind: LandWayKind
  readonly at: readonly LandPoint[]
  /** Half its width, metres. */
  readonly half: number
  /** 493, of water: its bed goes on down inside its edge at the slope of its banks, so many metres more. Absent: it is level, and one wades it. */
  readonly deep?: number
  /** So many metres beside it are as level as it is, as by day beside a walk of his. Absent: the ground rises from its edge. */
  readonly verge?: number
  /** Grass, and no trodden earth: a way through the banks that nobody made. */
  readonly bare?: true
  /** From the middle of a square of his walk to a house's door or a pen's front (land/place/paths.ts `layWalks`): it meets the walk there, and makes no crossroads of it. */
  readonly arm?: true
}

/** A sunk floor with a wall round it: a pen behind its ha-ha, the ground before its keepers' gate (`court:<pen>`). */
export interface LandPit {
  readonly id: string
  readonly box: Bounds
  readonly y: number
  /** How round its corners are, metres. */
  readonly round: number
  /** The pen it is; absent, a court. */
  readonly pen?: PenId
  /** The open ramp down to a yard's arch: a way itself, and none is laid over it. */
  readonly arch?: true
}

/**
 * A straight piece of his keepers' tunnels (land/place/below.ts): a covered cut, its floor from `a` to `b`, `half` to each side, LAND.tunnel.high clear under its ceiling. One goes in it under whatever lies over it, and over it as if it were
 * not there.
 */
export interface LandTunnel { readonly id: string; readonly cell: SiteCell; readonly over: Overhead; readonly half: number; readonly a: LandPoint; readonly b: LandPoint }
/** A side of it: `from` its lowest floor `to` its highest ceiling. */
export interface LandTunnelWall { readonly a: Vec2; readonly b: Vec2; readonly from: number; readonly to: number }
/** Where it comes up in a pen: the middle of the doorway, the unit step out of it into the pen, half its width and its sill. */
export interface LandTunnelDoor { readonly pen: PenId; readonly cell: SiteCell; readonly at: Vec2; readonly out: Vec2; readonly half: number; readonly y: number; /** It stands open: the pen's animal is out. */ readonly open?: true }
/** Where it goes in at a yard, at the foot of an open ramp (a pit of the land's, `mouth:<cell>`): the middle of the arch, the unit step out through it up the ramp, half its width, its sill, and how long the ramp is. */
export interface LandTunnelMouth { readonly cell: SiteCell; readonly at: Vec2; readonly out: Vec2; readonly half: number; readonly y: number; readonly long: number }
/** An iron grate over one, in the ground above: its middle, how high the ground lies there and the floor under it, and whether its longer side goes north and south. */
export interface LandGrate { readonly cell: SiteCell; readonly at: Vec2; readonly northSouth: boolean; readonly top: number; readonly floor: number }
/** The door of a keepers' hall in the wall of one: the middle of the doorway in that wall, the unit step out of it into the tunnel, half the opening in the wall and its sill. */
export interface LandHallDoor { readonly at: Vec2; readonly out: Vec2; readonly half: number; readonly y: number }
export interface LandBelow { readonly tunnels: readonly LandTunnel[]; readonly grates: readonly LandGrate[]; readonly walls: readonly LandTunnelWall[]; readonly doors: readonly LandTunnelDoor[]; readonly mouths: readonly LandTunnelMouth[]; /** Absent: none, or a night from before 2027-01-01, whose walls ran on through them. */ readonly halls?: readonly LandHallDoor[] }

/** Where one layer passes over the other, along the line `a` to `b`, `half` to each side: a footbridge, walked on at `upper` and walked under. */
export interface LandCrossing {
  readonly id: string
  readonly a: Vec2
  readonly b: Vec2
  readonly half: number
  readonly upper: number
  readonly lower: number
}

/** A thing that stands on the land and hides what is behind it up to `top` metres over the ground at its foot. */
export interface LandStand {
  readonly id: string
  /**
   * `rock`: a boulder. `thicket`: planting you can creep into. `reeds`: the same at the water, over your head. `tree`: its trunk.
   * `seat`: a low stone wall the guests sit on. `bed`: a raised flower bed. `log`: a trunk left lying. `stack`: the stores' bales.
   * `skip`: their iron container. `crates`: their boxes, one on another.
   * `slab`: cut stone, stacked. `mark`: the zone's own tall thing (`LandZone.character`). `place`: R386, one of the places of the open land beside a road (`place`).
   */
  readonly kind: 'rock' | 'thicket' | 'reeds' | 'tree' | 'seat' | 'bed' | 'log' | 'stack' | 'skip' | 'crates' | 'slab' | 'mark' | 'place'
  readonly at: Vec2
  readonly radius: number
  /** A long thing: half its length, lying along its own X (`yaw` as three.js turns it). Absent: round. */
  readonly half?: number
  readonly top: number
  /** Its turn and its look. */
  readonly yaw: number
  /** R370: it reaches into a walk: the end along its own X that does is painted, to be seen from a few steps in the dark. */
  readonly end?: 1 | -1
  /** A `mark`: which zone's. */
  readonly of?: LandCharacter
  /** A `place`: which. */
  readonly place?: WildPlace
  /** R370, a `mark` on a road of the journey: somebody left its lamp burning (ROAD_LAMPS), and it is seen from far over the open country. */
  readonly lamp?: true
  /** R370, on a road of the journey: whose land it goes through there, and which of that area's things is drawn in this body in place of its kind's own. */
  readonly look?: RoadsideLook
}

/**
 * R386: what lies out in the open land beside a road of the night, each to be told from every other in the dark (src/core/data/wild.ts has their bodies, src/assets/looks/brochure/wild draws them): the
 * laughing head off a roof, what an animal came in, a lorry on its side, a skeleton, a tent, the rings of a drain, a mast come down, a hollow stump, a house in ruins, a launch far from any water.
 */
export type WildPlace = 'head' | 'crate' | 'truck' | 'bones' | 'camp' | 'rings' | 'mast' | 'hollow' | 'house' | 'boat' | AcrossRoad
/** R437, R445: those that lie across a road of the paper's which nobody goes tonight, and nowhere else: a shuttle on its side with claws gone through its roof, the reserve's wire torn out and dragged over it. */
export type AcrossRoad = 'bus' | 'tangle'

/** `long`, `block`, `round`: something people of that area had out there, as long and low as a log, as a stack of slabs, as a boulder; `wild`: what grows or lies there by itself; `mark`: its one tall thing; `lamp`: what hangs on a lamp's post. */
export interface RoadsideLook { readonly of: Exclude<Kind, 'resort'>; readonly piece: 'long' | 'block' | 'round' | 'wild' | 'mark' | 'lamp' }

/**
 * A length of something that stands along a line, from `a` to `b`: R386, where the land beside a road ends (src/core/journey/landEnds.ts). `crag`: rock over anybody's head. `wire`: the
 * reserve's own wire, seen through. `deep`: from here the water is over his head; nothing is drawn there but the water.
 */
export interface LandRun {
  readonly id: string
  readonly kind: 'crag' | 'wire' | 'deep'
  readonly a: Vec2
  readonly b: Vec2
  /** Half its depth, and how high it stands over the ground at its foot, metres. */
  readonly half: number
  readonly top: number
  /** R437, a `wire`: something went through it here, and what is left of it lies there as a thing of its own (the `tangle` across a road that is shut). */
  readonly torn?: true
  /** 614: rock one comes to from either side; else it has a face to the land and a back that is only an outline against the sky. */
  readonly both?: true
}

/** A way of earth out of a pit, from its `foot` inside to its `head` on the wall's line: behind a pen's big gate, or a stretch of wall that fell (`fallen`). */
export interface LandRamp {
  readonly id: string
  readonly pit: string
  readonly head: LandPoint
  readonly foot: LandPoint
  readonly half: number
  readonly fallen?: true
}

/** What a zone is known by in the dark: what its banks are made of, what stands on them, and its one tall thing. */
export type LandCharacter =
  /** The most guests' places: hedges over your head on low banks, seats and beds; the rib arch. */
  | 'garden'
  /** The most forest: trunks, fallen trees, ferns; a dead tree. */
  | 'wood'
  /** The most dug: banks in steps of cut stone, slabs; a pillar left standing. */
  | 'quarry'
  /** The most stations and roads: straight bunds, crates, bales and skips; the feed rail and its hopper. */
  | 'works'
  /** The most water: low banks, reeds over your head, ditches; a pump on a lattice. */
  | 'water'
  /** The most ground left over: round heaps, the highest; a digger's arm. */
  | 'heaps'

/** One zone of the park as the land has it. */
export interface LandZone {
  readonly character: LandCharacter
  /** Round its pens, metres. */
  readonly box: Bounds
  readonly pens: readonly PenId[]
  /** Its mast's foot, or its pens' middle. */
  readonly yard: Vec2
}

/** One of the park's own pieces, as the day places it, put on the land: a kiosk, a bench, a sign, a jeep. */
export interface LandThing {
  readonly id: string
  readonly asset: 'prop.ices' | 'prop.parasol' | 'prop.bench' | 'prop.bin' | 'prop.sign.exhibit' | 'prop.sign.pip' | 'prop.flags' | 'prop.jeep' | 'prop.crate' | 'prop.carcass' | 'prop.balloons' | 'prop.left' | 'prop.escape' | 'prop.dropped' | 'prop.spoor'
  readonly at: Vec2
  /** Its facing, as an entity's (0 leaves its front at +Z). */
  readonly facing: number
  readonly variant?: number
  /** Knocked over: how far it lies to its side, radians, and how far up its foot is then, metres. */
  readonly roll?: number
  readonly up?: number
}

export interface LandLamp {
  readonly at: Vec2
  readonly on: boolean
  /** Its light is a street lantern's, wider than a road's own lamp: one of those before a fence behind which a small animal walks (journey/shutGates.ts gateLamps). */
  readonly wide?: true
  /** R370: what an area hangs on its post, on a road, and the way the road goes there. */
  readonly look?: RoadsideLook
  readonly along?: number
  /** One the player set by day (the id of its piece, `BreachLevel.own`), which stands as he drew it. */
  readonly own?: number
  /** The one the opening's bite is under (breach/biteStage.ts): drawn as that scene has it, before and after (view/opening.ts). */
  readonly bite?: true
}

/** R445: what an animal has done to something the paper prints whole (core/land/place/harm.ts). He strikes it out once he has any of `seen` before his eyes (core/breach/struck.ts): a cross on a path, from `a` to `b` over it; a jagged line along a pen's side, and its animal's name through. */
export interface LandHarm {
  readonly id: string
  readonly what: 'bridge' | 'tree' | 'wire' | 'pen'
  readonly seen: readonly Vec2[]
  readonly a: Vec2
  readonly b: Vec2
  /** A `bridge`: the footbridge that lies in the cut. */
  readonly deck?: LandCrossing
  /** A `tree` or a `wire`: the stand that it is (`LandLevel.stands`). */
  readonly stand?: string
  /** A `pen`: whose side it is. */
  readonly pen?: PenId
}

/** A place on the land worth a pause to whoever walks a round there (src/core/breach/animals/prowlRounds.ts): what it is, and the way one looks from it (as Actor.facing). */
export interface LandStop {
  readonly at: Vec2
  readonly why: 'bridge' | 'ramp' | 'water' | 'yard' | 'look'
  readonly faces?: number
}

export interface LandLevel {
  /** What an animal has done here to what he built. Absent: nothing, as on a road and in a park made by hand. */
  readonly harm?: readonly LandHarm[]
  /** The ground laid: everything outside it is the park as it was, and out of reach. */
  readonly bounds: Bounds
  /** The ground the held map's sheet shows: the zone, not the whole park. */
  readonly sheet: Bounds
  /** The rim you can reach, a closed line of points; past it the ground goes up in rock. */
  readonly rim: readonly Vec2[]
  readonly pits: readonly LandPit[]
  readonly ways: readonly LandWay[]
  readonly crossings: readonly LandCrossing[]
  /** His keepers' tunnels. Absent: none. */
  readonly below?: LandBelow
  /** Where no spoil was thrown: level ground at a place guests stand. */
  readonly clearings: readonly { readonly at: Vec2; readonly radius: number }[]
  /** Level ground under a building, or ground something else lays (`BreachLevel.houses`), at height 0. */
  readonly pads: readonly { readonly box: Bounds; readonly round: number }[]
  /** Places in a pit its floor is kept level: a hatch, a keepers' gate; at height `y` where one is given (the lane's at its gate). */
  readonly level: readonly (Vec2 & { readonly y?: number })[]
  readonly ramps: readonly LandRamp[]
  /** Scenery left out of the night by its key, so that a way lies open (src/core/breach/opened.ts). Absent: none. */
  readonly gone?: readonly string[]
  /** Earth heaped on the ground it lies on (a cut's floor where that is a cut): a mound in a pen, a bank thrown up by hand. */
  readonly mounds: readonly { readonly at: Vec2; readonly radius: number; readonly rise: number }[]
  readonly stands: readonly LandStand[]
  readonly runs: readonly LandRun[]
  readonly things: readonly LandThing[]
  readonly lamps: readonly LandLamp[]
  /** The island road's painted posts, along both its edges: `yaw` the way it goes there. Absent: none. */
  readonly stakes?: readonly { readonly at: Vec2; readonly yaw: number }[]
  readonly zones: readonly LandZone[]
  /** Places a round may stop at. */
  readonly stops: readonly LandStop[]
  /**
   * The sides of a sunk pen with no fence on them tonight: the guests', and every side of one whose fence lies broken. `looks`: the
   * guests' alone, which have the wall and no fence by day too.
   */
  readonly haha: readonly { readonly pen: PenId; readonly sides: readonly LandSide[]; readonly looks: readonly LandSide[] }[]
  /** 631, 643: the green lamp by each way out of a pen (src/core/land/outs.ts), the one that burns at the stairs out of a lane: its post, and its glass on an arm over the way, so high over the post's foot. */
  readonly outs?: readonly { readonly pen: PenId; readonly post: Vec2; readonly glass: Vec2; readonly high: number }[]
}

export type LandSide = 'north' | 'south' | 'west' | 'east'
