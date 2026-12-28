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
  /** Spoil: level ground this far out from a way or a cut, then up as the zone's own banks go (LAND_CHARACTERS); a bank cut in steps has them `step` high; `steepest`: no steeper anywhere than a person walks up (HEIGHTS.step a half metre of the walking net). */
  bank: { shoulder: 0.8, step: 0.95, steepest: 0.8 },
  /** A pen's floor is not a floor but ground: low swells `rise` high every `every` metres, level by its wall, its hatch, its gate and on a round. */
  swell: { rise: 1.9, every: 12, level: 4 },
  /** A keepers' road: half its width, and the longest it is dug (metres of price); where none that wide fits, a passage half as wide and not so long; then a court of the gate's own with steps. */
  lane: { half: 2.5, most: 260, narrow: { half: 1.2, most: 60 } },
  /** R386, on the night across the island: what stands in it stands along its wall, so far off that, and all of it is boxes so deep to each side of their middle (bales are too deep for a lane); none so near a mouth that opens in it; and one post at its walls' foot every so many metres, by turns, so far in from the wall. */
  laneSide: { gap: 0.1, deep: 0.58, mouth: 2.9, posts: 5, post: 0.14 },
  /** The ways up out of a yard: half their width and how long, the first that fits. `along` a keepers' road longer than `from`: steps from `first` metres of its gate, then each `every`, none within `yard` metres of the yard and its own; looked for every `step`. */
  flight: { ramp: { half: 2.6, metres: [12, 9.5, 7.5] }, steps: { half: 1.15, /** A court's own, where no others go. */ narrow: 0.6, metres: [5.4, 4.4, 3.6] }, along: { from: 30, first: 9, every: 24, yard: 15, step: 2, /** None within so many metres of a bend, where one came off its side. */ straight: 4 } },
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
  ramp: { gate: [{ slope: 0.27, half: 2.8 }, { slope: 0.4, half: 2.4 }, { slope: 0.55, half: 2 }], clear: 2.4, fallen: 0.5 },
  /** Half the width of each way, metres; `gap`: a track's way out through a bank. */
  half: { walk: 4, drive: 2.3, track: 1.3, gap: 1.1 },
  /** His walk's paving is eight metres broad by day, and the ground as level for three beside it (view/dayRelief.ts); the riders' trail, from the day's drawing of it (looks/brochure/areas/land.ts bridlePath), its pale posts `off` its middle. */
  verge: { walk: 3, ride: 6.6 },
  ride: { half: 5.4, post: 6.1, every: 7.5 },
  /** The river: half its bed, and how deep the bed lies. */
  streamHalf: 2.4,
  streamBed: -2.6,
  /** By the lines a player goes by across a zone: something to get behind within `near` metres, or after `every` metres without it one is put, `clear` metres off every such line. */
  cover: { near: 2.3, every: 4, clear: 0.85 },
  /** A pen's drain: how long its bore may be, how long its ditch, and how far its end keeps from the pen's hatch and ramps. */
  drain: { metres: [9, 11, 13, 15, 17, 20], ditch: 11, apart: 6 },
  /** Hedges: across a walk one every `every` metres, `past` its middle, from alternate sides; along it `out` metres off its edge, `long` at a time. */
  /** On the night across the island what stands across a walk ends so far from its middle. */
  across: { clear: 0.95 },
  hedge: { every: 13, past: 0.9, reach: 5.4, out: 1.5, long: 8, half: 0.55, top: 2.15,
    /** One across a walk, on the night across the island: who stands sees over it to where the walk goes on, who crouches is hidden by it (playtest far-5, 2504: "three times into black leaves"). A park's own night stays as it was. */
    low: 1.32 },
  /** The posts of a slip, middle to middle: a person's 0.7 m goes between, a hunter's 0.8 does not. */
  slip: { every: 0.92, post: 0.09, top: 2.6 },
  /** The mouth of a feed chute through a fence: this high, so who creeps goes under its flap. */
  chuteMetres: 1.3,
  /** A zone's longest keepers' road is barred by a slip where it is longer than this. */
  slipFrom: 16,
  /** The feed on its rail: how high the rail is, and how long. */
  rail: { top: 3.3, long: 16 },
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
  /** Along a way, something to get behind every so many metres, on one side and then the other. */
  beside: { walk: 5.4, drive: 5.8, track: 5.8, stream: 6.5, road: 7 },
  /** The bodies of the park's own pieces (LandThing): half its length along its own X, its radius round that, and the height it hides up to; no body: walked through. */
  things: {
    'prop.ices': { half: 1.1, radius: 1.45, top: 4 },
    'prop.parasol': { half: 0, radius: 1.85, top: 0 },
    'prop.bench': { half: 0.75, radius: 0.32, top: 0 },
    'prop.bin': { half: 0.55, radius: 0.55, top: 1.1 },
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
  },
  /** The bodies of the keepers' hatch (its concrete block, `back` metres behind the wheel toward the fence), the mast's foot and a lamp's post. */
  hatch: { back: 1.05, half: 1.2, radius: 0.7, top: 1.15 },
  mast: 1.7,
  post: 0.28,
  /** A station is a refuge this far from its middle: its hut and its porch. */
  stationMetres: 5.5,
  /** The rock past the rim: it starts at the rim and goes up at `slope` to `high`. */
  cliff: { slope: 2.1, high: 6.5, every: 5, rough: 1.3 },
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
  /** Dropping off an edge: metres a second down, and past `loud` metres the landing is heard as a run is. */
  drop: { speed: 7.5, loud: 1.2 },
  /**
   * 09 rule 3 ("a wheel or a gate in its pen"), 10 section 2 ("the all-clear ... slow and loud"): how far off a pair on its
   * round hears a hatch come open and the lever go over. It comes to see: to the pen's keepers' gate, to the mast.
   */
  clank: { hatch: 30, lever: 60 },
  /** The eye's height standing, crouched and in a culvert; it moves between them at `ease` metres a second. */
  eye: { stand: 1.65, crouch: 0.95, pipe: 0.8, ease: 4 },
  /** What an animal looks for: the top of your head, a hand under the eye's height. */
  headUnderEye: 0.1,
  /** A hunter's eye over its feet. */
  hunterEye: 1.35,
  /** Climbing at a grade of 1 would leave this share of your pace; a stair or a bank between. */
  climb: { share: 0.45, least: 0.55 },
  /** The share of the pace each ground leaves (`LandSurface`). */
  pace: { paving: 1, gravel: 1, earth: 0.92, grass: 0.78, mud: 0.78, water: 0.6, thicket: 0.6, planks: 1 },
  /**
   * A pack on its round sees ahead: past `near` metres only within `half` degrees of the way it faces. Nearer, all round (it
   * hears you breathe). In its sight you have `rate` times less long than before one at its food: it rises at 1.1 s, turns at 3.7.
   */
  view: { half: 75, near: 5, rate: 1.35 },
  /** Standing upright on a crest `over` metres or more above the animal, you are seen from this much farther in the dark. */
  skyline: { over: 1.2, share: 1.5 },
  /** In a thicket you are hidden from anything farther than this. */
  thicketMetres: 3.5,
  /** A lamp's pool: how far from its foot you stand lit, with nothing between you and its head. */
  lamp: { metres: 8.5, head: 4.6 },
  /** The culvert's inside height. */
  pipeHigh: 1.35,
  /** A footbridge's rail over its planks: seen through, not climbed. */
  railHigh: 1.1,
  /** A footbridge longer than `from` metres is boarded up to its rail for `long` metres of every `every`, on one hand and then the other; its rails begin `open` metres in from each end. */
  boards: { from: 9, long: 3.4, every: 7, open: 0.8 },
  /** How thick a footbridge's planks and beams are, over the head of whoever goes under it. */
  deckThick: 0.25,
  /** A flock in a sunk pen bolts from you at this many metres, and stays in its pen. */
  flockMetres: 13,
} as const

/** What the escape has left on the ground of an area (land/place/escape.ts, R452): how many of each, how far apart, and how what is knocked over lies. Few and large. */
export const ESCAPE = {
  carts: 2, stores: 2, dropped: 3, apart: 50,
  /** On its side, its foot so far over the ground. */
  jeep: { roll: 1.5, up: 1.2 },
  /** Of his stands, within so many metres of a pen that broke, so many at most. */
  knocked: { metres: 90, most: 2, roll: 1.42, up: 1.2 },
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
} as const

/** How deep each fence's pen is sunk behind its wall, by tier (src/core/data/parts.ts FENCES): a wire pen, an electric one, a moated one. */
export const PEN_DEPTH: Readonly<Record<1 | 2 | 3, number>> = { 1: 2.1, 2: 2.4, 3: 3 }

type Beside = Pick<LandStand, 'kind' | 'radius' | 'half' | 'top'> & { readonly inner: number; readonly share: number }
type Over = Pick<LandStand, 'kind'> & { readonly share: number }

/**
 * What each zone is made of (`LandCharacter`): the banks' make; what stands beside its walks and tracks, across them, a
 * share each; what stands over its banks; and how many trees. Every one is something the player placed that kind of place for.
 */
export const LAND_CHARACTERS: Readonly<Record<LandCharacter, {
  /** Spoil: up at `slope` to a crest of `crest` to `crest + more`, a lump every `every` metres; the share of it cut in steps, and gathered in heaps. */
  readonly bank: { readonly slope: number; readonly crest: number; readonly more: number; readonly every: number; readonly steps: number; readonly heaps: number }
  readonly walk: readonly Beside[]
  readonly track: readonly Beside[]
  /** What stands past the middle of a walk, from one side and then the other, over your head where it can be: one every `every` metres. */
  readonly across: Omit<Beside, 'share'> & { readonly every: number }
  readonly over: readonly Over[]
  /** The share of its walks' sides with a hedge along them. */
  readonly hedges: number
}>> = {
  garden: {
    bank: { slope: 0.7, crest: 2.3, more: 0.6, every: 15, steps: 0, heaps: 0 },
    walk: [{ kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7, share: 0.2 }, { kind: 'bed', radius: 0.8, half: 1.6, top: 1.12, inner: 1.7, share: 0.5 }, { kind: 'thicket', radius: 1.4, top: 1.5, inner: 1.7, share: 0.3 }],
    track: [{ kind: 'thicket', radius: 1.5, top: 1.6, inner: 0.9, share: 0.7 }, { kind: 'rock', radius: 1, top: 1.4, inner: 1, share: 0.3 }],
    across: { kind: 'bed', radius: 0.8, half: 1.6, top: 1.12, inner: 0.2, every: 0 },
    over: [{ kind: 'thicket', share: 0.84 }, { kind: 'tree', share: 0.07 }, { kind: 'rock', share: 0.09 }],
    hedges: 0.5,
  },
  wood: {
    bank: { slope: 0.55, crest: 2.5, more: 1.4, every: 21, steps: 0, heaps: 0.15 },
    walk: [{ kind: 'log', radius: 0.45, half: 1.9, top: 1.02, inner: 1.5, share: 0.35 }, { kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7, share: 0.12 }, { kind: 'thicket', radius: 1.5, top: 1.6, inner: 1.6, share: 0.35 }, { kind: 'rock', radius: 1, top: 1.5, inner: 1.8, share: 0.18 }],
    track: [{ kind: 'log', radius: 0.45, half: 2.1, top: 1.02, inner: 0.9, share: 0.5 }, { kind: 'thicket', radius: 1.5, top: 1.6, inner: 0.9, share: 0.5 }],
    across: { kind: 'log', radius: 0.85, half: 2.4, top: 1.85, inner: -0.7, every: 17 },
    over: [{ kind: 'tree', share: 0.27 }, { kind: 'thicket', share: 0.53 }, { kind: 'rock', share: 0.2 }],
    hedges: 0,
  },
  quarry: {
    bank: { slope: 0.95, crest: 3.6, more: 1.6, every: 17, steps: 0.9, heaps: 0 },
    walk: [{ kind: 'slab', radius: 0.7, half: 1.3, top: 1.35, inner: 1.7, share: 0.45 }, { kind: 'rock', radius: 1.2, top: 1.9, inner: 1.8, share: 0.35 }, { kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7, share: 0.2 }],
    track: [{ kind: 'rock', radius: 1.2, top: 1.9, inner: 1, share: 0.6 }, { kind: 'slab', radius: 0.7, half: 1.3, top: 1.35, inner: 0.9, share: 0.4 }],
    across: { kind: 'slab', radius: 0.8, half: 1.7, top: 2, inner: -0.6, every: 15 },
    over: [{ kind: 'rock', share: 0.7 }, { kind: 'slab', share: 0.15 }, { kind: 'thicket', share: 0.12 }, { kind: 'tree', share: 0.03 }],
    hedges: 0,
  },
  works: {
    bank: { slope: 0.82, crest: 2.8, more: 0.3, every: 30, steps: 0, heaps: 0 },
    walk: [{ kind: 'crates', radius: 0.8, half: 0.6, top: 1.9, inner: 1.8, share: 0.42 }, { kind: 'stack', radius: 0.95, top: 1.3, inner: 1.8, share: 0.28 }, { kind: 'skip', radius: 0.85, half: 1.05, top: 1.35, inner: 1.8, share: 0.3 }],
    track: [{ kind: 'crates', radius: 0.8, half: 0.6, top: 1.9, inner: 1, share: 0.5 }, { kind: 'stack', radius: 0.95, top: 1.3, inner: 1, share: 0.5 }],
    across: { kind: 'crates', radius: 0.85, half: 1.6, top: 2.1, inner: -0.6, every: 15 },
    over: [{ kind: 'thicket', share: 0.56 }, { kind: 'crates', share: 0.2 }, { kind: 'rock', share: 0.18 }, { kind: 'tree', share: 0.06 }],
    hedges: 0,
  },
  water: {
    bank: { slope: 0.62, crest: 2.2, more: 0.8, every: 16, steps: 0, heaps: 0 },
    walk: [{ kind: 'reeds', radius: 1.5, top: 2.1, inner: 1.6, share: 0.5 }, { kind: 'rock', radius: 1.1, top: 1.6, inner: 1.8, share: 0.25 }, { kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7, share: 0.25 }],
    track: [{ kind: 'reeds', radius: 1.5, top: 2.1, inner: 0.8, share: 0.65 }, { kind: 'log', radius: 0.42, half: 1.9, top: 0.98, inner: 0.9, share: 0.35 }],
    across: { kind: 'reeds', radius: 1.9, top: 2.2, inner: -0.5, every: 12 },
    over: [{ kind: 'reeds', share: 0.6 }, { kind: 'thicket', share: 0.25 }, { kind: 'rock', share: 0.1 }, { kind: 'tree', share: 0.05 }],
    hedges: 0,
  },
  heaps: {
    bank: { slope: 0.72, crest: 3.4, more: 1.2, every: 18, steps: 0, heaps: 1 },
    walk: [{ kind: 'rock', radius: 1.15, top: 1.7, inner: 1.8, share: 0.5 }, { kind: 'thicket', radius: 1.4, top: 1.5, inner: 1.7, share: 0.3 }, { kind: 'log', radius: 0.45, half: 1.9, top: 1.02, inner: 1.5, share: 0.2 }],
    track: [{ kind: 'rock', radius: 1.15, top: 1.7, inner: 1, share: 0.6 }, { kind: 'thicket', radius: 1.4, top: 1.5, inner: 0.9, share: 0.4 }],
    across: { kind: 'rock', radius: 1.9, top: 2.5, inner: -0.4, every: 15 },
    over: [{ kind: 'thicket', share: 0.56 }, { kind: 'rock', share: 0.4 }, { kind: 'tree', share: 0.04 }],
    hedges: 0,
  },
}

/** What stands in a sunk pen, whatever its zone is made of: the rock, planting and trunks its animals have by day. */
export const PEN_OVER: readonly Over[] = [{ kind: 'rock', share: 0.26 }, { kind: 'thicket', share: 0.5 }, { kind: 'log', share: 0.12 }, { kind: 'tree', share: 0.12 }]
