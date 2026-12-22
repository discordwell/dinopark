/**
 * Round eleven, the built world: the plans of its houses (src/contract/levels.ts). Each in its own frame, x east and z south
 * from its north-west corner unless it says so. The rules make solids of them (src/level/built.ts) and the look draws them
 * (src/assets/looks/brochure/assets/built.house.ts), so a plan is the one place a house is written down.
 */
import type { Part, Plan } from '../../../contract/levels.ts'
import { H, box, bulb, deck, door, dress, gable, glow, ground, lantern, legs, pane, panes, post, prop, rail, redLamp, roof, stair, tube, wall } from './build.ts'

const PI = Math.PI
const G = 3.6

/** The river house: a glasshouse stood over the river where a bridge was, walked through from the guard's yard to the park. */
const riverHouse: Plan = {
  day: 'a glasshouse, placed on the river in a bridge\'s stead: the walk goes through it',
  parts: [
    ground(0, 0, 22, 40, 'tiles'),
    wall(0, 0, 22, 0, 'glasshouse', { to: G, open: [door(11, 3.4), pane(2.4, 2.6, 'glass', 1.15, 3.2), pane(6.4, 2.6, 'broken', 1.15, 3.2), pane(15.6, 2.6, 'glass', 1.15, 3.2), pane(19.6, 2.6, 'glass', 1.15, 3.2)] }),
    wall(0, 40, 22, 40, 'glasshouse', { to: G, open: [door(11, 3.4), pane(2.4, 2.6, 'glass', 1.15, 3.2), pane(6.4, 2.6, 'glass', 1.15, 3.2), pane(15.6, 2.6, 'broken', 1.15, 3.2), pane(19.6, 2.6, 'glass', 1.15, 3.2)] }),
    wall(0, 0, 0, 40, 'glasshouse', { to: G, open: [...panes(2.5, 12.5, 3.3, 2.6, ['glass', 'glass', 'broken'], 1.15, 3.2), door(16.6, 1.8), ...panes(23.5, 38, 3.4, 2.6, ['broken', 'glass', 'glass'], 1.15, 3.2)] }),
    wall(22, 0, 22, 40, 'glasshouse', { to: G, open: [...panes(2.5, 17, 3.4, 2.6, ['glass', 'glass'], 1.15, 3.2), ...panes(23.5, 38, 3.4, 2.6, ['glass', 'broken'], 1.15, 3.2)] }),
    gable(0, 0, 22, 40, G, 7.2, 'z', 'glasshouse'),
    ...[4.5, 9, 13.5, 25, 30, 35].flatMap((z) => [post(7.2, z, 0, 5.2, 0.13), post(14.8, z, 0, 5.2, 0.13)]),
    // The north hall: one great bed, a way round it either side.
    box(7.6, 4.6, 14.4, 14.4, 0.85, 'planter'),
    box(8.2, 5.2, 13.8, 13.8, 2.9, 'thicket', { from: 0.85 }),
    prop('bench', 2, 9, PI / 2), prop('bench', 20, 8, -PI / 2), prop('bin', 1.3, 1.6), prop('cart', 18.6, 14.6, 0.4),
    // The house's one cross wall, its doors at the sides and a broken look-through in the middle.
    wall(0, 20, 22, 20, 'tile', { to: G, open: [door(3.4, 2.2), pane(11, 5, 'broken', 1.15, 2.7), door(18.6, 2.2)] }),
    // The south hall: tall tanks in two rows, low cases between them.
    box(4.2, 23.4, 5.8, 28.6, 2.2, 'tank'), box(4.2, 31, 5.8, 36.2, 2.2, 'tank'),
    box(16.2, 23.4, 17.8, 28.6, 2.2, 'tank'), box(16.2, 31, 17.8, 36.2, 2.2, 'tank'),
    box(8.4, 24.4, 13.6, 25.8, 1.2, 'counter'), box(8.4, 29.2, 11, 30.6, 1.2, 'counter'), box(8.4, 34, 13.6, 35.4, 1.2, 'counter'),
    prop('bench', 1.1, 30, PI / 2), prop('tableOver', 12.9, 30.2, 0.5),
    // Outside, the keepers' walk along the west glass, over the water.
    ground(-2.4, 14.5, -0.1, 42, 'boards'),
    rail(-2.4, 14.5, -2.4, 31, 0), rail(-2.4, 14.5, -0.1, 14.5, 0),
    box(-2.3, 26, -1.35, 27.6, 1.2, 'crates'),
    dress('reptileSign', 11, -0.2, PI, 3.7), dress('reptileSign', 11, 40.2, 0, 3.7),
    dress('shards', 6.4, 1.2), dress('shards', 1.2, 9.2), dress('shards', 20.8, 27), dress('shards', 15.6, 38.8), dress('shards', 11, 21.4),
    dress('leaves', 6.6, 12), dress('leaves', 15.4, 6), dress('leaves', 11, 16.4), dress('drip', 9, 27.6), dress('drip', 14.6, 33), dress('cables', 11, 22, 0, 4.6), dress('paper', 17, 3),
  ],
  lamps: [tube(11, 2.2, 3.2), tube(11, 28, 3.6), tube(3, 22, 3.2, false), tube(19.6, 38, 3.2, false)],
}

/** The food court: a kitchen, a hall open on three sides, and the terrace over both. */
const foodCourt: Plan = {
  day: 'a food court with its terrace: a kiosk square grown to a house, its stairs on the walk',
  parts: [
    ground(0, 0, 34, 26, 'tiles'),
    // The kitchen, west.
    wall(0, 3, 0, 23, 'panel', { open: [door(16, 1.5)] }),
    wall(0, 3, 12, 3, 'panel', { open: [pane(3.4, 2.4, 'shut'), pane(8.4, 2.4, 'broken')] }),
    wall(0, 23, 12, 23, 'panel', { open: [pane(3, 2, 'glass'), door(8.6, 1.5)] }),
    wall(12, 3, 12, 23, 'panel', { open: [pane(6, 6, 'open', 1.15, 2.3), door(17.2, 1.5)] }),
    box(3.6, 7.4, 8.4, 9, 1.15, 'steel'), box(3.6, 12.4, 8.4, 14, 1.15, 'steel'),
    prop('rack', 0.6, 7, PI / 2), prop('rack', 0.6, 9.4, PI / 2), prop('rack', 6, 22.4, PI), prop('vending', 11.4, 16, -PI / 2),
    // The hall under the terrace: its columns and its low walls.
    ...[17, 23, 29].flatMap((x) => [post(x, 5, 0, 3, 0.24), post(x, 13, 0, 3, 0.24), post(x, 21, 0, 3, 0.24)]),
    wall(15, 9, 21, 9, 'tile', { to: 1.2 }), wall(25, 9, 31.6, 9, 'tile', { to: 1.2 }),
    wall(15, 17, 21, 17, 'tile', { to: 1.2 }), wall(25, 17, 31.6, 17, 'tile', { to: 1.2 }),
    prop('table', 19.4, 11.6), prop('table', 27, 14.4), prop('tableOver', 22.6, 14.8, 0.7), prop('tableOver', 26.4, 6, 2.2), prop('table', 18.6, 19.6), prop('table', 30.4, 19.4), prop('bin', 14, 12.4),
    // The terrace.
    deck(0, 0, 34, 26, H.floor, 'tiles'),
    wall(0, 0, 34, 0, 'panel', { from: H.floor, to: H.floor + 1.2 }),
    wall(0, 0, 0, 8, 'panel', { from: H.floor, to: H.floor + 1.2 }), wall(0, 10.6, 0, 26, 'panel', { from: H.floor, to: H.floor + 1.2 }),
    rail(34, 0, 34, 8, H.floor), rail(34, 10.6, 34, 26, H.floor), rail(0, 26, 28, 26, H.floor), rail(31, 26, 34, 26, H.floor),
    stair(34, 10.6, 36.4, 17.2, 'n'), deck(34, 8, 36.4, 10.6, H.floor, 'tiles'), rail(34, 8, 36.4, 8, H.floor), rail(36.4, 8, 36.4, 10.6, H.floor), post(36.2, 8.2, 0, 3), post(36.2, 10.4, 0, 3),
    stair(-2.4, 10.6, 0, 17.2, 'n'), deck(-2.4, 8, 0, 10.6, H.floor, 'tiles'), rail(-2.4, 8, 0, 8, H.floor), rail(-2.4, 8, -2.4, 10.6, H.floor), post(-2.2, 8.2, 0, 3), post(-2.2, 10.4, 0, 3),
    // The terrace's bar, its planters and its tables.
    box(4, 9.6, 9.6, 10.6, H.floor + 1.2, 'counter', { from: H.floor }), box(4, 14, 9.6, 15, H.floor + 1.2, 'counter', { from: H.floor }), box(3, 9.6, 4, 15, H.floor + 1.2, 'counter', { from: H.floor }),
    ...[[3.4, 10], [9.2, 10], [3.4, 14.6], [9.2, 14.6]].map(([x, z]) => post(x!, z!, H.floor, H.floor + 2.7, 0.1)),
    roof(2.4, 9, 10.2, 15.6, H.floor + 2.9, 0.2),
    box(13, 6, 14.4, 12, H.floor + 1.25, 'planter', { from: H.floor }), box(19, 15, 25, 16.4, H.floor + 1.25, 'planter', { from: H.floor }),
    prop('table', 18, 4, 0, H.floor), prop('table', 24, 6, 0, H.floor), prop('tableOver', 28.6, 11.4, 1.1, H.floor), prop('table', 13.6, 20, 0, H.floor), prop('tableOver', 19, 21, 0.3, H.floor), prop('table', 27, 22, 0, H.floor),
    dress('foodSign', 23, -0.25, PI, H.floor + 0.1), dress('streamer', 17, 13, 0, H.floor), dress('streamer', 27, 9, 0.8, H.floor),
    dress('menu', 12.14, 12.6, PI / 2, 1.3), dress('paper', 22, 4), dress('paper', 28, 16, 0, H.floor), dress('shards', 8.4, 4), dress('pipes', 6, 3.2, 0, 2.6), dress('poster', 32, 26.1, 0, H.floor + 0.05),
  ],
  lamps: [bulb(23, 13), tube(6, 11, 2.75, false), lantern(31.6, 24, 5.4, false), bulb(6.4, 12.4, H.floor + 2.4), tube(15, 1.4, 2.8, false)],
}

/** The carousel, its frame's origin at its middle: a ring of animals under a painted top. */
const mounts: Part[] = [
  ...[0, 1, 2, 4, 5].map((i) => prop('mount', 3.1 * Math.round(1000 * [0, 0.866, 0.866, 0, -0.866, -0.866][i]!) / 1000, 3.1 * [1, 0.5, -0.5, -1, -0.5, 0.5][i]!, (i * PI) / 3 + PI / 2, 0.3)),
  ...[0, 1, 2, 3, 5, 6, 7].map((i) => prop('mount', 5.2 * [0.383, 0.924, 0.924, 0.383, -0.383, -0.924, -0.924, -0.383][i]!, 5.2 * [0.924, 0.383, -0.383, -0.924, -0.924, -0.383, 0.383, 0.924][i]!, ((i + 0.5) * PI) / 4 + PI / 2, 0.3)),
]
const carousel: Plan = {
  day: 'a carousel: a round thing of its own on the walk',
  parts: [
    deck(-4, -6.6, 4, -4, 0.3, 'boards', 0.3), deck(-6.6, -4, 6.6, 4, 0.3, 'boards', 0.3), deck(-4, 4, 4, 6.6, 0.3, 'boards', 0.3),
    post(0, 0, 0.3, 4.4, 1.7),
    ...mounts,
    dress('canopy', 0, 0),
    prop('turnstile', -8.6, 1), prop('barrier', -8.8, -2.4, PI / 2), prop('barrier', -7.6, 5.4, 0.9), prop('barrier', 8.4, -3, PI / 2 - 0.2), prop('barrier', 7.6, 5.6, -0.8), prop('bin', 8.8, 0.6),
    dress('paper', 5, 8), dress('streamer', -7, -7),
  ],
  lamps: [bulb(0, 5.6, 3.7), bulb(-5, -3, 3.7, false), bulb(5, -3, 3.7, false)],
}

/** The feeding walk: a low boardwalk along the long-neck's fence, high enough under it for a crouching person and no raptor. */
const feedingWalk: Plan = {
  day: 'a feeding deck, drawn out along the pen\'s fence: the guests\' side of a pen of a tall animal',
  parts: [
    ...[[0, 40], [47, 86]].flatMap(([a, b]): Part[] => [
      deck(0, a!, 5, b!, H.low),
      stair(1.2, a! - 3, 3.8, a!, 's', H.low), stair(1.2, b!, 3.8, b! + 3, 'n', H.low),
      rail(5, a!, 5, b!, H.low), rail(0, a!, 0, b!, H.low), rail(0, a!, 1.2, a!, H.low), rail(3.8, a!, 5, a!, H.low), rail(0, b!, 1.2, b!, H.low), rail(3.8, b!, 5, b!, H.low),
      ...legs(0.2, a! + 0.2, 4.8, b! - 0.2, H.low - 0.24, 5, 0.14),
      wall(0, a!, 0, b!, 'skirt', { to: H.low - 0.24, thick: 0.1, open: [1.2, 8.4, 9.8, 17, 26, 27.4, 34.6].map((z) => ({ at: Math.min(b! - a! - 0.9, z + 1), width: 1.5, from: 0, to: H.low - 0.24, fill: 'open' as const })) }),
      wall(5, a!, 5, b!, 'skirt', { to: H.low - 0.24, thick: 0.1 }),
    ]),
    prop('bench', 4.3, 12, -PI / 2, H.low), prop('bench', 4.3, 30, -PI / 2, H.low), prop('bench', 4.3, 60, -PI / 2, H.low), prop('bin', 0.6, 20, 0, H.low),
    dress('planks', 2.4, 34, 0.3, H.low), dress('leaves', 2, 9, 0, H.low), dress('leaves', 2.5, 70, 0, H.low), dress('poster', 5.15, 20, PI / 2, H.low),
  ],
  lamps: [lantern(2.5, 22, 5), lantern(2.5, 66, 5, false)],
}

/** The overwalk: from the terrace over the street and down the back lane, a floor up. Its frame is the world's from (150, 200). */
const overwalk: Plan = {
  day: 'a boardwalk, placed as a walk is, lifted a floor where it leaves a terrace',
  parts: [
    deck(8, 4, 11, 52, H.floor), deck(8, 52, 33, 55, H.floor), deck(30, 55, 33, 100, H.floor),
    rail(8, 4, 8, 55, H.floor), rail(11, 4, 11, 24, H.floor), wall(11, 24, 11, 40, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.12 }), rail(11, 40, 11, 52, H.floor),
    rail(8, 55, 30, 55, H.floor), rail(11, 52, 33, 52, H.floor), rail(33, 52, 33, 62, H.floor), wall(33, 62, 33, 78, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.12 }), rail(33, 78, 33, 100, H.floor),
    rail(30, 55, 30, 70, H.floor), wall(30, 70, 30, 84, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.12 }), rail(30, 84, 30, 90, H.floor), rail(30, 93, 30, 100, H.floor),
    stair(30.3, 100, 32.7, 106.6, 'n'),
    ...[10, 18, 26, 34, 42, 50].flatMap((z) => [post(8.2, z, 0, 2.96, 0.17), post(10.8, z, 0, 2.96, 0.17)]),
    ...[18, 25].flatMap((x) => [post(x, 52.2, 0, 2.96, 0.17), post(x, 54.8, 0, 2.96, 0.17)]),
    ...[54, 62, 70, 78, 86, 94].flatMap((z) => [post(30.2, z, 0, 2.96, 0.17), post(32.8, z, 0, 2.96, 0.17)]),
    dress('planks', 31.5, 92, 0.2, H.floor), dress('arrowsSign', 9.5, 5, 0, H.floor), dress('leaves', 9, 30, 0, H.floor), dress('leaves', 31, 64, 0, H.floor), dress('cables', 31.5, 74, PI / 2, 2.9),
  ],
  lamps: [lantern(10.4, 36, 5.6, false), lantern(32.5, 57, 5.6), lantern(30.4, 88, 5.6, false)],
}

/** The keepers' corridor: the staff's side of a pen, its windows on the animals and on the street. */
const corridor: Plan = {
  day: 'a keeper lane, roofed: what stands behind every pen',
  parts: [
    ground(0, 0, 4.6, 64, 'concrete'),
    wall(0, 0, 0, 64, 'panel', { open: [pane(4, 3), pane(10, 3), pane(16, 3, 'broken'), pane(24, 3), door(32, 1.8), pane(40, 3), pane(47, 3, 'broken'), pane(53, 3), pane(59.4, 3)] }),
    wall(4.6, 0, 4.6, 64, 'panel', { open: [pane(6, 2, 'mesh', 1.3), pane(14, 2, 'broken', 1.15), door(23, 1.5, 'shut'), pane(28, 2, 'mesh', 1.3), pane(36, 2, 'glass', 1.3), pane(44, 2, 'broken', 1.15), door(52, 1.5), pane(59, 2, 'mesh', 1.3)] }),
    wall(0, 0, 4.6, 0, 'panel', { open: [door(2.3, 1.5)] }), wall(0, 64, 4.6, 64, 'panel', { open: [door(2.3, 1.5)] }),
    roof(-0.2, -0.2, 4.8, 64.2),
    wall(0, 20, 4.6, 20, 'tile', { thick: 0.18, open: [door(1.4, 1.5)] }), wall(0, 44, 4.6, 44, 'tile', { thick: 0.18, open: [door(3.2, 1.5)] }),
    prop('rack', 4.2, 10, -PI / 2), prop('rack', 4.2, 17.6, -PI / 2), prop('cage', 0.9, 7, 0), prop('cart', 3.4, 26, PI / 2), prop('rack', 4.2, 32, -PI / 2), prop('cage', 3.6, 39, 0.1), prop('cage', 0.9, 50, 0), prop('rack', 4.2, 47.6, -PI / 2),
    // The ceiling is down across the lane: one goes under it.
    box(0.2, 13, 4.4, 13.5, 3, 'panel', { from: 1.25 }),
    dress('staffSign', 2.3, -0.15, PI, 2.45), dress('staffSign', 2.3, 64.15, 0, 2.45), dress('pipes', 0.3, 32, PI / 2, 2.8), dress('cables', 2.6, 13, 0.3, 2.9), dress('drip', 2, 36), dress('shards', 0.9, 16), dress('shards', 3.7, 44.8), dress('paper', 2, 27), dress('leaves', 1.4, 62),
  ],
  lamps: [tube(2.3, 5, 2.85, false), redLamp(0.5, 32, 2.7), tube(2.3, 48, 2.85), tube(2.3, 26, 2.85, false)],
}

/** The great house: the bones in their hall, galleries round it, an upper room on its east side and a ledge from it over the hall. */
const greatHouse: Plan = {
  day: 'a great house: the park\'s museum, two floors at its middle, set where the zone\'s pens meet',
  parts: [
    ground(0, 0, 46, 30, 'tiles'),
    wall(0, 0, 46, 0, 'brick', { open: [pane(4, 2.4), pane(9, 2.4, 'broken'), pane(14, 2.4), door(23, 3.6), pane(32, 2.4, 'broken'), pane(37, 2.4), pane(42, 2.4)] }),
    wall(0, 30, 46, 30, 'brick', { open: [pane(4, 2.4), door(12, 2), pane(18, 2.4, 'broken'), pane(25, 2.4), pane(31, 2.4), door(38, 2)] }),
    wall(0, 0, 0, 30, 'brick', { open: [pane(5, 2.4, 'broken'), pane(12, 2.4), pane(19, 2.4), pane(26, 2.4)] }),
    wall(46, 0, 46, 30, 'brick', { open: [pane(5, 2.4), pane(12, 2.4, 'broken'), door(24, 2)] }),
    // The hall, two floors high.
    wall(13, 6, 33, 6, 'tile', { to: 6.4, open: [pane(3.6, 3.4), door(10, 4), pane(16.4, 3.4)] }),
    wall(13, 24, 33, 24, 'tile', { to: 6.4, open: [door(4, 2.4), pane(10, 4, 'broken'), door(16, 2.4)] }),
    wall(13, 6, 13, 24, 'tile', { to: 6.4, open: [pane(4, 3), door(9, 2.4), pane(14, 3)] }),
    wall(33, 6, 33, 24, 'tile', { open: [door(4.6, 2.2), pane(12, 3, 'broken')] }),
    wall(33, 6, 33, 24, 'panel', { from: H.floor, to: 6.4, open: [door(1.4, 1.6), pane(6, 2.6, 'broken'), pane(10.6, 2.6, 'open'), pane(15, 2.6)] }),
    gable(13, 6, 33, 24, 6.4, 9.2, 'x', 'glasshouse'),
    prop('skeleton', 23, 15, PI / 2),
    // The ledge over the hall, from the upper room round its north side.
    deck(13.2, 6.1, 32.9, 8.6, H.floor, 'grate'), rail(13.2, 8.6, 20, 8.6, H.floor), rail(23, 8.6, 32.9, 8.6, H.floor), post(16, 8.4, 0, 2.96, 0.12), post(30, 8.4, 0, 2.96, 0.12),
    // The west wing, and the galleries' roofs.
    wall(0, 15, 13, 15, 'tile', { open: [door(10, 2)] }),
    box(1, 3, 2.4, 11, 2.2, 'tank'), box(6, 5.4, 9.6, 7, 1.2, 'counter'), box(6, 9.6, 9.6, 11.2, 1.2, 'counter'),
    box(1, 18, 2.4, 27, 2.2, 'tank'), box(5.4, 18.4, 7, 22.4, 2.2, 'tank'), box(5.4, 25, 9, 26.6, 1.2, 'counter'),
    roof(-0.3, -0.3, 33, 6), roof(-0.3, 24, 33, 30.3), roof(-0.3, 6, 13, 24),
    prop('turnstile', 20.2, 2.4, 0), prop('turnstile', 25.8, 2.4, 0), prop('bench', 15.6, 3, 0), prop('bench', 30, 27.4, PI), prop('vending', 28.6, 0.9, 0), prop('tableOver', 17.6, 27.4, 0.4), prop('bin', 34.4, 26.6),
    box(35.6, 2, 40, 3.4, 1.2, 'counter'),
    // The east wing: the stair, and the upper room it goes to.
    wall(33, 15, 42, 15, 'tile', { open: [door(3, 2)] }),
    stair(42.8, 18.4, 45.2, 25, 'n'),
    deck(33, 0, 46, 18.4, H.floor, 'boards'), deck(33, 18.4, 42.8, 30, H.floor, 'boards'), deck(42.8, 25, 46, 30, H.floor, 'boards'),
    rail(42.8, 18.4, 42.8, 25, H.floor), rail(42.8, 25, 46, 25, H.floor),
    box(36, 17.6, 40.6, 19, 2.2, 'tank'), box(35.4, 23, 39, 24.4, 1.2, 'counter'), prop('rack', 41, 29.3, PI), prop('cage', 36, 12, 0.3), prop('rack', 41.5, 14.4, PI),
    wall(33, 0, 46, 0, 'brick', { from: H.floor, to: 6.4, open: [pane(4, 2.4), pane(9, 2.4, 'broken')] }),
    wall(46, 0, 46, 30, 'brick', { from: H.floor, to: 6.4, open: [door(9, 2), pane(15, 2.4), pane(21, 2.4, 'broken'), pane(26.6, 2.4)] }),
    wall(33, 30, 46, 30, 'brick', { from: H.floor, to: 6.4, open: [pane(4, 2.4, 'broken'), pane(9, 2.4)] }),
    wall(33, 0, 33, 6, 'brick', { from: H.floor, to: 6.4 }), wall(33, 24, 33, 30, 'brick', { from: H.floor, to: 6.4 }),
    roof(32.8, -0.2, 46.2, 30.2, 6.64),
    box(36, 11, 41, 12.4, H.floor + 1.2, 'counter', { from: H.floor }), box(36, 20.6, 37.4, 27, H.floor + 1.7, 'shelf', { from: H.floor }), prop('tableOver', 42.4, 14.6, 0.6, H.floor), prop('bench', 38, 2, 0, H.floor),
    dress('reptileSign', 23, -0.3, PI, H.floor + 0.3, 1.4), dress('poster', 8, 14.8, PI, 0.9), dress('poster', 41, 0.3, 0, H.floor + 0.6),
    dress('shards', 9, 1.2), dress('shards', 32, 1.4), dress('shards', 23, 11), dress('shards', 23, 25.2), dress('shards', 34.4, 18), dress('leaves', 1.6, 5.4), dress('leaves', 24, 10), dress('paper', 21, 27), dress('paper', 36, 7), dress('cables', 28, 15, 0.4, 6), dress('drip', 25, 20),
  ],
  lamps: [glow(28.6, 1.6), bulb(23, 15, 6), tube(8, 4, 2.85, false), tube(38, 8, 2.85, false), bulb(40, 9, 5.9), tube(12, 27.6, 2.85), tube(38, 27, 2.85, false)],
}

/** The viewing deck: out over a pen's fence, its middle over the keepers' gate; the space under it is the way in from the street. */
const viewingDeck: Plan = {
  day: 'a viewing deck, placed on a pen as any deck is, joined to the house beside it by its bridge',
  parts: [
    // The bridge from the great house, then the deck.
    deck(-14, 17.5, 0, 20.5, H.floor), rail(-14, 17.5, 0, 17.5, H.floor), rail(-14, 20.5, 0, 20.5, H.floor), post(-9.4, 17.7, 0, 2.96, 0.17), post(-9.4, 20.3, 0, 2.96, 0.17), post(-4.6, 17.7, 0, 2.96, 0.17), post(-4.6, 20.3, 0, 2.96, 0.17),
    deck(0, 0, 25, 21, H.floor),
    wall(0, 0, 0, 17.5, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.14 }), rail(0, 20.5, 0, 21, H.floor),
    rail(0, 0, 15.6, 0, H.floor), rail(19, 0, 25, 0, H.floor), rail(25, 0, 25, 21, H.floor), rail(0, 21, 2, 21, H.floor), rail(4.4, 21, 25, 21, H.floor),
    stair(2, 21, 4.4, 27.6, 'n'),
    ...legs(0.4, 0.4, 24.6, 20.6, 2.96, 6, 0.2),
    // Under it: what the keepers keep there.
    box(3, 3, 5.6, 4.6, 1.3, 'crates'), box(7.4, 12, 9, 14.6, 1.3, 'crates'), box(2.4, 13.4, 4.6, 14.6, 2, 'crates'), prop('cage', 10.6, 4, 0.2), prop('cart', 6.6, 17.6, 0.5), wall(0, 5, 0, 12, 'skirt', { to: 2.96, thick: 0.12 }), wall(0, 16, 0, 21, 'skirt', { to: 2.96, thick: 0.12 }),
    // On it: a bench, the scopes, a kiosk's back.
    prop('bench', 8, 5, 0, H.floor), prop('bench', 20, 18, PI, H.floor), box(5, 9, 6.4, 15, H.floor + 1.25, 'planter', { from: H.floor }), box(13, 13, 17, 14.4, H.floor + 1.25, 'planter', { from: H.floor }),
    dress('planks', 17.3, 0.6, 0.4, H.floor), dress('awning', 12, 17, 0, H.floor + 2.6), dress('poster', -0.1, 9, -PI / 2, H.floor + 0.05), dress('arrowsSign', 1.4, 17.2, PI / 2, H.floor), dress('leaves', 18, 9, 0, H.floor), dress('staffSign', 13.6, 10, -PI / 2, 2.2),
  ],
  lamps: [lantern(12, 10, 5.8), redLamp(13.4, 10, 2.5), lantern(1, 24, 4.4, false)],
}

/** The gift shop: two doors, a room of shelves between them. */
const giftShop: Plan = {
  day: 'a gift shop: a shop square by the gate',
  parts: [
    ground(0, 0, 18, 11, 'tiles'),
    wall(0, 0, 18, 0, 'panel', { open: [pane(4.6, 5.4, 'broken', 0.7, 2.5), door(9.6, 1.7), pane(14.4, 4.6, 'glass', 0.7, 2.5)] }),
    wall(0, 11, 18, 11, 'panel', { open: [pane(5, 3, 'glass'), door(14.6, 1.7)] }),
    wall(0, 0, 0, 11, 'panel', { open: [pane(3.6, 2.6, 'glass'), door(8.2, 1.7)] }),
    wall(18, 0, 18, 11, 'panel', { open: [pane(5, 2.4, 'shut')] }),
    roof(-0.4, -0.4, 18.4, 11.4),
    box(2.6, 3.4, 7.8, 4.4, 1.8, 'shelf'), box(2.6, 6.8, 7.8, 7.8, 1.8, 'shelf'), box(11, 3, 12, 7, 1.8, 'shelf'), box(14, 2.6, 17.4, 3.8, 1.2, 'counter'), prop('tableOver', 9.6, 8.6, 1.2), prop('bin', 17.2, 10.2),
    dress('shopSign', 9.6, -0.5, PI, H.floor), dress('awning', 9, -1.1, PI, 2.7), dress('shards', 4.6, 1), dress('paper', 9.4, 5.4), dress('leaves', 15, 9),
  ],
  lamps: [tube(9, 5.4, 2.85), tube(15, 9, 2.85, false)],
}

/** The keepers' shed at a pen's gate: a window on the pen, the gate in its back wall. */
const shed: Plan = {
  day: 'a keeper\'s yard, roofed: what every pen of a hunting animal has at its gate',
  parts: [
    ground(0, 0, 9, 13, 'concrete'),
    wall(0, 0, 0, 13, 'panel', { open: [pane(3, 3, 'mesh'), door(7, 1.8), pane(10.8, 2.6, 'broken')] }),
    wall(9, 0, 9, 13, 'panel', { open: [door(3.4, 1.6), pane(9, 2.4, 'broken')] }),
    wall(0, 0, 9, 0, 'panel', { open: [pane(5, 2.4, 'mesh')] }), wall(0, 13, 9, 13, 'panel', { open: [door(5.6, 1.6)] }),
    roof(-0.2, -0.2, 9.2, 13.2),
    prop('cage', 6.6, 6.6, 0), prop('cage', 6.6, 9, 0.1), prop('rack', 2.4, 0.5, 0), prop('cart', 3, 11.6, 0.2), box(3.6, 4.4, 5, 7.8, 1.2, 'steel'),
    dress('staffSign', 9.15, 3.4, PI / 2, 2.45), dress('pipes', 4, 0.3, 0, 2.7), dress('shards', 1, 10.6), dress('paper', 5.6, 2),
  ],
  lamps: [redLamp(0.5, 7, 2.7), tube(6, 10, 2.85, false)],
}

/** What stands on a stretch of open walk so it is not open: stalls, planters, benches, a boat hauled out. Its frame is the world's from (168, 146). */
const riverWalk: Plan = {
  day: 'the walk\'s stalls, planters and benches, and the arcade along the water',
  parts: [
    ground(-48, 4, 72, 20, 'paving'),
    // The arcade along the river, west of the river house.
    ground(-46, 1, 36, 5, 'boards'),
    ...[-44, -38, -32, -26, -20, -14, -8, -2, 4, 10, 16, 22, 28, 34].map((x) => post(x, 4.8, 0, 3, 0.2)),
    roof(-46, 0.6, 36, 5.4, 3.24),
    ...[[-42, -34], [-30, -22], [-18, -12], [-6, 2], [8, 14], [20, 27]].map(([a, b]) => wall(a!, 4.8, b!, 4.8, 'tile', { to: 1.2, thick: 0.3 })),
    prop('stall', 26, 13.4, 0), prop('stall', 14, 12, PI), prop('stall', -4, 14.6, 0), box(4, 9.4, 9, 11.2, 1.25, 'planter'), box(-16, 12.6, -10.4, 14.4, 1.25, 'planter'), box(-32, 9.4, -27, 11.2, 1.25, 'planter'),
    prop('ferry', 58, 14, 0.4), prop('stall', 48, 18.6, PI), prop('cart', 40, 18.8, 0.2), prop('barrier', 66, 9, PI / 2), prop('barrier', 66, 12, PI / 2 + 0.2),
    prop('bench', -22, 3, 0), prop('bench', 18, 3, 0), prop('bin', -8, 11.6), prop('vending', 33.4, 2.2, PI / 2), prop('tableOver', 21, 17, 0.8),
    prop('lampPost', 20, 9.6), prop('lampPost', -20, 9.6), prop('lampPost', 62, 7),
    dress('paper', 10, 16), dress('leaves', 0, 8), dress('leaves', 44, 9), dress('poster', 2, 5, PI, 1.4), dress('poster', -26, 5, PI, 1.4), dress('streamer', 26, 10),
  ],
  lamps: [lantern(20, 9.6), lantern(-20, 9.6, 4.2, false), lantern(62, 7), tube(-40, 3, 2.9), tube(8, 3, 2.9, false), glow(34.1, 2.2)],
}

/** The ground between the food court and the back lane. Its frame is the world's from (120, 166). */
const courtYard: Plan = {
  day: 'the walk\'s paving, planters and play ground',
  parts: [
    ground(0, 0, 66, 12, 'paving'), ground(47, 12, 66, 98, 'paving'), ground(0, 40, 47, 98, 'paving'), ground(0, 12, 7, 40, 'paving'),
    // The street east of the court, broken up along its length.
    box(52, 20, 54, 27, 1.25, 'planter'), prop('stall', 58, 14, PI / 2), box(56, 34, 62, 35.8, 1.25, 'planter'), prop('stall', 52.6, 44, -PI / 2), prop('cage', 62, 46, 0.2), box(54, 54, 55.8, 60, 1.25, 'planter'), prop('ferry', 60.6, 66, PI / 2 + 0.1), prop('vending', 48.2, 34, PI / 2), prop('vending', 48.2, 35.2, PI / 2),
    // West of it and south, round the carousel.
    box(2, 18, 4, 24, 1.25, 'planter'), prop('bin', 5, 30), prop('bench', 2, 34, PI / 2), box(6, 44, 12, 45.8, 1.25, 'planter'), box(20, 43, 26, 44.8, 1.25, 'planter'), prop('stall', 8, 56, PI / 2), prop('stall', 8, 78, PI / 2), box(16, 84, 22, 85.8, 1.25, 'planter'), box(32, 86, 38, 87.8, 1.25, 'planter'),
    prop('tableOver', 27, 52, 0.4), prop('bench', 40, 60, PI / 2), prop('tableOver', 43, 72, 1), box(44, 76, 45.8, 82, 1.25, 'planter'), prop('urn', 14, 90), prop('urn', 27, 92), prop('stall', 46, 91, 0),
    prop('lampPost', 50, 30), prop('lampPost', 57, 76), prop('lampPost', 14, 50), prop('lampPost', 24, 93),
    // The turnstiles of the south gate of this ground: three ways through a low wall.
    wall(46, 97, 50, 97, 'tile', { to: 1.2 }), prop('turnstile', 51.4, 97), prop('turnstile', 54.2, 97), wall(55.6, 97, 60, 97, 'tile', { to: 1.2 }),
    dress('paper', 50, 40), dress('leaves', 30, 48), dress('leaves', 58, 50), dress('streamer', 36, 50), dress('paper', 12, 70), dress('poster', 58, 97.2, 0, 0.1),
  ],
  lamps: [glow(48.9, 34), lantern(50, 30, 4.2, false), lantern(57, 76), lantern(14, 50, 4.2, false), lantern(24, 93, 4.2, false)],
}

/** The back lane's east side: the staff's clutter against the fence. Its frame is the world's from (168, 264). */
const backLane: Plan = {
  day: 'a service yard along a keeper lane',
  parts: [
    ground(4.6, 0, 24, 72, 'concrete'),
    box(17, 4, 19.4, 10, 2.6, 'container'), box(8, 12, 10.4, 14, 1.3, 'crates'), box(16.6, 16, 18.4, 19, 1.35, 'skip'), prop('cage', 20.4, 24, 0.1), prop('cage', 20.6, 26.4, -0.1), box(8.4, 27, 9.8, 31, 1.25, 'planter'),
    box(17, 33, 23, 35.4, 2.6, 'container'), box(9.4, 41, 11.4, 43, 1.3, 'crates'), prop('cart', 16, 44, 0.8), box(19, 49, 21, 52, 1.35, 'skip'), box(8.6, 55, 10, 59, 1.25, 'planter'), prop('barrier', 15, 60, 0.3), prop('barrier', 18, 60.6, -0.2), box(19.6, 64, 22.6, 66, 1.3, 'crates'),
    prop('lampPost', 6.4, 36), dress('pipes', 22, 40, PI / 2, 0.2), dress('paper', 13, 22), dress('leaves', 12, 38), dress('cables', 20, 56, 0, 0.1), dress('drip', 12, 48),
  ],
  lamps: [lantern(6.4, 36), lantern(20.6, 62, 4.2, false)],
}

/** The ground round the great house. Its frame is the world's from (96, 336). */
const heart: Plan = {
  day: 'the zone\'s own square, its planters, stalls and yard',
  parts: [
    ground(0, 0, 96, 18, 'paving'), ground(0, 18, 22, 50, 'paving'), ground(68, 18, 82, 88, 'paving'), ground(0, 48, 68, 88, 'concrete'),
    // North: the mast's own ring, and the ground either side of it.
    wall(30.5, 14.6, 41.5, 14.6, 'tile', { to: 1.2, open: [door(5.5, 2.4, 'open', 1.2)] }), wall(30.5, 9, 30.5, 14.6, 'tile', { to: 1.2 }), wall(41.5, 9, 41.5, 14.6, 'tile', { to: 1.2 }),
    box(8, 5, 14, 6.8, 1.25, 'planter'), box(20, 9.6, 26, 11.4, 1.25, 'planter'), box(47, 4, 48.8, 10, 1.25, 'planter'), prop('stall', 55, 5, 0), box(58, 11, 64, 12.8, 1.25, 'planter'), prop('urn', 69, 5), prop('stall', 72.6, 12, PI / 2), prop('bench', 52, 13.6, 0), prop('tableOver', 27, 3.6, 0.6), prop('barrier', 4, 11, 0.2),
    // West street.
    box(4, 22, 5.8, 28, 1.25, 'planter'), prop('stall', 13, 25, PI / 2), prop('urn', 9, 33), prop('vending', 21, 37, -PI / 2), prop('vending', 21, 38.3, -PI / 2), box(4, 39, 5.8, 44, 1.25, 'planter'), prop('stall', 13.6, 43, PI / 2),
    // East street.
    prop('stall', 71.6, 32, PI / 2), box(75, 40, 80, 41.8, 1.25, 'planter'), prop('cage', 71, 47, 0.2), prop('bench', 76, 47, PI),
    // South: the staff's yard and the way to the town's gate.
    box(50, 56, 58, 58.5, 2.6, 'container'), box(62, 62, 64.5, 70, 2.6, 'container'), box(52, 66, 55, 68, 1.35, 'skip'), box(56.6, 74, 59.6, 76, 1.35, 'skip'), box(66, 78, 68, 80, 1.3, 'crates'), box(47, 75, 49, 77, 1.3, 'crates'), prop('ferry', 80, 70, PI / 2), prop('cart', 59, 64, 0.4), prop('cage', 70, 74, 0), prop('cage', 72, 74.2, 0.1), prop('barrier', 45, 66, PI / 2), prop('barrier', 45.4, 69, PI / 2 + 0.3),
    box(2, 66, 3.8, 72, 1.25, 'planter'), box(18, 74, 19.8, 80, 1.25, 'planter'), prop('barrier', 8, 74, 0.2), prop('barrier', 16, 73.4, -0.3), prop('bench', 22.6, 76, PI / 2), prop('urn', 34, 78), box(28, 80, 36, 81.6, 1.25, 'planter'),
    prop('lampPost', 16, 16), prop('lampPost', 66, 16), prop('lampPost', 18, 48), prop('lampPost', 70, 52), prop('lampPost', 24, 72), prop('lampPost', 60, 72),
    dress('paper', 40, 6), dress('leaves', 16, 12), dress('leaves', 60, 8), dress('streamer', 50, 10), dress('paper', 74, 26), dress('leaves', 10, 40), dress('drip', 60, 60), dress('paper', 30, 66), dress('leaves', 14, 78),
  ],
  lamps: [glow(20.3, 37), lantern(16, 16, 4.2, false), lantern(66, 16), lantern(18, 48), lantern(70, 52, 4.2, false), lantern(24, 72), lantern(60, 72, 4.2, false)],
}

/** A zone's wall: each plan a stretch of it, in the world's own frame. */
const zoneWall = (parts: Part[]): Plan => ({ day: 'nothing: a zone\'s wall comes with its control room, as the gate to town comes with the road', parts })
const Z = { to: H.zone, thick: 0.45 }

export const PLANS: Readonly<Record<string, Plan>> = {
  riverHouse, foodCourt, carousel, feedingWalk, overwalk, corridor, greatHouse, viewingDeck, giftShop, shed, riverWalk, courtYard, backLane, heart,
  wallYard: zoneWall([
    wall(191, 93, 240, 93, 'zone', Z), wall(191, 93, 191, 104, 'zone', Z), wall(191, 112, 191, 120, 'zone', Z), wall(240, 93, 240, 120.4, 'zone', Z),
    ground(191, 94, 240, 114, 'paving'), box(231, 98, 233.4, 104, 2.6, 'container'), box(222, 106, 226, 107.8, 1.25, 'planter'), prop('barrier', 212, 100, 0.3), prop('barrier', 215, 100.4, 0), prop('cart', 226, 97, 0.3), prop('bench', 203, 95.4, 0), box(198, 112, 203, 113.4, 1.25, 'planter'), prop('lampPost', 220, 104),
    dress('paper', 208, 103), dress('leaves', 230, 110), dress('poster', 224, 93.3, 0, 0.9, 1.5), dress('poster', 208, 93.3, 0, 0.9, 1.5), dress('arrowsSign', 214, 112, PI, 0),
  ]),
  wallWalk: zoneWall([
    wall(240, 143.6, 240, 168, 'zone', Z), wall(120, 143.6, 120, 264, 'zone', Z),
    dress('poster', 120.3, 160, PI / 2, 0.9, 1.5), dress('poster', 120.3, 206, PI / 2, 0.9, 1.5), dress('poster', 120.3, 240, PI / 2, 0.9, 1.5), dress('poster', 239.7, 156, -PI / 2, 0.9, 1.5),
  ]),
  wallLane: zoneWall([wall(192, 287.6, 192, 312.4, 'zone', Z), dress('poster', 191.7, 300, -PI / 2, 0.9, 1.5)]),
  wallHeart: zoneWall([
    wall(96, 335.6, 96, 384.4, 'zone', Z), wall(120, 421.4, 192, 421.4, 'zone', Z), wall(192, 383.6, 192, 421.4, 'zone', Z), wall(96, 418, 96, 421.4, 'zone', Z),
    dress('poster', 96.3, 352, PI / 2, 0.9, 1.5), dress('poster', 96.3, 372, PI / 2, 0.9, 1.5), dress('poster', 140, 421.1, PI, 0.9, 1.5), dress('poster', 170, 421.1, PI, 0.9, 1.5), dress('poster', 191.7, 402, -PI / 2, 0.9, 1.5),
  ]),
}
