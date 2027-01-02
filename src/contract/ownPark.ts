/**
 * What the player built for pleasure, as the night has it (R287; notes/design/11-something-to-build.md section 6): his scenery
 * (R299) and his gondolas (R288), carried from the builder's park as data (`ParkState.own`, src/core/frontback/ownPark.ts), and
 * laid on the one night (`BreachLevel.own`, src/core/breach/ownScenery.ts). Absent, every night is as it was.
 */
import type { Genes } from '../core/data/genes.ts'
import type { AnswerKind, CoasterLook } from '../core/data/coaster.ts'
import type { GlassKind } from '../core/data/tunnel.ts'
import type { CabinKind, LineInk } from '../core/data/gondola.ts'
import type { SceneryKind } from '../core/data/scenery.ts'
import type { Moment } from '../core/frontback/park.ts'
import type { Bounds, Spot, Vec2 } from '../core/geom/vec2.ts'
import type { ActorId, PenId, SiteCell, Tick } from './ids.ts'
import type { PackSpecies, SpeciesId } from './park.ts'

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
  readonly of?: { readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes?: Genes; /** R349: what of its life it is held in, and the lines under it. */ readonly moment?: Moment }
  /** R390: the names cut in the stone. */
  readonly names?: readonly string[]
  /** The pen it stands in. */
  readonly pen?: PenId
}

/**
 * What holds one of his cables up: a station on its two squares by two, its stairs on the side it faces; a tower, low or high; or a mouth of a glass tunnel (R351), two of them one after the other with the glass between.
 * `shaft` (R402): the last wheel of a line that is the high land's way to its hall, over the shaft that goes down into it; the night's own (breach/liftLine.ts), never the day's. `x`, `z`: the middle of its ground.
 */
export interface OwnPost {
  readonly what: 'station' | 'low' | 'high' | 'shaft'
  readonly x: number
  readonly z: number
  readonly turn?: OwnTurn
  /** Of a line from zone to zone: it stands in another zone, and here only the cable that comes from it. */
  readonly away?: true
}

/** One of his gondolas (src/core/frontback/park.ts FbLine), as it stands when the night comes. */
export interface OwnLine {
  readonly id: number
  readonly name: string
  /** In the order the cable runs; a ring goes on from the last to the first. Its gateways into a pen are none of them (R351): at night the cable goes over the glass. */
  readonly posts: readonly OwnPost[]
  readonly ring: boolean
  readonly cabin: CabinKind
  readonly cabins: number
  readonly ink: { readonly cabins: LineInk; readonly towers: LineInk; readonly lamps: LineInk }
  /** R402: tonight it is the high land's way to its hall. Absent: a gondola as every other. */
  readonly lift?: LiftOf
  /** It goes from zone to zone (core/areas/farLine.ts): the ground of this one, over which its cable hangs. It stands as it stood by day, still: no cabins, no lever, no ladder. */
  readonly within?: readonly Bounds[]
}

/** R402 (src/core/breach/liftLine.ts): the post he gets in at, the post the long span with the dip begins at, the middle of the hall's shaft and the way the hall's terminal looks, and the animal whose head its cabin wears. */
export interface LiftOf {
  readonly from: number
  readonly dips: number
  readonly shaft: Vec2
  readonly facing: number
  readonly head?: { readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes?: Genes }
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
  /** The rails, closed: `y` over the ground; `v` how fast its train goes there by day, metres a second (absent: a park written before 2026-12-23T20). */
  readonly path: readonly { readonly x: number; readonly z: number; readonly y: number; readonly m: number; readonly v?: number }[]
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

/**
 * A glass tunnel of one of his rides (R351; src/core/frontback/tunnel.ts), as it stands when the night comes: the stretch of it inside
 * the fence of a pen, from where it goes in to where it comes out, world metres.
 */
export interface OwnTunnel {
  readonly ride: number
  readonly pen: PenId
  /** What its animal did at the glass by day. */
  readonly does: GlassKind
  readonly path: readonly Vec2[]
  /** The ride's colours, as its ribs and what is picked out on them have them. */
  readonly ink: { readonly frame: LineInk; readonly trim: LineInk }
}

/** R350: the walks that wear their pens' looks, as the day has them (core/frontback/corners.ts), for the night to draw: no rule of the night reads it. Each number is a code of core/data/corners.ts. */
export interface OwnCorners {
  readonly walk: readonly {
    readonly cell: SiteCell
    /** The sides the walk goes on at (north 1, east 2, south 4, west 8). */
    readonly joins: number
    /** Its stones and those it goes over into (pavingCode), and what its lamp, its stands and the plants at its edge wear; 0: as walks come. */
    readonly paving: number
    readonly lamps: number
    readonly stands: number
    readonly edge: number
  }[]
  /** The pens they are before, their ground and planting, and what the platform at the rail wears. */
  readonly pens: readonly { readonly pen: PenId; readonly ground: number; readonly plants: number; readonly roof: number }[]
}

export interface OwnPark {
  readonly pieces: readonly OwnPiece[]
  readonly lines?: readonly OwnLine[]
  /** His gondolas from zone to zone that stand here or pass over (`OwnLine.within`). Absent: none. */
  readonly passing?: readonly OwnLine[]
  /** R351: where his rides go through a pen in glass. Absent: nowhere. */
  readonly tunnels?: readonly OwnTunnel[]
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
  /** Those from zone to zone, with what of them stands here. */
  readonly passing?: readonly Cableway[]
  readonly floors?: readonly OwnFloor[]
  /** His coasters (R326). Absent: he built none. */
  readonly coasters?: readonly CoasterWay[]
  /** His rides' glass (R351). Absent: none goes through a pen. */
  readonly glass?: readonly GlassWay[]
}

/**
 * A glass tunnel at night (R351, src/core/breach/tunnels.ts): half as large as by day, which is a person's size, from one side of a pen's fence to another,
 * open at both ends. Its panes stand between ribs a few metres apart, one on each side from the sill to the crown.
 */
export interface GlassWay {
  readonly of: OwnTunnel
  /** Its ribs: the middle of the floor there and how high the ground lies under it, the way on and to the right of it (unit steps), and the metres along. */
  readonly ribs: readonly { readonly at: Vec2; readonly y: number; /** How much higher its vault is here, for rails that come in over the way. */ readonly rise: number; readonly ahead: Vec2; readonly right: Vec2; readonly m: number }[]
  readonly long: number
}
/** One of them as it is tonight, by its place in `OwnLevel.glass`. */
export interface GlassNight {
  /** What each pane has taken (GLASS_NIGHT.holds, and it is gone): pane `2 i` is right of the way between ribs `i` and `i + 1`, `2 i + 1` left of it. */
  readonly hurt: readonly number[]
  /** He has been in it, and whoever lives there knows. */
  readonly entered?: true
}
/** A blow of an animal's on a pane in a tick (animals/atPanes.ts). */
export interface GlassBlow { readonly glass: number; readonly pane: number; readonly hard: number; readonly by: ActorId }
/** A pane in a tick: `struck` (it holds), it is `giving`, it is `gone`. `hurt`: what it has taken by now. */
export interface GlassEvent {
  readonly kind: 'pane'
  readonly glass: number
  readonly pane: number
  readonly at: Spot
  readonly what: 'struck' | 'gives' | 'gone'
  readonly broken: 0 | 1 | 2 | 3
  readonly by: ActorId | 'headline' | 'you' | 'itself'
}

export interface OwnFloor {
  readonly box: Bounds
  readonly axis: 'x' | 'z' | null
  readonly y0: number
  readonly y1: number
  /** Of the box only the strip from `a` to `b`, so wide to each side, from `y0` at `a` to `y1` at `b`: a walk that runs askew. */
  readonly strip?: { readonly a: Vec2; readonly b: Vec2; readonly half: number }
  /** It is the deck of a piece of his garden, by its id (breach/ownFolk.ts). Absent: a station's. */
  readonly piece?: number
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
  /** R402: it is the high land's way to its hall. */
  readonly lift?: CableLift
}

/** R402: a line that is the way to the high land's hall: which of its stations he gets in at; metres along the cable at which its cabin begins, hangs at the bottom of the dip, and comes to rest over the shaft; how fast it goes; and the shaft. */
export interface CableLift {
  readonly station: number
  readonly starts: number
  readonly dips: number
  readonly ends: number
  readonly pace: number
  readonly shaft: { readonly at: Vec2; readonly facing: number; /** The ground round it, a cabin's floor as it comes in over it, and the wheel's own middle. */ readonly y: number; readonly floor: number; readonly wheel: Vec2 }
  readonly head?: NonNullable<LiftOf['head']>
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
  readonly ladder: { readonly foot: Vec2; readonly top: Vec2; /** The chain across its opening in the rail, which nobody walks through: he climbs over it with his hands on the rungs. Absent: no ladder, no opening. */ readonly chain?: { readonly a: Vec2; readonly b: Vec2 } }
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
  /** R402: it is the high land's way to its hall, and its cabin (`cabin`) goes by its own weight and by his hands. All above it then stands still. */
  readonly chair?: ChairNight
}

/** R402 (src/core/breach/chair.ts): the cabin that goes to the high land's hall. */
export interface ChairNight {
  /**
   * `stands`: at its first station, its door open, its brake on. `goes`. `held`: he has it on the brake. `hangs`: at the bottom of the dip, its way lost, till it is wound out of it. `lowers`: down the shaft.
   * `there`: over the basin in the hall, its door open. `rises`: up again, empty. `gone`: under its wheel for the rest of the night.
   */
  readonly does: 'stands' | 'goes' | 'held' | 'hangs' | 'lowers' | 'there' | 'rises' | 'gone'
  readonly since: Tick
  /** Its lamp burns: it is his to put out. */
  readonly lit: boolean
  /** Metres it has been let down under its cable. */
  readonly drop: number
  /** 629: the seconds he has been in it at its first station: it gives under him and swings. Absent: nobody has got in. */
  readonly aboard?: number
  /** Seconds its brake has been pulled at the first station; how far it has been wound out of the dip, 0 to 1 (1: it is past it). */
  readonly pull?: number
  readonly wound?: number
  /** The crank goes round this tick. */
  readonly winds?: true
  /** Who has come under it and looks up. Absent: nobody has. */
  readonly under?: UnderChair
  /** The sky lit up last. */
  readonly sky?: Tick
  /** The gate at the head of the stair to its first station, and since when it stands so (src/core/breach/deckGate.ts). Absent: open, as it was. */
  readonly gate?: { readonly shut: boolean; readonly since: Tick }
}
/** One that has come under the cabin in the dip (src/core/breach/underChair.ts). `looks` up; `warns`; `strikes`: it has drawn back, and is up at it in a moment; `gone`: it has let it be. */
export interface UnderChair {
  readonly actor: ActorId
  readonly kind: SpeciesId | PackSpecies
  /** A large one of a pen, which comes no farther than its fence: whose ground that is. Absent: one of a pair. */
  readonly pen?: PenId
  readonly does: 'comes' | 'looks' | 'warns' | 'strikes' | 'gone'
  readonly since: Tick
  /** When it came to stand under it: a little after that the sky shows it. Absent: it is on its way. */
  readonly came?: Tick
  readonly knows: number
  /** Seconds it has known nothing of him; blows it has struck, and the last. */
  readonly calm: number
  readonly blows: number
  readonly struck?: Tick
  /** Where on the cabin's edge the last one got hold, in the cabin's own frame: on the side he looked to as it drew back. */
  readonly grip?: Vec2
}
/** What of it his hands work: in the cabin, and on the deck the `gate` of the stair. */
export type ChairPart = 'brake' | 'lamp' | 'crank' | 'gate'

/** Where somebody is who is off the ground and on nothing the ground's rules know (`PlayerState.up`). */
export type Aloft =
  /** In a cabin: which, its middle on its floor, and the way it faces. */
  | { readonly on: 'cabin'; readonly line: number; readonly cabin: number; readonly at: Spot; readonly facing: number }
  /** On a tower's board. */
  | { readonly on: 'tower'; readonly line: number; readonly mast: number }
  /** On a ladder, or hand over hand along the cable: from one place to another, and where that leaves him (null: on the ground, or a deck). */
  | { readonly on: 'climb'; readonly how: 'up' | 'down' | 'along'; readonly line: number; readonly from: Spot; readonly to: Spot; readonly since: Tick; readonly ticks: number; readonly mast: number | null }
  | InSeat

/**
 * R438, in the front seat of his own coaster (src/core/breach/seat.ts). `in`: over the low gate and down into it. `barred`: the bar is shut over his knees. `open`: it has let him go, and he may stand up. `out`: over the gate again,
 * onto the platform. `from`: where on the platform he came from, his feet; `facing`: the way the car goes now, which his look is carried round with.
 */
export interface InSeat {
  readonly on: 'seat'
  readonly coaster: number
  readonly does: 'in' | 'barred' | 'open' | 'out'
  readonly since: Tick
  readonly from: Spot
  readonly facing: number
  /** Home again, with somebody looking for him on the platform: how far he has stirred (SEAT_NIGHT.stir). Absent: he sits still. */
  readonly stir?: number
}

/** What a gondola does that is seen and heard. */
export interface CableEvent {
  readonly kind: 'cable'
  readonly line: number
  readonly at: Spot
  /** `horn`; the motor `starts` and `stops`; a cabin `stands` at a deck, and `goes`; it passes a `mast`; it `dies` between them, and `wakes`; hands on a ladder's rungs or the cable (`rung`).
   * R402, the high land's: its brake `lets` go and `bites`; it `hangs` in the dip; a tooth of the crank (`tooth`); its `lamp` out or lit; it is let down the shaft (`lowers`) and `lands` in the hall; what is under it `looks` up, `warns`, draws back (`draws`),
   * has struck it (`knock`) and lets it be (`leaves`); and the `sky` lights up. 629: he steps in and it swings (`aboard`), and the crank's strap comes off (`strap`). */
  readonly what: 'aboard' | 'strap' | 'horn' | 'starts' | 'stops' | 'stands' | 'goes' | 'mast' | 'dies' | 'wakes' | 'rung' | 'lets' | 'bites' | 'hangs' | 'tooth' | 'lamp' | 'lowers' | 'lands' | 'looks' | 'warns' | 'draws' | 'knock' | 'leaves' | 'sky' | /** The gate of its stair, shut or opened. */ 'gate'
  /** Whose doing it is. */
  readonly by?: SpeciesId | PackSpecies
}

/**
 * A coaster at night (R326, src/core/breach/coasters.ts): his track to the metre on the plan, its heights a night's. Everything along it is by metres of the
 * rails from the middle of the station, the way its train goes.
 */
export interface CoasterWay {
  readonly of: OwnCoaster
  /** The rails, closed: the top of them in the world, how far they lean (radians, to the right more than nothing), and how fast a train let go goes there. */
  readonly path: readonly RailPlace[]
  readonly long: number
  readonly station: CoasterStop
  /** The stair beside the first climb, from the platform's end to the first crest: the middle of its treads. `side`: 1 it lies right of the rails, -1 left. */
  readonly walk: { readonly at: readonly Spot[]; readonly half: number; readonly side: 1 | -1 }
  /** The widened place at the head of it, the highest in the park. */
  readonly top: { readonly at: Spot; readonly a: Vec2; readonly b: Vec2; readonly half: number }
  /** Keepers' ladders to the ground: at the end of the platform; and from the walk, as near its head as there is ground to come down on (none, where it is all pens, ways and water). */
  readonly ladders: readonly { readonly foot: Vec2; readonly top: Spot }[]
  /** What holds the rails up: where along them, the ground there, and its feet. */
  readonly bents: readonly Bent[]
  /** 634: where none can stand for a long way (over a walk, a house, a pen) they run on a girder from one to the next: from where to where along them, and how deep it hangs under them at each of its joints, evenly from end to end, metres. */
  readonly girders: readonly { readonly from: number; readonly to: number; readonly deep: readonly number[] }[]
  /** Where the front car of each train stands, the first at the platform; and of the one that is out, the metres it has gone by the seconds since it was let off. */
  readonly stands: readonly number[]
  readonly round: readonly { readonly m: number; readonly t: number }[]
  /** R438: the same with him in it: home to the platform, however many trains there are. */
  readonly ride: readonly { readonly m: number; readonly t: number }[]
  /** R438 (src/core/breach/seatWay.ts): nothing of the night stands in the way of who sits in its front car. Absent: something does, and the seat does not offer itself. */
  readonly free?: true
  /** R438: where its largest fall begins, metres along the rails, and how far down that goes. */
  readonly falls: { readonly m: number; readonly metres: number }
}

export interface RailPlace {
  readonly x: number
  readonly z: number
  readonly y: number
  readonly m: number
  readonly v: number
  readonly lean: number
}

export interface Bent {
  readonly m: number
  readonly ground: number
  readonly feet: readonly Vec2[]
  /** One of those he set himself; the others stand between them wherever the night left room. */
  readonly main?: true
}

/** Its station: a platform on the side people come up at, with a stair, and the rails along its back. */
export interface CoasterStop {
  /** The middle of the rails in it, and the side its stair goes down at. */
  readonly at: Vec2
  readonly turn: OwnTurn
  /** Unit steps: the way its train leaves, and out over the platform toward its stair. */
  readonly out: Vec2
  readonly front: Vec2
  /** The ground it stands on, the top of its rails, and its platform. */
  readonly y: number
  readonly rail: number
  readonly deck: number
  readonly stair: { readonly foot: Vec2; readonly head: Vec2 }
  /** The brake's lever, the way its front faces (as an entity's facing), and the lamp over it. */
  readonly brake: { readonly at: Vec2; readonly facing: number }
  readonly lamp: Spot
  /** Rails at the platform's edge between its openings; those along the track are its gates, shut (`gate`). */
  readonly rails: readonly { readonly a: Vec2; readonly b: Vec2; readonly gate?: true }[]
  readonly legs: readonly Vec2[]
}

/** One of his coasters as it stands or runs tonight (src/core/breach/train.ts), by its place in `OwnLevel.coasters`. */
export interface CoasterNight {
  /**
   * `stands`: the brake holds the train in the station. `rings` (R438): the lever is home, and the bell rings before the brake lets go: time to get in, or not to. `runs`: it is out. `fills`: home again, and the brake has no air yet:
   * the lever comes back up as it fills.
   */
  readonly phase: 'stands' | 'rings' | 'runs' | 'fills'
  readonly since: Tick
  /** Which of its trains stands in the station; the next stands behind it. */
  readonly first: number
  /** The seconds of a pull at the brake. */
  readonly pull?: number
  /** Times it was let off tonight. */
  readonly runs: number
  /** R438: he sits in the one that is out, or came home in it; and how often he has ridden it tonight. */
  readonly his?: true
  readonly rode?: number
  /** R438: the sky lit up, before its largest fall. */
  readonly sky?: Tick
  /** R438: one of a pair that runs beneath has sprung at the car he sits in: who, and when; it falls short. */
  readonly springs?: { readonly actor: ActorId; readonly at: Tick }
  /** R438: the large animal whose pen it goes through in glass has struck at the pane beside him: who (null: the night's big one, come back for it), when, and which pane of which of his tunnels (GlassEvent). */
  readonly bites?: { readonly by: ActorId | null; readonly at: Tick; readonly glass: number; readonly pane: number }
}

/**
 * What a coaster does that is seen and heard: the bell begins (`rings`), the brake lets go (`off`), the train over a crest (`falls`), home (`stands`), and its brake full again (`ready`). R438, with him in it: he sits down (`sits`), the bar
 * comes down over his knees (`bar`) and lets him go again (`opens`), the brakes take hold of it before the platform (`brakes`), the `sky` lights up, something beneath `springs` at it.
 */
export interface CoasterEvent {
  readonly kind: 'coaster'
  readonly coaster: number
  readonly at: Spot
  readonly what: 'rings' | 'off' | 'falls' | 'stands' | 'ready' | 'sits' | 'bar' | 'opens' | 'brakes' | 'sky' | 'springs'
  /** Whose doing it is. */
  readonly by?: PackSpecies
}
