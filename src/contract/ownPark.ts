/**
 * What the player built for pleasure, as the night has it (R287; docs/design/11-something-to-build.md section 6): his scenery
 * (R299) and his gondolas (R288), carried from the builder's park as data (`ParkState.own`, src/core/frontback/ownPark.ts), and
 * laid on the one night (`BreachLevel.own`, src/core/breach/ownScenery.ts). Absent, every night is as it was.
 */
import type { Genes } from '../core/data/genes.ts'
import type { AnswerKind, CoasterLook } from '../core/data/coaster.ts'
import type { CabinKind, LineInk } from '../core/data/gondola.ts'
import type { SceneryKind } from '../core/data/scenery.ts'
import type { Bounds, Spot, Vec2 } from '../core/geom/vec2.ts'
import type { PenId, SiteCell, Tick } from './ids.ts'
import type { SpeciesId } from './park.ts'

/** The side a piece's front faces (src/core/frontback/park.ts Turn). */
export type OwnTurn = 'north' | 'east' | 'south' | 'west'

/** One piece of his scenery, where he set it. */
export interface OwnPiece {
  readonly id: number
  readonly kind: SceneryKind
  /** The middle of its ground, world metres. */
  readonly x: number
  readonly z: number
  readonly turn: OwnTurn
  /** The sides it joins another of its kind at (pieces.ts JOIN), for what runs. */
  readonly joins: number
  readonly look: number
  readonly ink: number
  /** A statue's animal. */
  readonly of?: { readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes?: Genes }
  /** The pen it stands in. */
  readonly pen?: PenId
}

/** What holds one of his cables up: a station on its two squares by two, its stairs on the side it faces; or a tower, low or high. `x`, `z`: the middle of its ground. */
export interface OwnPost {
  readonly what: 'station' | 'low' | 'high'
  readonly x: number
  readonly z: number
  readonly turn?: OwnTurn
}

/** One of his gondolas (src/core/frontback/park.ts FbLine), as it stands when the night comes. */
export interface OwnLine {
  readonly id: number
  readonly name: string
  /** In the order the cable runs; a ring goes on from the last to the first. */
  readonly posts: readonly OwnPost[]
  readonly ring: boolean
  readonly cabin: CabinKind
  readonly cabins: number
  readonly ink: { readonly cabins: LineInk; readonly towers: LineInk; readonly lamps: LineInk }
}

/**
 * One of his coasters (R324; src/core/frontback/park.ts FbCoaster) as it stands when the night comes, for the night's use of it (R326). `m`
 * is metres along the track from the middle of its station, once round to it again.
 */
export interface OwnCoaster {
  readonly id: number
  readonly name: string
  readonly look: CoasterLook
  readonly ink: { readonly train: LineInk; readonly rails: LineInk; readonly posts: LineInk }
  /** The middle of its station, the side people come up at, and the way its train leaves (as an entity's facing). */
  readonly station: { readonly x: number; readonly z: number; readonly turn: OwnTurn; readonly out: number }
  /** The rails, closed: `y` over the ground. */
  readonly path: readonly { readonly x: number; readonly z: number; readonly y: number; readonly m: number }[]
  readonly long: number
  /** Where a chain takes the train up, from and to; the first is the first climb. */
  readonly chains: readonly (readonly [number, number])[]
  /** The middles of the squares its posts stand on. */
  readonly posts: readonly { readonly x: number; readonly z: number }[]
  /** Each train, where its front car stands, and how many cars it has; the first in the station. */
  readonly trains: readonly number[]
  readonly cars: number
  readonly head?: { readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes?: Genes }
  /** Who answered the train by day, what each did, and along which stretch. */
  readonly answers: readonly { readonly pen: PenId; readonly species: SpeciesId | 'pteranodon'; readonly does: AnswerKind; readonly from: number; readonly to: number }[]
}

export interface OwnPark {
  readonly pieces: readonly OwnPiece[]
  readonly lines?: readonly OwnLine[]
  /** The cells they stand on: what the night has to add to a park goes elsewhere. */
  readonly cells: readonly SiteCell[]
}

/** A piece as it stands tonight. */
export interface NightPiece extends OwnPiece {
  /** The height of the ground it stands on. */
  readonly y: number
  /** Torn down where it stood across the only way to somewhere: a gap in a hedge or a wall, a heap of anything else. It is there, and stops nobody. */
  readonly broken?: true
  /** It lay where something dug had to have its way up: the night was dug as if it did not stand. */
  readonly dug?: true
  /** A fountain the water still runs in. */
  readonly runs?: true
}

/** What of his stands on the one night. */
export interface OwnLevel {
  readonly pieces: readonly NightPiece[]
  /** Where water still falls loudly enough to cover a step (FOUNTAIN_COVERS). */
  readonly water: readonly Spot[]
  /** His gondolas, and what of them is stood on over the ground (level at `y0`, or rising along `axis` to `y1`). Absent: he built none. */
  readonly lines?: readonly Cableway[]
  readonly floors?: readonly OwnFloor[]
}

export interface OwnFloor {
  readonly box: Bounds
  readonly axis: 'x' | 'z' | null
  readonly y0: number
  readonly y1: number
}

/**
 * A gondola at night (R294, src/core/breach/cableways.ts): one endless cable, out on one side of its posts and home on the other, round
 * a wheel at each end (a ring: once round). Everything along it is by metres of that cable.
 */
export interface Cableway {
  readonly line: OwnLine
  /** The cable, closed: a point every metre or so, `y` its height, `m` its metres from the first. */
  readonly path: readonly { readonly x: number; readonly z: number; readonly y: number; readonly m: number }[]
  readonly long: number
  readonly stations: readonly CableStation[]
  readonly masts: readonly CableMast[]
}

/** A deck one climbs to, by its stairs or the keepers' ladder at its back, with a lever and a lamp on it. */
export interface CableStation {
  readonly post: number
  readonly at: Vec2
  readonly turn: OwnTurn
  /** The ground it stands on, and its deck. */
  readonly y: number
  readonly deck: number
  /** Where a cabin comes to rest beside it, metres along the cable: one at an end or on a ring, two on the way. */
  readonly stops: readonly number[]
  readonly stair: { readonly foot: Vec2; readonly head: Vec2 }
  readonly ladder: { readonly foot: Vec2; readonly top: Vec2 }
  /** Its lever's box and the way its front faces (as an entity's facing). */
  readonly lever: { readonly at: Vec2; readonly facing: number }
  readonly lamp: Spot
  /** The deck's rails: runs of it at the deck's edge, between its openings. */
  readonly rails: readonly { readonly a: Vec2; readonly b: Vec2 }[]
  /** Its legs, and those of them that go on up through the deck to its roof, clear of the cabins. */
  readonly legs: readonly Vec2[]
  readonly posts: readonly Vec2[]
}

/** A tower: a ladder up it to a railed board under its arms. */
export interface CableMast {
  readonly post: number
  readonly at: Vec2
  readonly high: boolean
  readonly y: number
  /** The cable over it. */
  readonly head: number
  /** The way the cable runs past it (as an entity's facing). */
  readonly way: number
  /** The middle of the board, where one stands, and the ladder's foot under it. */
  readonly board: Spot
  readonly foot: Vec2
  /** Where the cable passes it, metres along: out, and home. */
  readonly ms: readonly number[]
}

/** One of his gondolas as it runs tonight (src/core/breach/ride.ts), by its place in `OwnLevel.lines`. */
export interface CableNight {
  /** Metres the cable has run, and how fast it runs now. Cabin `k` hangs at `run + k * long / cabins`. */
  readonly run: number
  readonly speed: number
  /**
   * `still`: nothing moves. `horn`: the lever is home and the horn sounds. `comes`: the nearest cabin on its way to the station that called
   * it. `waits`: it stands there, its door open. `carries`: on to the next station. `stuck`: dead between towers, dark.
   */
  readonly phase: 'still' | 'horn' | 'comes' | 'waits' | 'carries' | 'stuck'
  readonly since: Tick
  /** The station it was called to, or is on its way to; the cabin in service; and what `run` will be when it is there. */
  readonly station: number
  readonly cabin: number
  readonly to: number
  /** Waiting: the tick he stepped in; and that the cabin carried him here. */
  readonly boarded?: Tick
  readonly came?: true
  /** A lever part way: whose, and the seconds of its pull. */
  readonly pull?: { readonly station: number; readonly seconds: number }
  /** Rides he has taken on it tonight. */
  readonly rides: number
  /** On this ride it dies here (`run`), and until when it hangs; `died`: it has, and does no more tonight. */
  readonly dies?: number
  readonly until?: Tick
  readonly died?: true
}

/** Where somebody is who is off the ground and on nothing the ground's rules know (`PlayerState.up`). */
export type Aloft =
  /** In a cabin: which, its middle on its floor, and the way it faces. */
  | { readonly on: 'cabin'; readonly line: number; readonly cabin: number; readonly at: Spot; readonly facing: number }
  /** On a tower's board. */
  | { readonly on: 'tower'; readonly line: number; readonly mast: number }
  /** On a ladder, or hand over hand along the cable: from one place to another, and where that leaves him (null: on the ground, or a deck). */
  | { readonly on: 'climb'; readonly how: 'up' | 'down' | 'along'; readonly line: number; readonly from: Spot; readonly to: Spot; readonly since: Tick; readonly ticks: number; readonly mast: number | null }

/** What a gondola does that is seen and heard. */
export interface CableEvent {
  readonly kind: 'cable'
  readonly line: number
  readonly at: Spot
  /** `horn`; the motor `starts` and `stops`; a cabin `stands` at a deck, and `goes`; it passes a `mast`; it `dies` between them, and `wakes`; hands on a ladder's rungs or the cable (`rung`). */
  readonly what: 'horn' | 'starts' | 'stops' | 'stands' | 'goes' | 'mast' | 'dies' | 'wakes' | 'rung'
}
