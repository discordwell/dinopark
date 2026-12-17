/**
 * The graphics lane's numbers: how the first-person night and the dressed park look. Presentation
 * only, never a rule; the rules' numbers stay in their own tables. src/core/view reads the dressing
 * numbers (how much grows where, how wide the paved way is) and src/game reads the night's (the
 * tone mapping, the light pool, the wet ground).
 */

/**
 * The breach as the picked look prints its night (docs/art/looks/brochure.md, "Printing and
 * projection"), made darker as the look panel asked: near black beyond the lamps' reach, the far
 * distance swallowed, red the only colour. src/game/scene/print.ts draws the frame with these;
 * src/game/scene/night.ts lights every material with them. Colours are display values, 0 to 1.
 */
export const NIGHT_PRINT = {
  /** The frame is drawn this many rows high, its width following the window, and scaled up with hard pixels. The panel's other candidate is 180. */
  rows: 270,
  /** Vertical field of view in degrees. */
  fovDegrees: 54,
  /** The eye's clip planes in metres. Far is the reach of a lit lamp's glow through the dark; nothing else shows that far. */
  near: 0.09,
  far: 220,
  /** Still scenery farther than this (metres, to its bounding sphere) is not drawn: the fog has it all. */
  drawMetres: 36,
  /** The fog closes from `near` to `far` metres (smoothstep, by depth) to `colour`, which is also the sky. The packet's was a light green-grey from 6 to 36 m. */
  fog: { near: 4, far: 30, colour: 0x030505 },
  /** Light without a lamp: ambient plus a Lambert term toward `toward` (normalised in the shader). The packet's were 0.08 and 0.19. */
  ambient: 0.035,
  lambert: 0.1,
  toward: [0.5, 0.8, -0.3],
  /**
   * The lamp model, per lit lamp at distance r < reach: power * (1 - r/reach)^2 / (1 + spread r^2),
   * capped, then times wrap + (1 - wrap) Lambert. A negative power is a red safety light.
   */
  lamp: { slots: 16, reach: 8, spread: 0.14, cap: 2.2, wrap: 0.13 },
  /** Where a park lamp's light sits above its base, metres: the packet's lamp height, whatever the post. */
  lampHeight: 4.88,
  /** Lamp powers by what lights. */
  power: { walkLamp: 8, stationLamp: 6 },
  /** The light the eye carries: power at the frame's centre, falling off by `spread` toward its edge, faded from `from` to `by` metres. */
  eye: { power: 1.2, spread: 3, from: 2, by: 20 },
  /** Highlights of lamps on wet ground: exponent, and how wet each ground is (0 dry to 1 puddled). */
  wet: { exponent: 63, strength: 0.22 },
  /** Vertices farther than this many metres snap to 1 / perPixel of a frame pixel. */
  snap: { beyondMetres: 0.5, perPixel: 4 },
  /** The print: grey value is the dot with `luma`, inked as paper0 + paper1 v + paper2 v^2. */
  luma: [0.29, 0.59, 0.12],
  paper: [
    [0.012, 0.025, 0.024],
    [0.67, 0.78, 0.7],
    [0.3, 0.2, 0.24],
  ],
  /** The one colour that survives: a pixel whose red leads green and blue by this share of its red (smoothstep from, to) is inked signal red. */
  signal: [1, 0.083, 0.022],
  redShare: [0.5, 0.72],
  /** The frame darkens toward its edge: by `strength`, from `from` to `to` (in frame heights from the centre). */
  vignette: { strength: 0.48, from: 0.34, to: 1.1 },
  /**
   * Night sight (R45, R53: "As yourself, you are slower and your vision is blurrier"): beyond
   * `sharpMetres` the picture goes soft, fully by `softMetres`, as a blur of up to `pixels` frame
   * pixels over `taps` samples. At the frame's centre the distance blur is only `centre` of that, so
   * what you aim at stays readable; from `edgeFrom` to `edgeTo` frame heights off the centre it is
   * whole, and the edge goes `edge` soft at any distance.
   */
  sight: { sharpMetres: 7, softMetres: 22, centre: 0.35, edgeFrom: 0.22, edgeTo: 0.7, edge: 0.6, pixels: 1.6, taps: 8 },
  /** How much the rain shows against the dark, as a share of the day's rain. */
  rain: 0.12,
  /** Levels per channel (RGB555), stepped with a 4x4 ordered Bayer threshold. */
  levels: 31,
} as const

/** How wet each ground prints under the lamps (0 dry to 1 puddled); others are dry. */
export const WET_GROUND = {
  'ground.park': 0.35,
  'ground.pen': 0.3,
  'ground.forest': 0.2,
  'ground.path': 1,
  'ground.service-road': 0.85,
  'ground.water': 1,
} as const

/** The night's brief lights, in the lamp model's power (negative is red), and how long or how fast they last. */
export const NIGHT_LIGHTS = {
  flare: { power: -6 },
  muzzle: { power: 7, seconds: 0.08 },
  relayOn: { power: 12, seconds: 1.2 },
  alarm: { power: -5, hz: 0.6 },
} as const

/**
 * Metres within which a moving thing is drawn at night, by asset (a clip-dependent reach for lamps:
 * a lit lamp's glow carries through the fog, a dead one is gone with it). Unlisted assets always draw.
 */
export const MOVING_REACH = {
  'prop.lamp': { on: 220, dead: 70 },
  'relay.box': 90,
  'station.ammo': 60,
  'fence.electric': 130,
} as const

/** How the breach level is dressed (src/core/view/dressing.ts). Metres unless named otherwise. */
export const DRESSING = {
  /** The guest walk's paving, drawn inside its 24 m cell; the rest of the cell is verge and meadow. */
  walkWidth: 8,
  /** A service road's paving. */
  roadWidth: 6,
  /** The guest rail stands this far beyond the paving's edge where the walk faces a pen or the river. */
  railBeyondEdge: 0.6,
  /** A walk lamp stands this far beyond the paving's edge. */
  lampBeyondEdge: 1.4,
  /** Verge planting starts this far beyond the edge and runs this deep. */
  vergeBeyondEdge: 1.2,
  vergeDepth: 3,
  vergePlants: 4,
  vergeScale: [0.6, 1.05],
  /** A palm on each open verge of a walk cell, so the walk is an avenue whose turns hide what is ahead. */
  vergePalms: 1,
  palmScale: [0.85, 1.15],
  /** Canopy trees stand on the level's trunks (its colliders); the understorey fills between. */
  treeScale: [1.0, 1.45],
  forestUnderstorey: 7,
  understoreyScale: [0.6, 1.1],
  rosetteScale: [0.5, 0.95],
  meadowPlants: 3,
  /** Chance a meadow cell has a clump of heliconia or a lone palm. */
  meadowClumpChance: 0.3,
  penTreeChance: 0.22,
  penPlants: 2,
  bankPlants: 2,
  /** Chance a meadow cell inside a loose animal's territory (r70) has wreckage lying on it. */
  wreckageChance: 0.35,
} as const

/** The builder and the console from above (src/core/view/builderView.ts, src/game/builder). */
export const TOP_DOWN = {
  /** Animals are drawn this much larger than life from above, so one reads in its 72 m to 120 m pen. */
  animalScale: 2.6,
  /** Trees on each forest cell, so forest reads as forest and not as a dark square. */
  treesPerForestCell: 4,
  /** Below this window size (a phone held sideways) the side panels start folded. */
  foldPanelsBelow: { width: 760, height: 440 },
} as const
