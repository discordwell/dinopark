/**
 * One script from the park he built to the horror level (R459; the owner, 2026-12-29: "why isn't there a single "convert day park to night park" script"; and 2026-12-27: "the map *must* match the park. Where it doesn't,
 * this is because of dinosaur activity"). In two steps, and this file is the shape of both.
 *
 * 1. CONVERT (table.ts): every thing of the day, by its own id, gives its night version. Where it is, how it is turned and what ground it covers is copied from the day by the one function that asks the table (`converted`);
 *    what a kind says of its night has no word for a place, so nothing is moved by mistake.
 * 2. CHANGE (changes.ts): a list and nothing else, of what the night breaks, moves, adds or takes away, each entry with the id of what it touches and its reason.
 *
 * What differs from the day and stands in no entry is a fault, and compare.ts names it. Those there still are stand in the table beside their kind (`owes`), each with the step that mends it.
 */
import type { EmptyPen } from '../areas/empty.ts'
import type { Area, Crate, Range } from '../areas/state.ts'
import type { PieceKind } from '../data/areas.ts'
import type { BuildingKind } from '../data/frontBack.ts'
import type { SceneryKind } from '../data/scenery.ts'
import type { FbBuilding, FbPark, FbPen } from '../frontback/park.ts'
import type { Vec2 } from '../geom/vec2.ts'
import type { OwnCoaster, OwnCorners, OwnLine, OwnPark, OwnPiece, OwnTunnel } from '../../contract/ownPark.ts'
import type { DayHouse, Growth, LaidByDay, ParkStand, PenDoor, TunnelSquare } from '../../contract/park.ts'

// ---------------------------------------------------------------- step 1: what there is by day

/** The day of one zone, as the day reads itself (areas/night.ts `zoneDay`). `park`: its site, with the pens in it whose animal broke out; `crates`: those that wait by its road, each where it stands. */
export interface Day {
  readonly area: Area
  readonly park: FbPark
  readonly crates: readonly { readonly crate: Crate; readonly x: number; readonly z: number }[]
  readonly stands: readonly ParkStand[]
  readonly houses: readonly DayHouse[]
  readonly laid: LaidByDay
  readonly own: OwnPark | undefined
  readonly coasters: readonly OwnCoaster[] | undefined
  readonly corners: OwnCorners | undefined
  /** What of all that could not be read, and why; the rest of it is there. */
  readonly unread: readonly string[]
}

/** A staff way, by the square: below, under a thin slab, or a back area on the level ground. A zone may have both (the owner, 2026-12-29: "you *can* build an ordinary back area but dinosaurs are expensive so it's financial sense"). */
export type StaffSquare = { readonly way: 'tunnel' } & Omit<TunnelSquare, 'cell'> | { readonly way: 'back'; /** A yard's door opens on it. */ readonly door?: true }
/** A pen's keepers' door: a place of its own, in the pen or in the ground beside it. */
export interface KeepersDoor extends Omit<PenDoor, 'at' | 'on'> { /** The staff way it opens on. */ readonly on: DayId<'staff'> | null }
/** Of a square of his walk which way its paving goes on (contract/park.ts `LaidByDay.joins`), and what it wears of the pen beside it (R350). */
export type WalkSquare = { readonly joins: number; readonly wears?: Omit<OwnCorners['walk'][number], 'cell'> }

type Unplaced<T, K extends PropertyKey> = Omit<T, K>
type House = Unplaced<ParkStand, 'cells' | 'x' | 'y' | 'w' | 'd' | 'turn'>
type Arch = Unplaced<DayHouse, 'at' | 'facing' | 'cells'>
type Rails = Pick<OwnCoaster, 'path' | 'long' | 'chains' | 'posts' | 'trains' | 'answers'> & { readonly out: number }

/** Every kind of the day, and what it is besides where. The buildings, the garden and the hearts' houses come in by the builder's own unions: a new one of those is a new kind here by itself. */
export type DayKinds =
  & { readonly [K in Exclude<BuildingKind, 'lab' | 'yard'>]: FbBuilding }
  & { readonly [K in SceneryKind as `garden.${K}`]: Unplaced<OwnPiece, 'x' | 'z' | 'turn'> }
  & { readonly [K in PieceKind as `heart.${K}`]: House }
  & {
    readonly mast: House
    readonly crag: House
    readonly lookout: House
    readonly net: House
    /** `wears`: what goes out from it over its walk (R350). */
    readonly pen: { readonly pen: FbPen; readonly wears?: OwnCorners['pens'][number] }
    readonly emptyPen: EmptyPen
    readonly keepersDoor: KeepersDoor
    readonly walk: WalkSquare
    readonly staff: StaffSquare
    /** His walk over a staff path, on the square that is both. */
    readonly bridge: Unplaced<NonNullable<LaidByDay['bridges']>[number], 'cell'>
    readonly trail: object
    readonly range: Range
    readonly line: Unplaced<OwnLine, 'posts'>
    readonly passing: Unplaced<OwnLine, 'posts'>
    readonly coaster: Unplaced<OwnCoaster, 'station' | keyof Rails>
    readonly glass: Unplaced<OwnTunnel, 'path'>
    readonly yard: Arch
    readonly halt: Arch
    readonly arch: Arch
    readonly resort: House
    readonly nursery: House
    readonly crate: Crate
    readonly lamp: object
    readonly beside: Pick<LaidByDay['beside'][number], 'key' | 'asset' | 'variant'>
    readonly clump: Pick<Growth, 'look'>
    /** `built`: something of his lies on its square too, and the day draws it there all the same: his walk, beside its paving or on it; a staff way; a range or a ride. */
    readonly tree: { readonly built?: 'beside a walk' | 'on a walk' | 'by a staff way' | 'on a range or under a ride' }
    readonly river: object
    readonly ridge: { readonly built?: 'under a ride' }
  }
export type Kind = keyof DayKinds
/** Its kind and its own number there. */
export type DayId<K extends Kind = Kind> = `${K}:${string}`

/** What has more places than one: a cable's posts, a coaster's rails, a line on the ground, squares that are no square. */
interface Courses { readonly line: OwnLine['posts']; readonly passing: OwnLine['posts']; readonly coaster: Rails; readonly glass: readonly Vec2[]; readonly trail: readonly Vec2[]; readonly range: readonly number[]; readonly net: readonly number[] }
export type CourseOf<K extends Kind> = K extends keyof Courses ? Courses[K] : undefined
/** Where a thing is. It is written down here, from the day, and nowhere else. */
export interface Place<K extends Kind = Kind> {
  /** Its middle, metres of the site; which way its front looks, as three.js turns a thing; and the metres of ground it covers, east and south, before it is turned (none: a point). */
  readonly at: Vec2
  readonly facing: number
  readonly covers: readonly [number, number]
  readonly course: CourseOf<K>
}
/** One thing of the day. */
export type DayThing<K extends Kind = Kind> = { readonly [k in K]: Place<k> & { readonly kind: k; readonly id: DayId<k>; readonly is: DayKinds[k] } }[K]

/** Every field of what the builder keeps: the things that come of it, or that none does. A field he gets tomorrow does not compile until somebody has said which. */
export type Sources<T> = { readonly [F in keyof Required<T>]: 'no thing' | ((d: Day) => readonly DayThing[]) }

// ---------------------------------------------------------------- step 1: what the night makes of it

/** The steps of the change-over (round15/one-park-table.md, section 6) that have still to come. */
export type Step = 'the walk' | 'the staff ways' | 'the pens' | 'the houses' | 'what is left out' | 'the one ground' | 'the flowers'
/** How a thing by night differs from the day: something else stands there, it stands elsewhere, nothing does. (What an entry of the list has broken or taken is `changed`.) */
export type Differs = 'anew' | 'moved' | 'missing' | 'changed'
/**
 * A way in which a kind still comes into the night otherwise than by this table: what of it (absent: the thing itself), how, and the step that ends it. `most`: no more of them in a zone, and where they are more than a few no
 * larger a share, than the worst of those counted had (absent: it may be all of them). More than that is a fault nobody has written down: a whole wood gone is no tree that gave way to a stair. Debts only ever grow smaller: the step
 * that ends one takes its line out, and the numbers go down to what is measured after each (debts.test.ts).
 */
export interface Owes { readonly part?: string; readonly how: Exclude<Differs, 'changed'>; readonly step: Step; readonly why: string; readonly most?: readonly [many: number, share: number] }
/**
 * What a kind says of its night. `stands`: as by day; with rooms made by hand (data/houses/hearts); as a body nobody goes into, though one could by day; or laid yet by the old way, which reads the park and not this table.
 */
export interface NightForm { readonly stands: 'as by day' | 'with an inside' | 'as a block' | 'the old way'; readonly owes: readonly Owes[] }
/** The one table. A kind without a line in it does not compile. */
export type Conversion = { readonly [K in Kind]: (is: DayKinds[K]) => NightForm }
/** `form` null: the table could not say, so it is not stood, and `ConvertedPark.failed` says why. */
export type NightThing<K extends Kind = Kind> = { readonly [k in K]: DayThing<k> & { readonly form: NightForm | null } }[K]
/** The zone converted: every id of its day once, in the day's own order. */
export interface ConvertedPark { readonly things: ReadonlyMap<DayId, NightThing>; readonly failed: readonly string[] }

// ---------------------------------------------------------------- step 2: what the night changes

export type Why = 'the escape did it' | 'it lies below ground' | 'the land has it' | 'the story needs it'
  /** A tree the day draws in the middle of his paving (the coordinating session, 2026-12-29: "only those on the walks as he laid them may go"). */
  | 'his walk lies over it'
  /** The gates in the arches of the yards (the coordinating session, 2026-12-29: "the alarm lets it down"). */
  | 'the alarm lets it down'
  /** The open ramp down to an arch is the way there: no paving goes on over it. */
  | 'a ramp goes down there'
/** One entry of the list. `part`: of the thing, the part it touches (`fence north`). `seen`: from where he sees it and strikes it out on his map. */
export type Change = { readonly why: Why; readonly seen?: readonly Vec2[] } & (
  | { readonly does: 'breaks' | 'takes away'; readonly of: DayId; readonly part?: string }
  | { readonly does: 'adds'; readonly what: string; readonly at: Vec2 })
