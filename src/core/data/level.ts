/**
 * The generator (docs/design/01-mechanics.md rules 68 to 79, R11, section 4 and table 3.7).
 */
import type { CellKind } from '../../contract/level.ts'
import { PLAYER } from './breach.ts'
import { CELL_WORLD_METRES } from './scale.ts'

export const LEVEL = {
  /** R11, R20: the share of public cells the tour should walk or pass beside. */
  coverageTarget: 0.7,
  /** World metres per nav cell and the agent the nav grid is built for [contract J]. */
  navCellSize: 1,
  agentRadius: 0.4,
  /** How many member-death rolls the generator draws for the runtime (cycled if a run uses more). */
  memberRollDraws: 32,
  /** r68: a tie roll below this lets the animal out. */
  tieLooseBelow: 0.5,
} as const

/**
 * R99 (2026-12-18): "they should experience as much of the park as possible; they took the time to
 * build it after all." A thing the player built is seen from the route when part of its ground is
 * within `metres` in a clear line of sight; the route is sampled every `sampleMetres`, and the point
 * looked at is moved `nudgeMetres` toward the walker, off the thing's own wall.
 */
export const ROUTE_SIGHT = {
  metres: 30,
  sampleMetres: 2,
  nudgeMetres: 1.5,
} as const

/**
 * Section 4: what one step into a cell of each kind costs on the generator's paths. Blocked cells
 * are never entered. The document names path, open, empty pen, glass, station (1), forest (2) and
 * held pen (3); the gate, bunker and strongpoint are doorways and cost a plain step [contract J].
 */
export const STEP_COST: Readonly<Record<Exclude<CellKind, 'blocked'>, number>> = {
  path: 1,
  open: 1,
  emptyPen: 1,
  glass: 1,
  station: 1,
  gate: 1,
  bunker: 1,
  strongpoint: 1,
  forest: 2,
  heldPen: 3,
}

/**
 * Table 3.7's estimate: scale x (opening + perCell x tour cells + perPack x packs + perRelay x relays
 * + perStationStop x tour cells / cellsPerStationStop) minutes.
 */
export const ESTIMATE = {
  scale: 1.3,
  opening: 3,
  perCell: 0.3,
  perPack: 0.5,
  perRelay: 1,
  perStationStop: 1.5,
  cellsPerStationStop: 28,
} as const

/** r78, r79. A loose fodder exhibit's packs are its species' `packsWhenLoose` (table 3.5, src/core/data/species.ts). */
export const PACK_SPAWNS = {
  labPacks: 2,
  valuationPerCrowdPackM: 150,
  riskPerHuntingPack: 20,
  perIncident: 1,
  /**
   * R89 (2026-12-17): "A park's night is never empty ... a big park spreads its animals along that
   * route." A tour cell has life in view when a pack or a pen with its animal in it lies within
   * `routeSeeCells` (the 40 m a sighting counts, ROUTE_LIFE); the crowd's packs after the first go,
   * one at a time, to the middle of the longest run of `routeGapCells` or more tour cells with none.
   */
  routeSeeCells: 1.5,
  routeGapCells: 5,
  /**
   * Round ten, step 7 (core's wide check: follower seeds 30 and 60 at the end of the game, five packs and
   * four on one relay; a first-timer hid 47 minutes in the station beside one): no relay feeds more than
   * `perRelayMax` hunter packs; one more goes to the relay with the fewest, the nearest on a tie, and with
   * none left to its own pen's broken gate.
   */
  perRelayMax: 2,
} as const

/**
 * The world layer's build sizes, in world metres [contract J]. Openings are wide enough that the nav
 * grid (agent radius plus half a nav cell's diagonal on each side) keeps a walkable lane through them.
 */
export const LEVEL_WORLD = {
  fenceThickness: 0.3,
  wallThickness: 0.5,
  glassThickness: 0.2,
  /** The gap in a held pen's fence at its gate (r69). */
  gateWidth: 6,
  /** The doorway in a building's wall. */
  doorWidth: 6,
  /**
   * Walls where the building is drawn (look's asks of 2026-12-17 22:50Z, 22:52Z, 2026-12-18 00:20Z;
   * docs/art/looks/brochure.md "Doors at night"). A command center you did not sit in is walled by its
   * dome (building.bunker's radius) in `domeSegments` straight pieces, open where its doorway is drawn,
   * |X| < `centerDoorHalfWidth` m on the side toward its door; the strongpoint by its drawn square
   * (building.strongpoint), its doorway `doorWidth` wide toward its door. An open pen gate (gate.pen,
   * `open`) collides where it is drawn (R126 (c), 2026-12-18): its piers along the fence line from
   * `openGate.hingeAlong` to the gate's half span, `pierThickness` thick, and each leaf from its hinge
   * (`hingeAlong` either side, `hingeOut` toward the walk) `leafMetres` long, swung `swingRadians` out
   * toward the walk, `leafThickness` thick (src/assets/looks/brochure/assets/gate.pen.ts: hinged at
   * +-2.72, 0.19, 2.72 long, swung 0.98 and 1.11 rad; the reinforced pair at +-2.64, 0.97 and 1.09).
   * (It was a box each side from 3.1 m inside the fence to 3 m outside it, |X| > 0.85: a 1.7 m way
   * through a gate drawn 2.6 m open, and 3 m of nothing drawn on the pen's side.) The dome's doorway is 2 m each side (drawn 1.7): the walking grid (1 m cells, clear by the agent's
   * radius from every point of a cell) closed 1.7 and sealed the careful park's spare center, so the
   * scripted player who went in for a save never came out (careful seed 13, round seven).
   */
  domeSegments: 24,
  centerDoorHalfWidth: 2,
  openGate: { hingeAlong: 2.72, hingeOut: 0.19, leafMetres: 2.72, swingRadians: 1.11, leafThickness: 0.3, pierThickness: 0.6 },
  /**
   * Look's ask of 2026-12-18 01:06Z: what stands at a viewing point is solid where it is drawn. A
   * relay's case (look's ask of 14:27Z, R126 (c)): the drawn box (`relayBox`, 1.4 by 0.9 m about the box
   * point, half sizes) and the two fork cabinets behind it are one solid rectangle in the relay's own
   * frame (`relayCase`, local x and z, +Z the box's front, LevelRelay.facing), its edges walls
   * `relayCaseSkin` thick, so a square walk stops at a flat face instead of sliding round a circle. A
   * platform stands at its view's first cell's middle, its local +Z toward the pen's middle (as the
   * view draws it); its legs are circles of `legRadius` at (+-x, z) for each x and z listed (a deck
   * has no leg at +x, -z), and a viewing platform's two return stairs are walls along local Z at
   * +-`stairs.x`, `stairs.width` thick (src/assets/looks/brochure/assets/platform.*.ts).
   */
  relayBox: { halfX: 0.7, halfZ: 0.45 },
  relayCase: { minX: -1.2, maxX: 1.2, minZ: -0.79, maxZ: 0.45 },
  relayCaseSkin: 0.1,
  platforms: {
    viewing: { legXs: [1.57, 5.84], legZs: [-1.64, 1.64], legRadius: 0.32, stairs: { x: 7.04, fromZ: -2.15, toZ: 1.62, width: 1.68 } },
    deck: { legXs: [1.59, 4.83], legZs: [-2.22, 2.22], legRadius: 0.39, stairs: null },
  },
  /** r74: tree trunks in a forest cell, at these fractions of the cell. */
  trunkRadius: 0.5,
  trunkSpots: [
    [0.2, 0.3],
    [0.65, 0.2],
    [0.45, 0.6],
    [0.8, 0.75],
    [0.25, 0.85],
  ] as readonly (readonly [number, number])[],
} as const

/**
 * R60: the first rifle is not at the door. A station within `darkWithinSteps` of the command center
 * (walking, at the step costs above) is dark: a refuge that saves, with no one in it and nothing in
 * its locker. The detail staffs the stations beyond, nearest first; when none lies beyond, the
 * farthest station is staffed. R74 (2026-12-17, "no park arms you at the door"): the first rifle is
 * at least `minWalkSeconds` of walking from the door, a step on the walk taking `secondsPerStep` (a
 * cell at walking pace). A staffed station nearer than that has no power until a relay comes on: the
 * relay for which the walk from the door to it, its hold (HOLDS.relaySeconds) and on to the station is
 * the shortest that is at least `minWalkSeconds` (or the longest there is); till then it is dark. One loose hunter pack (a
 * velociraptor or dilophosaurus pack) feeds on the way to the first rifle (through that relay, where
 * the station waits for one) instead of at its relay: on the middle cell of that way, along the walk,
 * among those more than DOOR.clearCells from the door (R30), so the walk to the rifle crosses a
 * hunter's ground. (Under R60 alone the careful park armed you in 13.8 s.)
 */
/**
 * The night's walk as 05 rule 12's band leaves it (src/core/frontback/band.ts holds the band's numbers,
 * BAND_05): what the generator still decides round the band's jobs and packs.
 * `earshotCells`: no compy or moved hunter pack feeds where another hunter pack is this near (the horn's 3
 * cells less the half cell a feeding pack strays and a box stands off its own).
 */
export const BAND = {
  earshotCells: 2.5,
  /**
   * R122 (2026-12-18): the first rifle's station is the one with the fewest other jobs' boxes within this many
   * metres of the walk from the lead job to it (the 8 m paving's half, the 3 m reach, and a corner cut).
   */
  firstLegClearMetres: 12,
  /**
   * R129 (5) (2026-12-18), "nobody waits on the way to the first rifle": no hunter pack feeds within its
   * warning distance (the farther of its sight in the light, HUNTER_SIGHT.litMetres, and a sprint's
   * carry, TRUCE.noise.sprint) and this many metres more of the lead's way from the door to the first
   * rifle's station, measured from the way's cell middles: a person walks anywhere on a cell's 24 m
   * (half of it), so the way's middle line is no nearer than this to where they are. Held decision 8 off only.
   */
  firstWaySlackMetres: 12,
  /** Round nine (04 section 7): a walk cell farther than this from a refuge, at a walk, gets a supplied dark refuge beside it; at most `suppliedMax`. */
  refugeSeconds: 80,
  suppliedMax: 3,
} as const

/**
 * R95(a) (2026-12-17): "The first relay is seen from where the map is picked up: within about 40 m of
 * the door, in the open on its own pad beside a walk, its red light in plain view, never under or among
 * another structure." Every relay's box stands on such a pad (look's asks of 18:20Z and 22:04Z): in a
 * corner of its cell `cornerMetres` from the cell's middle along both axes, so 3.5 m off the 8 m walk's
 * paving and clear of a viewing platform (8 m by 2.4 m each way from the middle), with nothing that
 * blocks within `clearMetres`; the corner away from the moment's pen, then toward open ground. (05 rule 12
 * deletes the lead relay seen from the map: the first job is the band's, the place nearest the door.)
 */
export const RELAY_PAD = {
  cornerMetres: 7.5,
  clearMetres: 2.5,
} as const

export const FIRST_RIFLE = {
  darkWithinSteps: 4,
  minWalkSeconds: 90,
  secondsPerStep: CELL_WORLD_METRES / PLAYER.walk,
  /** The way to the first rifle keeps to the walk: a step off it counts this many steps [J]. */
  offWalkStepCost: 10,
} as const
