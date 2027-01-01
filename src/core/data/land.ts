import type { LandCharacter, LandStand } from '../../contract/land.ts'

/**
 * The land's one table of constants (src/contract/land.ts). Every number a [guess] of the lane's, tried by playing,
 * reversible; read only under `BreachLevel.land`. Metres, metres a second and shares.
 */
export const LAND = {
  /** The grids' step. The rules and the picture read the same grids. */
  step: 1,
  /** A cut's floor: a keeper stands in it and a guest over it; a standing man's eye (1.65) is under its edge. */
  cutMetres: 2.4,
  /**
   * His keepers' tunnels (R465): so high under the ceiling, and so thick over it, `thick` under a walk or a house; half their width; how steep a yard's ramp goes down. `door`: in a pen it stands so far in from the fence, half its width,
   * the way past it and its stair as wide, `wall` between the two; `climb` and `stair`, how steep those go up. `under`: feet so far under its floor are still on it. `grate`: half an iron grate, across the tunnel and along it. `heard`: the share of what he does there that is heard above, and how near a grate all of it is.
   */
  tunnel: { high: 2.2, cover: { thin: 0.3, thick: 0.6 }, half: 1.5, ramp: 0.27, door: { in: 4.6, half: 1, wall: 0.2, climb: 0.25, stair: 0.7 }, /** Half the opening for a hall's door in its wall. */ hall: 1.2, /** How broad the ring of concrete round a pen's door is. */ ring: 0.5, under: 0.6, grate: { across: 1.2, along: 1.7 }, heard: { share: 0.3, grate: 6 } },
  /** Spoil: level ground this far out from a way or a cut, then up as the zone's own banks go (LAND_CHARACTERS); a bank cut in steps has them `step` high; `steepest`: no steeper anywhere than a person walks up (HEIGHTS.step a half metre of the walking net). */
  bank: { shoulder: 0.8, step: 0.95, steepest: 0.8 },
  /** A pen's floor is not a floor but ground: low swells `rise` high every `every` metres, level by its wall, its hatch, its gate and on a round. */
  swell: { rise: 1.9, every: 12, level: 4 },
  /** A keepers' road: half its width, and the longest it is dug (metres of price); where none that wide fits, a passage half as wide and not so long; then a court of the gate's own with steps. */
  lane: { half: 2.5, most: 260, narrow: { half: 1.2, most: 60 } },
  /** The ways up out of a yard: half their width and how long, the first that fits. `along` a keepers' road longer than `from`: steps from `first` metres of its gate, then each `every`, none within `yard` metres of the yard and its own; looked for every `step`. */
  flight: { ramp: { half: 2.6, metres: [12, 9.5, 7.5] }, steps: { half: 1.15, /** A court's own, where no others go. */ narrow: 0.6, metres: [5.4, 4.4, 3.6] }, along: { from: 30, first: 9, every: 24, yard: 15, /** At an end where the lane does not come up, but goes on to a pen's gate or to others, so near to it; and so short a one has them where neither end comes up (2026-12-28: 45 m from a gate to the first of them). */ deep: { from: 20, yard: 6 }, step: 2, /** None within so many metres of a bend, where one came off its side. */ straight: 4 } },
  /**
   * 2026-12-23: how a way up is known from below in the dark: a rail round it on the guests' ground so high, that stands over the wall wherever
   * you are in the cut, and one down it; and a battery lamp on a post at the corner of its mouth, at your right hand as you go up, `off` metres off its side and
   * so high over the ground there, on an arm slantwise to `over` metres before the mouth, over the cut: it lights the wall's break, the first steps and the floor before them, which
   * the wall hid while it stood half way up (playtest new-2: "turned round three times looking for the ramp"). No animal sees you the farther for its light
   * (wayLamps.ts has it not): it is dim, and you are on the steps for two seconds.
   */
  up: { /** So much ground before its lowest step, up into it and to either side of it is kept free of a footbridge's legs. */ mouth: { before: 3, in: 0.9, beside: 3 }, rail: 0.95, /** The rail down each of its sides, at the face of its wall, or its end holds who comes round into it. */ inner: 0.02, lamp: { off: 0.42, over: 0.85, high: 1.9, power: 2 } },
  /**
   * 2026-12-23: how an edge is known before a foot goes over it: the coping's blocks painted by turns, a bollard every `every` metres of a drop of `from` metres
   * or more where no fence stands on it, `high` over the ground; and loose stone underfoot within `loose` metres of it, some of which goes over (sounds.ts).
   */
  brink: { from: 1.3, every: 3, high: 0.62, loose: 1.25, /** 599: how high its kerb stands up from the ground: no more than a foot takes in its stride. */ kerb: 0.17 },
  /** How high a post of the island road's edge stands (LandLevel.stakes; where they stand, data/journey.ts). */
  stake: 0.74,
  /** The earth behind a pen's big gate goes down at `slope`, `half` to each side, the first of them that keeps `clear` metres off its hatch and keepers' gate; where a wall has fallen in, at `fallen`. */
  ramp: { gate: [{ slope: 0.27, half: 2.8 }, { slope: 0.4, half: 2.4 }, { slope: 0.55, half: 2 }], /** Behind its keepers' gate on the ground. */ back: { slope: 0.4, half: 1.6 }, clear: 2.4, fallen: 0.5 },
  /** Half the width of each way, metres; `gap`: a track's way out through a bank. */
  half: { walk: 4, drive: 2.3, track: 1.3, gap: 1.1 },
  /** His walk's paving is eight metres broad by day, and the ground as level for three beside it (view/dayRelief.ts); the riders' trail, from the day's drawing of it (looks/brochure/areas/land.ts bridlePath), its pale posts `off` its middle. */
  verge: { walk: 3, ride: 6.6 },
  /** So far a way's middle keeps off the middle of its square where it bends or goes round a viewing deck. A square of his that every way of its kind keeps farther from has none (land/ground.ts `liesBy`). */
  bends: 12.5,
  /** A footbridge goes straight, no farther than this off the way it carries: half as far as from the middle of a square to its side, and so none leaves the squares of its way. */
  bridgeStrays: 6,
  ride: { half: 5.4, post: 6.1, every: 7.5 },
  /** The river: half its bed, and how deep the bed lies. */
  streamHalf: 2.4,
  streamBed: -2.6,
  /** The zone's own tall thing: its foot's radius, and how high it hides what is behind it (its foot alone). */
  mark: { radius: 1.7, top: 2.2 },
  /** Two things that stop you stand at least so far apart, or against one another: you are 0.7 m wide. */
  passes: 0.85,
  /** The rock, planting and trunks of a sunk pen: one tried every so many metres, and the share of them tried (till 2026-12-27 0.74: a pen by day has a tree or two and a bank of planting, and by night it was a jungle). */
  over: { every: 5.4, pen: 0.3 },
  /** Hills in a pen, one for so many square metres: their radius and rise. */
  hills: { each: 1000, radius: [8, 14], rise: [1.5, 2.7] },
  /** The site's own ridges, a hill a cell of them. */
  ridge: { radius: 17, rise: 2.6 },
  /** Tracks: the share of the ways that would close a ring that are laid, and of the ways out to a walk past the first two. */
  tracks: { rings: 0.3, gaps: 0.42 },
  /** The ground's own roll under the walks and, lower, under the tracks: a rise every `every` metres, `over` metres from what stays level. */
  roll: { walk: 2.4, track: 0.9, every: 38, over: 11 },
  /** What it costs a line to cross what is laid already, times its own metres. */
  price: { road: 5, steps: 25, stream: 3.5, walk: 1.6 },
  /** The bodies of the park's own pieces (LandThing): half its length along its own X, its radius round that, and the height it hides up to; no body: walked through. */
  things: {
    'prop.ices': { half: 1.1, radius: 1.45, top: 4 },
    'prop.parasol': { half: 0, radius: 1.85, top: 0 },
    'prop.bench': { half: 0.75, radius: 0.32, top: 0 },
    'prop.bin': { half: 0.5, radius: 0.7, top: 1.1 },
    'prop.sign.pip': { half: 0.6, radius: 0.2, top: 0 },
    'prop.sign.exhibit': { half: 0.9, radius: 0.3, top: 1.35 },
    'prop.flags': null,
    'prop.jeep': { half: 0, radius: 1.5, top: 1.7 },
    'prop.crate': { half: 0, radius: 0.72, top: 1.15 },
    'prop.carcass': null,
    'prop.balloons': null,
    'prop.left': null,
    'prop.escape': { half: 0.9, radius: 0.95, top: 1.4 },
    'prop.dropped': null,
    'prop.spoor': null,
  },
  /** How thick a lamp's post is. */
  post: 0.28,
  /** A station is a refuge this far from its middle: its hut and its porch. */
  stationMetres: 5.5,
  /** The stream's banks: up from its bed at this slope. */
  streamSlope: 0.62,
  /** Water stands this deep over a stream's bed. */
  waterMetres: 0.32,
  /**
   * 493 (playtest far-10, 2026-12-27, "shoulder against a wall and nothing there", its nearest to putting it down since the first crossroads): the water the open land ends at goes down under him. From `knees` deep on he goes slower the
   * way it deepens, and not at all at `holds`; he does not duck in it; and from `lifts` on it bears him back the way he came, metres a second.
   */
  wade: { knees: 0.5, holds: 1.05, lifts: 0.8, back: 0.4 },
  /** An edge higher over your feet than this is not stepped up; lower, it is ground. */
  stepUp: 0.45,
  /** Climbing at a grade of 1 would leave this share of your pace; a stair or a bank between. */
  climb: { share: 0.45, least: 0.55 },
  /** The share of the pace each ground leaves (`LandSurface`). */
  pace: { paving: 1, gravel: 1, earth: 0.92, grass: 0.78, mud: 0.78, water: 0.6, thicket: 0.6, planks: 1 },
  /** In a thicket you are hidden from anything farther than this. */
  thicketMetres: 3.5,
  /** A lamp's pool: how far from its foot you stand lit, with nothing between you and its head. */
  lamp: { metres: 8.5, head: 4.6 },
  /** A footbridge's rail over its planks: seen through, not climbed. */
  railHigh: 1.1,
  /** A footbridge longer than `from` metres is boarded up to its rail for `long` metres of every `every`, on one hand and then the other; its rails begin `open` metres in from each end. */
  boards: { from: 9, long: 3.4, every: 7, open: 0.8 },
  /** How thick a footbridge's planks and beams are, over the head of whoever goes under it. */
  deckThick: 0.25,
} as const

/** What the escape has left on the ground of an area (land/place/escape.ts, R452): how many of each, how far apart, and how what is knocked over lies. Few and large. */
export const ESCAPE = {
  carts: 2, stores: 2, dropped: 3, apart: 50,
  /** Nothing so near the gate he leaves by: the jeep lay four metres before one, and he got out by its side alone (island 11 on squares, 2026-12-28). */
  offGate: 14,
  /** On its side, its foot so far over the ground. */
  jeep: { roll: 1.5, up: 1.2 },
  /** Of his stands, within so many metres of a pen that broke, so many at most. */
  /** `falls`: the ground about it is nowhere so much lower, metres, as far as it reaches. */
  knocked: { metres: 90, most: 2, roll: 1.42, up: 1.2, falls: 1.2 },
} as const

/** What an animal has done to his ways (land/place/harm.ts, R445): with the pens that lie broken `all` of them, between `least` and `most` on the ways; so far apart, and so far from the gate he leaves by; `dice`: what a throw weighs against metres from a broken pen. */
export const HARM = {
  all: 5, ways: { least: 1, most: 3 }, apart: 45, offGate: 40, dice: 60,
  /** The torn ground's middle, so far before it; and the place by which he sees the thing. */
  marks: 2.6, before: 1.8,
  /** No longer than this, and over a lane only where a stair goes up within so many metres on either side. */
  bridge: { long: 16, stair: 45 },
  /** One that stood so far from the middle of a walk, torn out and lying across it. */
  tree: { off: [4.7, 24], long: 10.8, radius: 0.62, top: 1.3 },
  /** So far from the pen it was dragged from; half as long as it lies (data/wild.ts `tangle`). */
  wire: { off: [2, 24], half: 4.9, body: { radius: 5.4, top: 1.9 } },
} as const

/** What a signpost's boards name (src/core/view/signposts.ts, 2026-12-23): the two ways out, and this many of the pens nearest it by their own names; nothing you stand within `hereMetres` of already. */
export const SIGNPOST = { pens: 2, hereMetres: 14 } as const

/**
 * The boards with a pen's name along its fence (src/core/view/penSigns.ts, 2026-12-23): one about every so many metres of a side, none within `gate` of a gate, which has
 * its own; the ground looked at from `look[0]` to `look[1]` metres out, where a body `clear` wide and `tall` must have room. `fence`: how far a fence's own thickness goes out.
 */
export const PEN_SIGN = { every: 24, gate: 6, look: [0.7, 2], clear: 0.5, tall: 2.6, fence: { wire: 0.15, electric: 0.44, moat: 0.9 } } as const

/** How the night's print takes the land (src/game/scene/night.ts): what is not the flat night's. [guess], judged on the screen. */
export const LAND_LOOK = {
  /** The low mist lies at the feet's own height and fills every cut below them (`pool`: 1 all of it), so a pit's floor is seen from its edge. */
  mist: { over: 0.2, strength: 0.085, from: 5, by: 18, pool: 1 },
  /** The sky's own light, and what a slope turned to it takes more than one turned away: the ground's shape without a lamp. */
  ambient: 0.016,
  lambert: 0.075,
  /** A walk lamp's power where the land puts it. */
  lampPower: 11,
  /**
   * What comes down through an iron grate (game/scene/throughGrates.ts). `to`: the way to the light, the same over the whole island, so that it falls slantwise in a tunnel whichever way that runs, some of it up a wall. `ink`: its colour at a strength of one.
   * `strength`: 2026-12-30, of three that were filmed, a quarter, a half and this: people who knew nothing of the game saw by each that something went over, and by this alone, without the sound, which way. `air`: how much of it the wet air in the tunnel shows. `sky`: the lamp's power that stands for all that comes in from no one side. `metres`: from how far one sees it, under the ground and from over it.
   */
  grate: { to: [0.24, 1, 0.2], ink: [0.42, 0.6, 0.72], strength: 2, air: 0.055, sky: 0.2, metres: { below: 26, above: 16 } },
} as const

/** How deep each fence's pen is sunk behind its wall, by tier (src/core/data/parts.ts FENCES): a wire pen, an electric one, a moated one. */
export const PEN_DEPTH: Readonly<Record<1 | 2 | 3, number>> = { 1: 2.1, 2: 2.4, 3: 3 }

type Beside = Pick<LandStand, 'kind' | 'radius' | 'half' | 'top'> & { readonly inner: number; readonly share: number }
type Over = Pick<LandStand, 'kind'> & { readonly share: number }

/**
 * What each zone is made of (`LandCharacter`): the banks' make; what stands beside its walks, a
 * share each; what stands over its banks; and how many trees. Every one is something the player placed that kind of place for.
 */
export const LAND_CHARACTERS: Readonly<Record<LandCharacter, {
  /** Spoil: up at `slope` to a crest of `crest` to `crest + more`, a lump every `every` metres; the share of it cut in steps, and gathered in heaps. */
  readonly bank: { readonly slope: number; readonly crest: number; readonly more: number; readonly every: number; readonly steps: number; readonly heaps: number }
  readonly walk: readonly Beside[]
  readonly over: readonly Over[]
}>> = {
  garden: {
    bank: { slope: 0.7, crest: 2.3, more: 0.6, every: 15, steps: 0, heaps: 0 },
    walk: [{ kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7, share: 0.2 }, { kind: 'bed', radius: 0.8, half: 1.6, top: 1.12, inner: 1.7, share: 0.5 }, { kind: 'thicket', radius: 1.4, top: 1.5, inner: 1.7, share: 0.3 }],
    over: [{ kind: 'thicket', share: 0.84 }, { kind: 'tree', share: 0.07 }, { kind: 'rock', share: 0.09 }],
  },
  wood: {
    bank: { slope: 0.55, crest: 2.5, more: 1.4, every: 21, steps: 0, heaps: 0.15 },
    walk: [{ kind: 'log', radius: 0.45, half: 1.9, top: 1.02, inner: 1.5, share: 0.35 }, { kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7, share: 0.12 }, { kind: 'thicket', radius: 1.5, top: 1.6, inner: 1.6, share: 0.35 }, { kind: 'rock', radius: 1, top: 1.5, inner: 1.8, share: 0.18 }],
    over: [{ kind: 'tree', share: 0.27 }, { kind: 'thicket', share: 0.53 }, { kind: 'rock', share: 0.2 }],
  },
  quarry: {
    bank: { slope: 0.95, crest: 3.6, more: 1.6, every: 17, steps: 0.9, heaps: 0 },
    walk: [{ kind: 'slab', radius: 0.7, half: 1.3, top: 1.35, inner: 1.7, share: 0.45 }, { kind: 'rock', radius: 1.2, top: 1.9, inner: 1.8, share: 0.35 }, { kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7, share: 0.2 }],
    over: [{ kind: 'rock', share: 0.7 }, { kind: 'slab', share: 0.15 }, { kind: 'thicket', share: 0.12 }, { kind: 'tree', share: 0.03 }],
  },
  works: {
    bank: { slope: 0.82, crest: 2.8, more: 0.3, every: 30, steps: 0, heaps: 0 },
    walk: [{ kind: 'crates', radius: 0.8, half: 0.6, top: 1.9, inner: 1.8, share: 0.42 }, { kind: 'stack', radius: 0.95, top: 1.3, inner: 1.8, share: 0.28 }, { kind: 'skip', radius: 0.85, half: 1.05, top: 1.35, inner: 1.8, share: 0.3 }],
    over: [{ kind: 'thicket', share: 0.56 }, { kind: 'crates', share: 0.2 }, { kind: 'rock', share: 0.18 }, { kind: 'tree', share: 0.06 }],
  },
  water: {
    bank: { slope: 0.62, crest: 2.2, more: 0.8, every: 16, steps: 0, heaps: 0 },
    walk: [{ kind: 'reeds', radius: 1.5, top: 2.1, inner: 1.6, share: 0.5 }, { kind: 'rock', radius: 1.1, top: 1.6, inner: 1.8, share: 0.25 }, { kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7, share: 0.25 }],
    over: [{ kind: 'reeds', share: 0.6 }, { kind: 'thicket', share: 0.25 }, { kind: 'rock', share: 0.1 }, { kind: 'tree', share: 0.05 }],
  },
  heaps: {
    bank: { slope: 0.72, crest: 3.4, more: 1.2, every: 18, steps: 0, heaps: 1 },
    walk: [{ kind: 'rock', radius: 1.15, top: 1.7, inner: 1.8, share: 0.5 }, { kind: 'thicket', radius: 1.4, top: 1.5, inner: 1.7, share: 0.3 }, { kind: 'log', radius: 0.45, half: 1.9, top: 1.02, inner: 1.5, share: 0.2 }],
    over: [{ kind: 'thicket', share: 0.56 }, { kind: 'rock', share: 0.4 }, { kind: 'tree', share: 0.04 }],
  },
}

/** What stands in a sunk pen, whatever its zone is made of: the rock, planting and trunks its animals have by day. */
export const PEN_OVER: readonly Over[] = [{ kind: 'rock', share: 0.26 }, { kind: 'thicket', share: 0.5 }, { kind: 'log', share: 0.12 }, { kind: 'tree', share: 0.12 }]
