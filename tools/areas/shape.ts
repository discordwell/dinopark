/** The shape of the one conversion, as a proposal: types alone, used by nothing. */
import type { Area, Crate, Lookout, Nursery, Range, Resort } from '../../src/core/areas/state.ts'
import type { DayHouse, Growth } from '../../src/contract/park.ts'
import type { PenId, SiteCell } from '../../src/contract/ids.ts'
import type { FbBuilding, FbCoaster, FbLine, FbPark, FbPen, FbPiece } from '../../src/core/frontback/park.ts'
import type { EmptyPen } from '../../src/core/frontback/left.ts'
import type { HeartPiece } from '../../src/core/data/areas.ts'
import type { BuildingKind } from '../../src/core/data/frontBack.ts'
import type { SceneryKind } from '../../src/core/data/scenery.ts'
import type { Collider } from '../../src/core/geom/shapes.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import type { EntityView } from '../../src/contract/view.ts'

// ---- step 1, CONVERT
/** A staff way, by the square: below under a thin slab, or a back area on the level ground. A zone may have both. `grate`: it lets light, sound and a claw through. */
export interface StaffSquare { readonly cell: SiteCell; readonly way: 'tunnel' | 'back'; readonly joins: number; readonly grate?: true }
/** A pen's keepers' door: a place of its own, in the pen or in the ground beside it, and the staff way it opens on. */
export interface KeepersDoor { readonly pen: PenId; readonly at: Vec2; readonly out: Vec2; readonly lies: 'in the pen' | 'beside it'; readonly on: DayId<'staff'> | null }
/** Every kind of the day, each by the builder's own type of it. Buildings and the garden come in by their unions, so a new one of either is a new kind here by itself. */
export type DayKinds =
  & { readonly [K in Exclude<BuildingKind, 'lab'>]: FbBuilding } & { readonly [K in SceneryKind as `garden.${K}`]: FbPiece } & { readonly [K in HeartPiece['what'] as `heart.${K}`]: HeartPiece }
  & { pen: FbPen; emptyPen: EmptyPen; keepersDoor: KeepersDoor; walk: { readonly cell: SiteCell; readonly joins: number }; staff: StaffSquare; trail: readonly Vec2[]; range: Range; line: FbLine; coaster: FbCoaster
    resort: Resort; nursery: Nursery; lookout: Lookout; halt: DayHouse; arch: DayHouse; crate: Crate; lamp: Vec2; beside: EntityView; flowers: Vec2; clump: Growth; tree: Vec2; river: SiteCell; ridge: SiteCell }
export type Kind = keyof DayKinds
export type DayId<K extends Kind = Kind> = `${K}:${string}`
/** One thing of the day. Where it is, how it is turned and how large it is stands here and nowhere else. */
export type DayThing<K extends Kind = Kind> = { readonly [k in K]: { readonly kind: k; readonly id: DayId<k>; readonly at: Vec2; readonly turn: number; readonly size: number; readonly is: DayKinds[k] } }[K]
/** All a kind may say of its night: shape. It has no word for a place, so nothing is moved here by mistake. */
export interface NightForm { readonly draws: EntityView['asset'] | 'the day\'s own'; readonly bodies: (size: number) => readonly Collider[]; readonly ground?: 'level' | 'pit' | 'bed' | 'hill' | 'below' }
/** The one table. A kind without a line does not compile. */
export type Conversion = { readonly [K in Kind]: (thing: DayThing<K>) => NightForm }
/** And every field of what the builder keeps: the things that come of it, or that none does. A field he gets tomorrow does not compile until somebody has said which. */
export type Sources = { readonly [F in keyof Required<FbPark>]: 'no thing' | ((a: Area) => readonly DayThing[]) } & { readonly [F in Exclude<keyof Required<Area>, 'site'> as `area.${F}`]: 'no thing' | ((a: Area) => readonly DayThing[]) }
/** `flat`: it could not be stood, lies as a mark on the ground, and the log has said so. */
export interface NightThing { readonly of: DayId; readonly at: Vec2; readonly turn: number; readonly size: number; readonly form: NightForm; readonly flat?: true }

// ---- step 2, CHANGE
export type Why = 'the escape did it' | 'it lies below ground' | 'the land has it' | 'the story needs it'
/** One entry of the list. `by`: whose animal; `seen`: from where he sees it and strikes it out on his map. */
export type Change = { readonly id: string; readonly why: Why; readonly by?: PenId; readonly seen?: readonly Vec2[] } & (
  | { readonly does: 'breaks' | 'fells' | 'opens' | 'darkens' | 'takes away'; readonly of: DayId; readonly part?: string }
  | { readonly does: 'moves'; readonly of: DayId; readonly at: Vec2; readonly turn: number }
  | { readonly does: 'adds'; readonly thing: Omit<NightThing, 'of'>; readonly near: DayId | null })
/** The night's ground plan: every id of the day once, and the list. A leg keeps `laidBy`, so one begun before goes on as it was laid. */
export interface NightPark { readonly laidBy: number; readonly things: ReadonlyMap<DayId, NightThing>; readonly changes: readonly Change[] }
