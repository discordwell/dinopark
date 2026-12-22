/**
 * Round eleven, the built world (docs/design/round-11/world-levels.md): houses with rooms inside them, floors above floors,
 * stairs, decks and the space beneath them, laid on one zone of the map's night behind `BreachLevel.levels`, which the test
 * door's `&world=levels` lays (with `&way=map&room=1`) and nothing else (`withLevels`, src/core/breach/levels.ts). Absent,
 * every night is as it was.
 *
 * The smallest form of height that gives the feeling: everything built is a solid with an underside and a top, and what one
 * can stand on is a list of surfaces, each a flat rectangle at a height or a stair between two. A body has its feet at a
 * height (`PlayerState.feet`, `Actor.feet`) and stands on the highest surface under it no more than a step up. A sight is a
 * straight line from eye to eye that a solid breaks where the line passes between its underside and its top.
 *
 * A house is a plan (src/core/data/levels): one table of parts that the rules make solids and surfaces of and the look
 * draws, so what is seen is what stops you. A plan is drawn in its own frame and placed by `at` and quarter turns.
 */
import type { Vec2, Bounds } from '../core/geom/vec2.ts'
import type { PackId } from './ids.ts'

// ---------------------------------------------------------------- a plan's parts (its own frame: x east, z south, metres)

/** What a wall is faced with; how each is drawn is the look's (src/assets/looks/brochure/assets/built.house.ts). */
export type WallSkin = 'panel' | 'tile' | 'brick' | 'glasshouse' | 'steel' | 'timber' | 'zone' | 'skirt'
/** What a floor or a flat roof is made of. */
export type FloorSkin = 'boards' | 'tiles' | 'concrete' | 'grate' | 'paving' | 'roof'
/** What a solid block is. */
export type BoxSkin = 'counter' | 'planter' | 'thicket' | 'plinth' | 'crates' | 'steel' | 'tank' | 'shelf' | 'container' | 'skip' | 'rock' | 'drum' | 'panel'

/** What fills an opening: `glass` is seen through and stops you, `broken` is seen through and its hole passed where it reaches the floor, `shut` a shut door, `mesh` bars. */
export type Fill = 'open' | 'glass' | 'broken' | 'mesh' | 'shut'

/** A hole in a wall: its middle `at` metres from the wall's start, its width, and its sill and head above the wall's foot. */
export interface Opening {
  readonly at: number
  readonly width: number
  readonly from: number
  readonly to: number
  readonly fill: Fill
}

export type Part =
  | { readonly k: 'wall'; readonly a: Vec2; readonly b: Vec2; readonly from: number; readonly to: number; readonly thick: number; readonly skin: WallSkin; readonly open?: readonly Opening[] }
  /** A floor or a flat roof: its top at `top`. `walk` false: nothing stands on it (a roof). */
  | { readonly k: 'slab'; readonly min: Vec2; readonly max: Vec2; readonly top: number; readonly thick: number; readonly skin: FloorSkin; readonly walk: boolean }
  /** A solid block. `sight` false: it stops you and is seen over or through. `move` false: it hides and is walked through (a thicket's edge). */
  | { readonly k: 'box'; readonly min: Vec2; readonly max: Vec2; readonly from: number; readonly to: number; readonly skin: BoxSkin; readonly sight?: false; readonly move?: false }
  | { readonly k: 'post'; readonly at: Vec2; readonly r: number; readonly from: number; readonly to: number }
  /** A flight from `from` at its foot to `to` at its head, rising toward `up`; the foot's side and the head's stand open. */
  | { readonly k: 'stair'; readonly min: Vec2; readonly max: Vec2; readonly up: 'n' | 's' | 'e' | 'w'; readonly from: number; readonly to: number }
  /** A rail: it stops you and is seen through. */
  | { readonly k: 'rail'; readonly a: Vec2; readonly b: Vec2; readonly base: number }
  /** A pitched roof over a rectangle, its ridge along `ridge`; overhead only. */
  | { readonly k: 'gable'; readonly min: Vec2; readonly max: Vec2; readonly eaves: number; readonly top: number; readonly ridge: 'x' | 'z'; readonly skin: 'glasshouse' | 'sheet' }
  /** A thing with a shape of its own (PROPS, src/core/data/levels/props.ts), turned by `turn` radians (as an entity's facing). */
  | { readonly k: 'prop'; readonly what: PropName; readonly at: Vec2; readonly turn: number; readonly base?: number }
  /** Drawn and nothing else. */
  | { readonly k: 'dress'; readonly what: DressName; readonly at: Vec2; readonly turn: number; readonly base?: number; readonly size?: number }

export type PropName =
  | 'table' | 'tableOver' | 'bench' | 'stall' | 'bin' | 'mount' | 'skeleton' | 'rack' | 'cart' | 'cage' | 'urn' | 'turnstile' | 'lampPost' | 'vending' | 'barrier' | 'ferry'
export type DressName =
  | 'shards' | 'leaves' | 'cables' | 'paper' | 'poster' | 'menu' | 'awning' | 'lampOut' | 'pipes' | 'planks' | 'canopy' | 'drip' | 'streamer' | 'shopSign' | 'reptileSign' | 'foodSign' | 'staffSign' | 'arrowsSign'

/** A lamp of a plan: where it hangs, how high, and whether it still burns. A hunter sees you far in its light (HUNTER_SIGHT). */
export interface PlanLamp {
  readonly at: Vec2
  readonly y: number
  /** `glow`: a machine's or a sign's own front, no fitting. */
  readonly kind: 'tube' | 'bulb' | 'lantern' | 'red' | 'glow'
  /** Metres round it that count as lit. */
  readonly reach: number
  readonly on: boolean
}

export interface Plan {
  readonly parts: readonly Part[]
  readonly lamps?: readonly PlanLamp[]
  /** What the player places by day that brings it (the owner: everything that shapes the ground at night was there by day). */
  readonly day: string
}

// ---------------------------------------------------------------- the level (laid by withLevels, never by the generator)

/** A plan stood on the ground: its frame's origin and its quarter turns (clockwise from above). */
export interface House {
  readonly key: string
  readonly plan: string
  readonly at: Vec2
  readonly turn: 0 | 1 | 2 | 3
}

/** A place of a round: where it stands, how high, how long it waits there and which ways it looks while it does (yaws, in turn). */
export interface RoundStop {
  readonly at: Vec2
  readonly feet: number
  readonly wait: number
  readonly look: readonly number[]
  /** It calls as it comes to this stop: heard from afar, its side told. */
  readonly calls?: true
}

/** The round a pair walks: the way it walks as points close enough to go straight between, with its stops, walked again and again. */
export interface Round {
  readonly pack: PackId
  readonly speed: number
  readonly way: readonly { readonly at: Vec2; readonly feet: number; readonly stop?: RoundStop }[]
}

export interface LevelsWorld {
  /** The ground it takes: whatever the night laid here before is gone (the pens and their fences stay). */
  readonly area: readonly Bounds[]
  readonly houses: readonly House[]
  readonly rounds: readonly Round[]
}
