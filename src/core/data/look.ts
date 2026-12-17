/**
 * The graphics lane's numbers: how the first-person night and the dressed park look. Presentation
 * only, never a rule; the rules' numbers stay in their own tables. src/core/view reads the dressing
 * numbers (how much grows where, how wide the paved way is) and src/game reads the night's (the
 * tone mapping, the light pool, the wet ground).
 */

/**
 * The breach as the picked look prints its night (docs/art/looks/brochure.md, "Using the look in a
 * scene"), as the look panel asked: near black beyond the lamps' reach, the far distance
 * swallowed, red the only colour. The look's own stock (src/assets/looks/brochure/press.ts) is
 * handed the lamps, fog, eye light, viewport and time from here each frame (src/game/scene/night.ts);
 * the stand-in assets are lit and inked by a copy of its model with the rest of these numbers,
 * which the stock keeps in its shader, so a change to one of those is a change in both places.
 * Colours are display values, 0 to 1.
 */
export const NIGHT_PRINT = {
  /** The frame is drawn this many rows high, its width following the window, and scaled up with hard pixels. The look keeps 180 (320 x 180); the panel's other candidate was 270. */
  rows: 180,
  /** Vertical field of view in degrees. */
  fovDegrees: 52,
  /** The eye's clip planes in metres: nothing shows beyond the fog. */
  near: 0.09,
  far: 34,
  /** Still scenery farther than this (metres, to its bounding sphere) is not drawn. */
  drawMetres: 34,
  /** The fog closes radially from `near` to `far` metres into the black, where a low bank of mist (`bank` at the horizon, thinning by `sharpness` above and below `at`) is all that shows. */
  fog: { near: 10, far: 34, bank: 0.078, sharpness: 13, at: 0.019 },
  /** Light without a lamp: ambient plus a Lambert term toward `toward` (normalised in the shader). */
  ambient: 0.036,
  lambert: 0.081,
  toward: [0.5, 0.8, -0.3],
  /**
   * The lamp model, per lit lamp at distance r < reach: power * (1 - r/reach)^2 / (1 + spread r^2),
   * capped, then times wrap + (1 - wrap) Lambert. A negative power is a red safety light.
   */
  lamp: { slots: 16, reach: 9, spread: 0.14, cap: 2.2, wrap: 0.08 },
  /** Where a park lamp's light sits above its base, metres: the walk lantern's diffuser. */
  lampHeight: 6.07,
  /** Lamp powers by what lights. */
  power: { walkLamp: 11, stationLamp: 6 },
  /** The light the eye carries: power at the frame's centre, falling off by `spread` toward its edge, faded from `from` to `by` metres. */
  eye: { power: 0.72, spread: 7, from: 2, by: 16 },
  /** A lamp's glow in the air between it and the eye: strength per unit power, how fast it narrows off the ray (white, red), faded from `from` to `by` metres. */
  glow: { strength: 0.055, white: 1.85, red: 2.9, from: 8, by: 32 },
  /** Highlights of lamps on wet ground within `within` metres: exponent and strength. */
  wet: { exponent: 63, strength: 0.41, within: 14 },
  /** Grime: a surface's grey value is scaled by base + dirt times the look's wall wear, laid every `every` metres. */
  wear: { base: 0.18, dirt: 1.05, every: 4 },
  /** Vertices farther than this many metres snap to 1 / perPixel of a frame pixel. */
  snap: { beyondMetres: 0.5, perPixel: 4 },
  /** The print: grey value is the dot with `luma`, inked as paper1 v + paper2 v^2. */
  luma: [0.29, 0.59, 0.12],
  paper: [
    [0.84, 0.89, 0.88],
    [0.16, 0.11, 0.12],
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
  sight: { sharpMetres: 7, softMetres: 22, centre: 0.35, edgeFrom: 0.22, edgeTo: 0.7, edge: 0.6, pixels: 1.1, taps: 8 },
  /** How much the rain shows against the dark, as a share of the day's rain, and its grey. */
  rain: { strength: 0.12, grey: 0.8 },
  /** Levels per channel (RGB555), stepped with a 4x4 ordered Bayer threshold. */
  levels: 31,
} as const

/**
 * Lights an asset carries in its breach form, in the asset's own frame (metres, +Z its front) with
 * the lamp model's power: the scene lights them wherever the asset stands. Copied from the look's
 * test page (src/lookspage/brochure/main.ts) for the look's assets that do not carry their own yet
 * (the buildings carry theirs: buildingLights, src/game/scene/night.ts entityLights).
 */
export const ASSET_LIGHTS: Readonly<Partial<Record<string, readonly (readonly [number, number, number, number])[]>>> = {
  'building.visitor-center': [
    [-2.2, 3.2, 7.3, 5.8],
    [4.46, 3.22, 7.31, -6],
    [-3.79, 6.5, 6.39, 1.5],
    [1.6, 8.21, 7.1, 2.4],
    [-11.98, 5.6, 2.3, 9],
    [11.98, 5.6, 2.3, 9],
  ],
  'gate.pen': [
    [-3.36, 5.78, 0.87, -6],
    [3.36, 5.78, 0.87, -6],
    [1.89, 5.32, 1.89, 4.27],
  ],
}

/**
 * Lights an asset carries only in one clip, in the same frame and power as ASSET_LIGHTS. The
 * console's three screens light the dome in the opening (R41: the dome lit by its console), half a
 * metre in front of them at their height; dead, they are dark. The wrecked jeep keeps a headlamp and
 * its red roof flasher.
 */
export const CLIP_LIGHTS: Readonly<Partial<Record<string, Readonly<Record<string, readonly (readonly [number, number, number, number])[]>>>>> = {
  'bunker.console': { idle: [[0, 1.3, 0.5, 2]] },
  // The wrecked jeep's surviving headlamp and its red roof flasher (src/lookspage/world/README.md, "Scene handoff").
  'prop.jeep': {
    wreck: [
      [-0.674, 0.971, 2.22, 1.05],
      [0.495, 2.111, 0.051, -2.66],
    ],
  },
}

/**
 * Lights seen through the dark (R57: darkness hides the world, never the way). Every lit lamp, a
 * station's lamp, the lights the scenery carries (ASSET_LIGHTS: a gate's red beacons, the hall's
 * windows), a relay's lantern and the strongpoint's deck lamps show as a small hard point, drawn
 * over the printed frame (src/game/scene/points.ts) out to `reach` metres while the geometry still
 * ends at NIGHT_PRINT.far. No glow and no halo: `sizes` frame pixels by distance (the first size
 * whose metres the light is within, else one pixel), the value full to `full` metres and falling to
 * `farShare` of it at `reach`, stepped to RGB555 with the look's Bayer threshold. Nearer than
 * `nearFrom` to `nearBy` metres the point fades out, where the lamp's own glass carries it. A point
 * is drawn `pull` metres toward the eye, so its own glass does not hide it.
 */
export const FAR_LIGHTS = {
  reach: 120,
  full: 45,
  farShare: 0.42,
  nearFrom: 6,
  nearBy: 11,
  pull: 1.6,
  sizes: [
    [22, 3],
    [60, 2],
  ],
  /**
   * How each kind of light shows: red (NIGHT_PRINT.signal, else white), `pulse` as the lamp model's
   * red breathes, `blinkHz` for a hard on and off (0 steady), and `bigger` frame pixels added to its
   * size. A dead relay blinks, unlike anything else in the park, so it is the light a player looks for.
   */
  kinds: {
    lamp: { red: false, pulse: false, blinkHz: 0, bigger: 0 },
    beacon: { red: true, pulse: true, blinkHz: 0, bigger: 0 },
    relayDead: { red: true, pulse: false, blinkHz: 0.8, bigger: 1 },
    relayOn: { red: false, pulse: false, blinkHz: 0, bigger: 1 },
  },
  /** A white light's colour. */
  white: [0.94, 1, 0.97],
  /** Points an asset shows by its clip, in its own frame (metres, +Z its front), and their kind. */
  carried: {
    // The beacon's lantern (src/assets/markers/relay.ts): blinking red while its relay is dead, the thing to find; white once on.
    'marker.relay': { dead: [[0, 9.76, 0, 'relayDead']], on: [[0, 9.76, 0, 'relayOn']] },
  },
} as const

/**
 * The kerb along every edge of the paving at night (src/game/scene/kerb.ts), so the walk separates
 * from the lawn within the eye light's reach (R57): metres high and wide, its inner face this far
 * inside the paving's edge, its colour (display RGB) before the night's print, and the step its
 * runs are laid in.
 */
export const KERB = { height: 0.24, width: 0.4, inset: 0.04, colour: 0xf2efe6, step: 0.5 } as const

/** Surfaces painted to send the eye's light straight back whichever way they face, by how much (a share of the eye light): the kerb, so the walk's edges show as two pale lines ahead. */
export const REFLECTIVE = { kerb: 2.4 } as const

/** How wet each stand-in ground prints under the lamps (0 dry to 1 puddled); others are dry. The look's own paving is wet by its own paint. */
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
  /** A dead relay's lantern lights the top of its beacon red, blinking with its far point (FAR_LIGHTS.kinds.relayDead), within `within` metres. */
  relayLantern: { power: -7, within: 40 },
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

/**
 * The breach's HUD (src/game/fp/hud.ts) and its one instruction (src/core/view/help.ts), R35: the
 * ammunition's marks show for `ammoSeconds` after it changes, the detail's for `detailSeconds` after
 * something happens to one of them, and both fade over `fadeSeconds`. The walking words show until
 * the player has walked `moveHintMetres`; the map's, if no relay is on `mapHintSeconds` into the
 * breach.
 */
export const BREACH_HUD = { ammoSeconds: 3, detailSeconds: 4, fadeSeconds: 1.2, moveHintMetres: 3, mapHintSeconds: 120 } as const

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
  /** How much larger than life the looks page's herd draws a live animal (src/lookspage/herd). The builder draws its animals life size and grows them with the view (PLAN_LOOK.animalMinPixels). */
  animalScale: 3.4,
  /** Trees on each forest cell: a forest is its trees on the lawn (no dark floor), so it needs enough of them to read as woods. */
  treesPerForestCell: 3,
  /** Below this window size (a phone held sideways) the side panels start folded. */
  foldPanelsBelow: { width: 760, height: 440 },
} as const

/**
 * The map in your hands (R42, R56; src/game/fp/mapFace.ts): the builder's picture of the park on
 * map paper, blue ink for what has changed, and the circle that closes on you. `pixels` is the face's
 * canvas (the sheet's printed face is 0.476 by 0.302 m), `margin` the paper round the site, in
 * canvas pixels; the circle is `circleShare` of the face's height in radius once grown, over
 * `circleGrowSeconds` from when the rules first show it.
 */
export const MAP_FACE = {
  /** Metres the held map is lifted above the sheet's own pose, so the whole park is in the frame. */
  lift: 0.1,
  pixels: [512, 325],
  /** The builder's picture of the park, rendered once at this size and drawn into the face inside the margin. */
  picture: [976, 602],
  margin: 12,
  circleShare: 0.3,
  circleGrowSeconds: 0.35,
  paper: '#f4e9c8',
  line: '#123849',
  gold: '#ffb928',
  red: '#ed4034',
  blue: '#2347b5',
  ground: {
    meadow: '#d5e2a6',
    forest: '#7ba363',
    water: '#6fb3d6',
    pen: '#c4d99a',
    building: '#3d5a66',
    walk: '#f2cf8d',
    road: '#bdb4a0',
  },
} as const

/**
 * What you hold (the hands, the rifle, the map) is drawn in front of the world: its depth is pressed
 * into this share of the depth range nearest the eye, so a plant you walk into or a wall you face
 * never cuts through your hands or hides the map.
 */
export const HELD_DEPTH = { share: 0.02 } as const

/**
 * R59, R61: how a warned hunter shows it, with no meter: it stops feeding and watches you, and the
 * large one bares its teeth (its roar clip, played once) for this long from the moment it warns.
 */
export const WARNING = { roarSeconds: 1.2 } as const
