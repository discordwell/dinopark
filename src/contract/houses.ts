/**
 * The houses (notes/design/round-13/night-rules.md; made as round eleven's built world): an area's ready-built heart (R255),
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
  /** The hearts': a hotel's wall and its papered inside, a barn's boards, a stall's, a lodge's logs, a gun room's stone, a plane's ribs. */
  | 'hotel' | 'papered' | 'barn' | 'stall' | 'log' | 'stone' | 'hull'
/** What a floor or a flat roof is made of. */
export type FloorSkin = 'boards' | 'tiles' | 'concrete' | 'grate' | 'paving' | 'roof' | 'carpet' | 'straw' | 'dirt' | 'tarmac' | 'belt'
/** What a solid block is. */
export type BoxSkin = 'counter' | 'planter' | 'thicket' | 'plinth' | 'crates' | 'steel' | 'tank' | 'shelf' | 'container' | 'skip' | 'rock' | 'drum' | 'panel'
  /** The hearts': bales, a bed, a mattress on its side, cases in a heap, a trough, a cloth that hangs, painted board (a wing, an arch), a chimney, a pool in its rim. */
  | 'hay' | 'bed' | 'mattress' | 'cases' | 'trough' | 'cloth' | 'wing' | 'hearth' | 'pool'
  /** The cliffs': what is left of the net (a sheet lying in folds, or hanging where it is taller than it lies), a shelf of the gorge's own rock. */
  | 'net' | 'ledge'

/** What fills an opening: `glass` is seen through and stops you, `broken` is seen through and its hole passed where it reaches the floor, `shut` a shut door, `mesh` bars, `leaf` a half door drawn as it swings (a stall's). */
export type Fill = 'open' | 'glass' | 'broken' | 'mesh' | 'shut' | 'leaf'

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
  | 'jeep' | 'jeepUp' | 'pump' | 'saddle' | 'saddleBig' | 'sofa' | 'porter' | 'seats' | 'wardrobe' | 'bath' | 'gunRack' | 'carcass' | 'lounger' | 'palm' | 'mounting' | 'wheels' | 'chandelier' | 'grille' | 'stove' | 'antlerTree' | 'longTable'
  | 'nest' | 'nestRock' | 'eggTable' | 'hut' | 'ball' | 'log' | 'bowl' | 'crag' | 'cragMast' | 'hung' | 'spyglass'
  | 'table' | 'tableOver' | 'bench' | 'stall' | 'bin' | 'mount' | 'skeleton' | 'rack' | 'cart' | 'cage' | 'urn' | 'turnstile' | 'lampPost' | 'vending' | 'barrier' | 'ferry'
export type DressName =
  | 'headBig' | 'headSmall' | 'headHorns' | 'horns' | 'bridles' | 'harness' | 'number' | 'smear' | 'claws' | 'rug' | 'hides' | 'hotelSign' | 'gunSign' | 'treat' | 'halfDoor' | 'windsock' | 'planeTail' | 'planeNose' | 'propeller' | 'runwayLight' | 'keys' | 'liftFrame' | /** On a kitchen's hatch: what was to be carried out, and the orders on their rail under its head. */ 'crockery' | 'strawHeap' | 'beam' | 'vane'
  | 'chick' | 'eggSign' | 'eggShells' | 'wingDead' | 'ropes'
  | 'shards' | 'leaves' | 'cables' | 'paper' | 'poster' | 'menu' | 'awning' | 'lampOut' | 'pipes' | 'planks' | 'canopy' | 'drip' | 'streamer' | 'shopSign' | 'reptileSign' | 'foodSign' | 'staffSign' | 'arrowsSign'
  /** The keepers' lit lantern with a hatch's lid on it, by each way in to a hatch that lies inside; `size` 2: on a post of its own. */
  | 'hatchSign'
  /** The same on a wall that has no way in, with an arrow under it toward the nearest that has: to the right as one faces it, `size` 2 to the left. */
  | 'hatchWay'

/** A lamp of a plan: where it hangs, how high, and whether it still burns. A hunter sees you far in its light (HUNTER_SIGHT). */
export interface PlanLamp {
  readonly at: Vec2
  readonly y: number
  /**
   * `glow`: a machine's or a sign's own front, no fitting. `ember`: what is left of a fire. `beam`: a car's lamp, looking the way of `turn`
   * (as an entity faces), and `lit`: the ground it lights farther on; neither hangs from anything. `nail`: a small lantern on a nail by a door,
   * that lights the door and is seen as a point of light from as far as nothing stands before it (590).
   */
  readonly kind: 'tube' | 'bulb' | 'lantern' | 'red' | 'glow' | 'ember' | 'beam' | 'lit' | 'nail'
  readonly turn?: number
  /** Metres round it that count as lit. */
  readonly reach: number
  readonly on: boolean
  /** It comes and goes by the clock: lit for the first `lit` seconds of every `every`, from `at` seconds into the night (a lift's doors opening on their light). */
  readonly beat?: Beat
}

/** A thing that comes round by the clock: the same bits every night. */
export interface Beat {
  readonly every: number
  readonly lit: number
  readonly at?: number
}

/** A thing of a plan that moves by the clock, or by how near you are, and by nothing else: it stops nobody (what stops you under it is a part). */
export interface Mover {
  /**
   * `lift`: a lift's two leaves that shut on a case and part again, by `beat`. `belt`: cases going round on a belt. `swings`: something hung, swinging a
   * little. `flyer`: the head of a pteranodon that hangs asleep, `young`: a hatchling; each turns to look at whoever comes close.
   */
  readonly what: 'lift' | 'belt' | 'swings' | 'flyer' | 'young'
  readonly at: Vec2
  readonly turn: number
  readonly base?: number
  readonly beat?: Beat
  /** Of a belt, the closed line its cases go round by (the plan's own frame), and how many are on it. */
  readonly line?: readonly Vec2[]
  readonly count?: number
}

/** R415: those with a point to them, told once a night (src/core/breach/houseMovers.ts). */
export type Joke = 'lift' | 'belt'

export interface Plan {
  readonly parts: readonly Part[]
  readonly lamps?: readonly PlanLamp[]
  readonly movers?: readonly Mover[]
  /** Where the name the player gave it hangs, by its middle, its face to the front (+z). */
  readonly board?: { readonly at: Vec2; readonly y: number; readonly width: number; readonly height: number }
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
  /** The name on the board over its door (`Plan.board`): what the player called it by day. */
  readonly name?: string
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

/**
 * A place in a heart where an animal is kept and a keeper's hatch stands beside it: a stall, a cold room, a cage. It is one more
 * pen of the heart's zone (the owner: "until you can find a pen that will let you get into the keeper area"), so its gate, its
 * hatch and its sleeper go by the pens' own rules (src/core/breach/zones.ts).
 */
export interface HeartStall {
  readonly key: string
  /** The ground it is kept on, inside its walls. */
  readonly box: Bounds
  /** The part of that it walks round once something has got it up; absent, all of it. */
  readonly walks?: Bounds
  /** Its half door or its cage's gate, and the way out through it, a unit step. */
  readonly gate: Vec2
  readonly out: Vec2
  readonly hatch: Vec2
  /** The way its wheel looks, a unit step along x or z, where its place has no room for it to look at its gate; absent, at its gate. */
  readonly faces?: Vec2
  /** Where what is in it lies or eats. */
  readonly bed: Vec2
  /** `mount`: the nearest of the player's own large animals that carries riders, brought in for the night and asleep; `sleepers`, `eaters`: a pair of the park's hunters that got in. Where the park has none, it stands shut and empty. */
  readonly who: 'mount' | 'sleepers' | 'eaters'
}

/**
 * A hollow of a piece: ground dug down to `y`, walled all round (src/contract/land.ts LandPit), and the earth it is walked into by, each a slope from
 * its `head` on the wall's line to its `foot` inside. One drops in anywhere and comes out by a slope or by a plan's own stair.
 */
export interface HeartPit {
  readonly box: Bounds
  readonly y: number
  readonly round: number
  readonly slopes?: readonly { readonly head: Vec2; readonly foot: Vec2; readonly half: number; readonly fallen?: true }[]
}

/** What one piece of a heart is at night (src/core/data/houses/hearts), in the piece's own frame: metres from the corner of its cells, its front at +z. */
export interface PieceNight {
  readonly houses: readonly House[]
  /** Where a way comes to it from outside, on the edge of its cells. */
  readonly doors: readonly HousesDoor[]
  readonly rounds?: readonly GivenRound[]
  readonly feeds?: readonly Spot[]
  readonly stalls?: readonly HeartStall[]
  /** The foot of the mast over the keepers' room, where this piece has it. */
  readonly mast?: Vec2
  readonly cartridges?: readonly Cartridges[]
  readonly pits?: readonly HeartPit[]
}

/** Rounds left lying on a ground floor of a heart: a reason to go in (the night whose hands take rounds up lays them, `BreachLevel.houses`). */
export interface Cartridges {
  readonly at: Vec2
  readonly rounds: number
}

/** An area's ready-built heart as it is laid. */
export interface Heart {
  /** Where the pens it is laid round stand, by their first cells (a heart written for one park); empty for one known by its pieces. */
  readonly pens: Readonly<Record<number, Vec2>>
  readonly area: readonly Bounds[]
  /** Of a river, the bed a house stands on. */
  readonly dry?: Bounds
  /** The foot of the mast over its keepers' room, and the places in it with a hatch of their own; absent, its zone is laid by rule among its pens. */
  readonly mast?: Vec2
  readonly stalls?: readonly HeartStall[]
  readonly doors: readonly HousesDoor[]
  readonly houses: readonly House[]
  readonly gates: Readonly<Record<number, HeartGate>>
  readonly rounds: readonly GivenRound[]
  readonly feeds: readonly Spot[]
  readonly cartridges?: readonly Cartridges[]
  readonly pits?: readonly HeartPit[]
}

/** An area's ready-built heart (`BreachLevel.houses`): houses laid by hand on ground kept level at 0 but for its own pits. */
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
  readonly mast?: Vec2
  readonly stalls?: readonly HeartStall[]
  readonly cartridges?: readonly Cartridges[]
  readonly pits?: readonly HeartPit[]
}
