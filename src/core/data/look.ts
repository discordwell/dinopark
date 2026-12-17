/**
 * The graphics lane's numbers: how the first-person night and the dressed park look. Presentation
 * only, never a rule; the rules' numbers stay in their own tables. src/core/view reads the dressing
 * numbers (how much grows where, how wide the paved way is) and src/game reads the night's (the
 * tone mapping, the light pool, the wet ground).
 */

/**
 * The breach's fog, thinner than the look plate's 0.026: that plate frames one pen at 30 m, while
 * the walked park is 720 m across and the player must see a straight walk run on, or turn, 60 to
 * 90 m ahead. Halos and beacons read the density from the scene, so they thin with it.
 */
export const NIGHT_FOG_DENSITY = 0.018

/** The night plate's camera response: the assets were judged under ACES filmic at this exposure (docs/art/style-packet.md). */
export const NIGHT_EXPOSURE = 0.83

/**
 * Real point lights in the breach: a fixed count, so the scene's light count never changes (a
 * change recompiles every material: a 50 s stall once in software GL). Lamps take the nearest lit
 * lamps; brief lights take a burning flare, a muzzle flash, a relay coming on, a broken bay's alarm.
 */
export const LIGHT_POOL = {
  lamps: 4,
  brief: 2,
  /** Lamps whose reflection the wet ground mirrors (more than the real lights: a reflection is cheap). */
  reflections: 8,
} as const

/** Point lights by what they light: colour, candela, reach in metres; decay is 2 (physical). */
export const NIGHT_LIGHTS = {
  walkLamp: { intensity: 150, reach: 26 },
  stationLamp: { intensity: 120, reach: 22 },
  flare: { colour: 0xff3b2a, intensity: 90, reach: 9 },
  muzzle: { colour: 0xffe2b0, intensity: 140, reach: 10, seconds: 0.08 },
  relayOn: { colour: 0xbfe9ff, intensity: 220, reach: 14, seconds: 1.2 },
  alarm: { colour: 0xff2a1a, intensity: 40, reach: 10, hz: 0.6 },
} as const

/**
 * The wet ground: each ground's diffuse is darkened by `dry` on dry patches and `puddle` in
 * puddles, where its roughness falls toward `rough`, as the look plate's wet ground (src/assets/kit/practicals.ts wetGround) darkens its own.
 */
export const WET_GROUND = {
  'ground.park': { dry: 0.2, puddle: 0.12, rough: 0.9 },
  'ground.pen': { dry: 0.26, puddle: 0.14, rough: 0.85 },
  'ground.forest': { dry: 0.3, puddle: 0.18, rough: 0.9 },
  'ground.path': { dry: 0.5, puddle: 0.26, rough: 0.62 },
  'ground.service-road': { dry: 0.45, puddle: 0.24, rough: 0.66 },
  'ground.water': { dry: 0.6, puddle: 0.5, rough: 0.2 },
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

/** The night grade on scenery, as the look plate multiplies its placed assets and its plants. */
export const NIGHT_TINT = { scenery: 0xa0b8ba, plants: 0x94abb1 } as const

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
  animalScale: 3.4,
  /** Trees on each forest cell: a forest is its trees on the lawn (no dark floor), so it needs enough of them to read as woods. */
  treesPerForestCell: 7,
  /** Below this window size (a phone held sideways) the side panels start folded. */
  foldPanelsBelow: { width: 760, height: 440 },
} as const
