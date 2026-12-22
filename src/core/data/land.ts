/**
 * The land world's one table of constants (src/contract/land.ts). Every number a [guess] of the lane's, tried by playing,
 * reversible; read only under `BreachLevel.land`. Metres, metres a second and shares.
 */
export const LAND = {
  /** The grids' step. The rules and the picture read the same grids. */
  step: 1,
  /** A cut's floor: a keeper stands in it and a guest over it; a standing man's eye (1.65) is under its edge. */
  cutMetres: 2.4,
  /** Spoil: level ground this far out from a way or a cut, then up at `slope` (32 degrees: walked, not run) to its crest. */
  bank: { shoulder: 0.8, slope: 0.62, crest: 2.8, more: 1.2, every: 19 },
  /** A pen's floor is not a floor but ground: low swells `rise` high every `every` metres, level by its wall, its hatch, its gate and on a round. */
  swell: { rise: 1.25, every: 10, level: 4 },
  /** Along a way, something to get behind every so many metres, on one side and then the other. */
  beside: { walk: 5.6, track: 6, stream: 6.5, road: 8 },
  /** The bodies of the park's own pieces (LandThing): half its length along its own X, its radius round that, and the height it hides up to; no body: walked through. */
  things: {
    'prop.ices': { half: 1.1, radius: 1.45, top: 4 },
    'prop.parasol': { half: 0, radius: 1.85, top: 0 },
    'prop.bench': { half: 0.75, radius: 0.32, top: 0 },
    'prop.bin': { half: 0.55, radius: 0.55, top: 1.1 },
    'prop.sign.exhibit': { half: 0.9, radius: 0.3, top: 1.35 },
    'prop.flags': null,
    'prop.jeep': { half: 0, radius: 1.5, top: 1.7 },
    'prop.crate': { half: 0, radius: 0.72, top: 1.15 },
    'prop.carcass': null,
    'prop.balloons': null,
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
  /** An edge higher over your feet than this is not stepped up; lower, it is ground. */
  stepUp: 0.5,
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
  /** How thick a footbridge's planks and beams are, over the head of whoever goes under it. */
  deckThick: 0.25,
  /** A flock in a sunk pen bolts from you at this many metres, and stays in its pen. */
  flockMetres: 13,
} as const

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
