/**
 * The houses (docs/design/round-13/night-rules.md; made as round eleven's built world): an area's ready-built heart (R255),
 * houses with rooms inside them, floors above floors, stairs, decks and the space beneath them, laid by hand on one zone of
 * the compact park's one night (`BreachLevel.houses`, src/core/breach/houses.ts). Absent, there are none.
 *
 * The smallest form of height that gives the feeling: everything built is a solid with an underside and a top, and what one
 * can stand on is a list of surfaces, each a flat rectangle at a height or a stair between two. A body has its feet at a
 * height (`PlayerState.feet`, `Actor.feet`) and stands on the highest surface under it no more than a step up. A sight is a
 * straight line from eye to eye that a solid breaks where the line passes between its underside and its top.
 *
 * A house is a plan (src/core/data/houses): one table of parts that the rules make solids and surfaces of and the look
 * draws, so what is seen is what stops you. A plan is drawn in its own frame and placed by `at` and quarter turns.
 */
import type { Vec2, Bounds, Spot } from '../core/geom/vec2.ts'
import type { GivenRound } from './prowl.ts'
import type { PenHold } from './room.ts'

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
  /** A thing with a shape of its own (PROPS, src/core/data/houses/props.ts), turned by `turn` radians (as an entity's facing). */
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

/** An opening in the wall round the houses: its middle, and the way out through it (a unit step along x or z). */
export interface HousesDoor {
  readonly at: Vec2
  readonly out: Vec2
}

/** A pen's keeper's gate, hatch and night where a heart says them (src/core/breach/zones.ts lays the rest by rule). */
export interface HeartGate {
  readonly gate: Vec2
  /** The way out of the pen through it, a unit step. */
  readonly out: Vec2
  readonly hatch: Vec2
  readonly hold: PenHold
}

/** An area's ready-built heart as it is written down (src/core/data/houses). */
export interface Heart {
  readonly pens: Readonly<Record<number, Vec2>>
  readonly area: readonly Bounds[]
  /** Of a river, the bed a house stands on. */
  readonly dry: Bounds
  readonly doors: readonly HousesDoor[]
  readonly houses: readonly House[]
  readonly gates: Readonly<Record<number, HeartGate>>
  readonly rounds: readonly GivenRound[]
  readonly feeds: readonly Spot[]
}

/** An area's ready-built heart (`BreachLevel.houses`): houses laid by hand on ground kept level at 0. */
export interface HousesLevel {
  /** The ground it takes: whatever the night laid here before is gone (the pens and their fences stay), and the land lays nothing. */
  readonly area: readonly Bounds[]
  /** The ways through its wall, where the walks and tracks round it end. */
  readonly doors: readonly HousesDoor[]
  readonly houses: readonly House[]
  /** The rounds laid through them, walked by the nearest pairs of the park's (src/core/breach/animals/prowlRounds.ts), and where a pair eats in them. */
  readonly rounds: readonly GivenRound[]
  readonly feeds: readonly Spot[]
  /** By pen id, where its keeper's gate and hatch stand among the houses, and its night. */
  readonly gates: Readonly<Record<number, HeartGate>>
}
