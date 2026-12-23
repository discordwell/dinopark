/**
 * Round eleven, the built world: the plans of its houses (src/contract/houses.ts). Each in its own frame, x east and z south
 * from its north-west corner unless it says so. The rules make solids of them (src/level/built.ts) and the look draws them
 * (src/assets/looks/brochure/assets/built.house.ts), so a plan is the one place a house is written down.
 */
import type { Part, Plan } from '../../../contract/houses.ts'
import { HEART_PLANS } from './hearts/index.ts'
import { H, bed, box, bulb, deck, door, dress, gable, glow, ground, hoard, lantern, legs, pane, panes, post, prop, rail, redLamp, roof, stair, tube, wall } from './build.ts'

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
    ...[4.75, 9.5, 14.25].flatMap((z) => [post(7.75, z, 0, 5.2, 0.13), post(14.25, z, 0, 5.2, 0.13)]), ...[25.1, 29.9, 34.7].flatMap((z) => [post(8.5, z, 0, 5.2, 0.13), post(13.5, z, 0, 5.2, 0.13)]),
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
    box(-2.3, 26, -1.35, 27.6, 1.2, 'crates'), box(-2.6, 43, 0.2, 44.2, 1.3, 'crates'),
    dress('reptileSign', 11, -0.2, PI, 3.7), dress('reptileSign', 11, 40.2, 0, 3.7),
    dress('shards', 6.4, 1.2), dress('shards', 1.2, 9.2), dress('shards', 20.8, 27), dress('shards', 15.6, 38.8), dress('shards', 11, 21.4),
    dress('leaves', 6.6, 12), dress('leaves', 15.4, 6), dress('leaves', 11, 16.4), dress('drip', 9, 27.6), dress('drip', 14.6, 33), dress('cables', 11, 22, 0, 4.6), dress('paper', 17, 3),
  ],
  // One lamp over the way in, outside: from the post the house is a shape on the sky, and this is its door.
  lamps: [bulb(11, -0.7, 2.75), tube(11, 2.2, 3.2), tube(11, 28, 3.6), tube(3, 22, 3.2, false), tube(19.6, 38, 3.2, false), bulb(11, 41, 3.1), bulb(0.5, 1.2, 3.1, false)],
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
    rail(34, 0, 34, 8, H.floor), rail(34, 10.6, 34, 16, H.floor), wall(34, 16, 34, 26, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.14 }), rail(0, 26, 6, 26, H.floor), wall(6, 26, 14, 26, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.14 }), rail(14, 26, 28, 26, H.floor), rail(31, 26, 34, 26, H.floor),
    stair(34, 10.6, 36.4, 17.2, 'n'), deck(34, 8, 36.4, 10.6, H.floor, 'tiles'), wall(34, 8, 36.4, 8, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.14 }), wall(36.4, 8, 36.4, 10.6, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.14 }), post(36.2, 8.2, 0, 3), post(36.2, 10.4, 0, 3),
    stair(-2.4, 10.6, 0, 17.2, 'n'), deck(-2.4, 8, 0, 10.6, H.floor, 'tiles'), rail(-2.4, 8, 0, 8, H.floor), rail(-2.4, 8, -2.4, 10.6, H.floor), post(-2.2, 8.2, 0, 3), post(-2.2, 10.4, 0, 3),
    // The terrace's bar, its planters and its tables.
    box(4, 9.6, 9.6, 10.6, H.floor + 1.2, 'counter', { from: H.floor }), box(4, 14, 9.6, 15, H.floor + 1.2, 'counter', { from: H.floor }), box(3, 9.6, 4, 15, H.floor + 1.2, 'counter', { from: H.floor }),
    ...[[3.4, 10], [9.2, 10], [3.4, 14.6], [9.2, 14.6]].map(([x, z]) => post(x!, z!, H.floor, H.floor + 2.7, 0.1)),
    roof(2.4, 9, 10.2, 15.6, H.floor + 2.9, 0.2),
    box(13, 6, 14.4, 12, H.floor + 1.25, 'planter', { from: H.floor }), box(19, 15, 25, 16.4, H.floor + 1.25, 'planter', { from: H.floor }), box(31, 11.6, 32.4, 16.4, H.floor + 1.25, 'planter', { from: H.floor }), box(24.6, 9.4, 29, 10.6, H.floor + 1.25, 'planter', { from: H.floor }),
    prop('table', 18, 4, 0, H.floor), prop('table', 24, 6, 0, H.floor), prop('tableOver', 27.6, 13, 1.1, H.floor), prop('table', 13.6, 20, 0, H.floor), prop('tableOver', 19, 21, 0.3, H.floor), prop('table', 27, 22, 0, H.floor),
    dress('foodSign', 23, -0.25, PI, H.floor + 0.1), dress('streamer', 17, 13, 0, H.floor), dress('streamer', 27, 9, 0.8, H.floor),
    dress('menu', 12.14, 12.6, PI / 2, 1.3), dress('paper', 22, 4), dress('paper', 28, 16, 0, H.floor), dress('shards', 8.4, 4), dress('pipes', 6, 3.2, 0, 2.6), dress('poster', 32, 26.1, 0, H.floor + 0.05),
  ],
  lamps: [bulb(23, 13), tube(6, 11, 2.75, false), lantern(31.6, 24, 5.4, false), bulb(6.4, 12.4, H.floor + 2.4), tube(15, 1.4, 2.8, false), bulb(30, 24.6, 2.8), bulb(24, 20, 6)],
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
  lamps: [lantern(2.5, 22, 5), lantern(2.5, 66, 5)],
}

/** The side of a raised walk from (x1, z1) to (x2, z2), along an axis: boards to cover height, a rail over each stretch of `open` (its long axis' own metres). */
function sided(x1: number, z1: number, x2: number, z2: number, open: readonly (readonly [number, number])[]): Part[] {
  const alongX = z1 === z2
  const [from, to] = alongX ? [x1, x2] : [z1, z2]
  const at = (a: number, b: number, closed: boolean): Part => {
    const [p, q] = alongX ? [[a, z1], [b, z1]] : [[x1, a], [x1, b]]
    return closed ? wall(p![0]!, p![1]!, q![0]!, q![1]!, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.12 }) : rail(p![0]!, p![1]!, q![0]!, q![1]!, H.floor)
  }
  const out: Part[] = []
  let done = from
  for (const [a, b] of open) {
    if (a > done) out.push(at(done, a, true))
    out.push(at(a, b, false))
    done = b
  }
  if (done < to) out.push(at(done, to, true))
  return out
}

/** The overwalk: from the terrace over the street and down the back lane, a floor up. Its frame is the world's from (150, 200). */
const overwalk: Plan = {
  day: 'a boardwalk, placed as a walk is, lifted a floor where it leaves a terrace',
  parts: [
    deck(8, 4, 11, 52, H.floor), deck(8, 52, 33, 55, H.floor), deck(30, 55, 33, 100, H.floor),
    // Its sides: boards most of the way, a rail where there was something to see. One leans to look, and is seen looking.
    ...sided(8, 4, 8, 55, [[4, 9], [22, 27], [40, 44]]), ...sided(11, 4, 11, 52, [[4, 7], [16, 21], [34, 38]]),
    ...sided(8, 55, 30, 55, [[16, 20]]), ...sided(11, 52, 33, 52, [[24, 28]]),
    ...sided(33, 52, 33, 100, [[60, 64], [78, 83]]), ...sided(30, 55, 30, 90, [[66, 71], [84, 90]]), rail(30, 93, 30, 100, H.floor),
    stair(30.3, 100, 32.7, 106.6, 'n'),
    ...[10, 18, 26, 34, 42, 50].flatMap((z) => [post(8.2, z, 0, 2.96, 0.17), post(10.8, z, 0, 2.96, 0.17)]),
    ...[18, 25].flatMap((x) => [post(x, 52.2, 0, 2.96, 0.17), post(x, 54.8, 0, 2.96, 0.17)]),
    ...[54, 62, 70, 78, 86, 94].flatMap((z) => [post(30.2, z, 0, 2.96, 0.17), post(32.8, z, 0, 2.96, 0.17)]),
    dress('planks', 31.5, 92, 0.2, H.floor), dress('arrowsSign', 9.5, 5, 0, H.floor, 1), dress('leaves', 9, 30, 0, H.floor), dress('leaves', 31, 64, 0, H.floor), dress('cables', 31.5, 74, PI / 2, 2.9),
  ],
  lamps: [lantern(10.4, 30, 5.6), lantern(32.5, 57, 5.6), lantern(30.4, 88, 5.6)],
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
  lamps: [tube(2.3, 5, 2.85, false), redLamp(0.9, -0.35, 2.6), redLamp(0.9, 64.35, 2.6), redLamp(0.5, 32, 2.7), tube(2.3, 48, 2.85), tube(2.3, 26, 2.85, false)],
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
    deck(-14, 17.5, 0, 20.5, H.floor), wall(-14, 17.5, 0, 17.5, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.12 }), rail(-14, 20.5, -9, 20.5, H.floor), wall(-9, 20.5, -3, 20.5, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.12 }), rail(-3, 20.5, 0, 20.5, H.floor), post(-9.4, 17.7, 0, 2.96, 0.17), post(-9.4, 20.3, 0, 2.96, 0.17), post(-4.6, 17.7, 0, 2.96, 0.17), post(-4.6, 20.3, 0, 2.96, 0.17),
    deck(0, 0, 25, 21, H.floor),
    wall(0, 0, 0, 17.5, 'panel', { from: H.floor, to: H.floor + 1.2, thick: 0.14 }), rail(0, 20.5, 0, 21, H.floor),
    rail(0, 0, 15.6, 0, H.floor), rail(19, 0, 25, 0, H.floor), rail(25, 0, 25, 21, H.floor), rail(0, 21, 2, 21, H.floor), rail(4.4, 21, 25, 21, H.floor),
    stair(2, 21, 4.4, 27.6, 'n'),
    ...legs(0.4, 0.4, 24.6, 20.6, 2.96, 6, 0.2),
    // Under it: what the keepers keep there.
    box(14.8, 2.6, 16.2, 7.6, 1.3, 'crates'), box(3, 3, 5.6, 4.6, 1.3, 'crates'), box(7.4, 12, 9, 14.6, 1.3, 'crates'), box(2.4, 13.4, 4.6, 14.6, 2, 'crates'), prop('cage', 10.6, 4, 0.2), prop('cart', 6.6, 17.6, 0.5), wall(0, 5, 0, 12, 'skirt', { to: 2.96, thick: 0.12 }), wall(0, 16, 0, 21, 'skirt', { to: 2.96, thick: 0.12 }),
    // On it: a bench, the scopes, a kiosk's back.
    prop('bench', 8, 5, 0, H.floor), prop('bench', 20, 18, PI, H.floor), box(5, 9, 6.4, 15, H.floor + 1.25, 'planter', { from: H.floor }), box(13, 13, 17, 14.4, H.floor + 1.25, 'planter', { from: H.floor }),
    dress('planks', 17.3, 0.6, 0.4, H.floor), dress('awning', 12, 17, 0, H.floor + 2.6), dress('poster', -0.1, 9, -PI / 2, H.floor + 0.05), dress('arrowsSign', 1.4, 17.2, PI / 2, H.floor, 3), dress('leaves', 18, 9, 0, H.floor), dress('staffSign', 13.6, 10, -PI / 2, 2.2),
  ],
  lamps: [lantern(12, 10, 5.8), redLamp(13.4, 10, 2.5), bulb(6, 10, 2.7), bulb(21, 7, 2.7, false)],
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

/** A kiosk, shut up for the night: its hatch in front (south), its door behind, room for one inside. Its frame's origin is its middle. */
const kiosk: Plan = {
  day: 'a kiosk on a walk square',
  parts: [
    ground(-2.2, -2, 2.2, 2, 'boards'),
    wall(-2.2, 2, 2.2, 2, 'panel', { to: 2.9, open: [pane(2.2, 3, 'open', 1.15, 2.2)] }),
    wall(-2.2, -2, 2.2, -2, 'panel', { to: 2.9, open: [door(1.2, 1.3, 'open', 2.2)] }),
    wall(-2.2, -2, -2.2, 2, 'panel', { to: 2.9 }), wall(2.2, -2, 2.2, 2, 'panel', { to: 2.9 }),
    roof(-2.6, -2.4, 2.6, 2.7, 3.14),
    box(-1.9, 1.2, 1.9, 1.75, 1.15, 'counter'), box(1.5, -1.6, 1.98, 0.8, 1.9, 'shelf'),
    dress('awning', 0, 2.5, 0, 2.2, 0.5), dress('menu', 0, 2.14, 0, 2.24, 0.6), dress('paper', 0, -0.4),
  ],
}

/** The washrooms: a door at each end, a wall between you and either. */
const washroom: Plan = {
  day: 'a washroom block: a small house on the walk',
  parts: [
    ground(0, 0, 14, 7, 'tiles'),
    wall(0, 0, 14, 0, 'panel', { open: [door(12.4, 1.6), pane(4, 1.6, 'mesh', 1.9, 2.5), pane(8, 1.6, 'broken', 1.9, 2.5)] }),
    wall(0, 7, 14, 7, 'panel', { open: [door(1.6, 1.6), pane(6, 1.6, 'mesh', 1.9, 2.5), pane(10, 1.6, 'mesh', 1.9, 2.5)] }),
    wall(0, 0, 0, 7, 'panel'), wall(14, 0, 14, 7, 'panel'),
    roof(-0.3, -0.3, 14.3, 7.3),
    wall(3.4, 2.4, 3.4, 7, 'tile'), wall(10.6, 0, 10.6, 4.6, 'tile'), wall(3.4, 3.5, 10.6, 3.5, 'tile', { open: [door(3.6, 1.6)] }),
    box(4, 0.25, 10, 0.9, 1.15, 'counter'), box(4, 5.4, 4.2, 6.9, 2, 'panel'), box(5.8, 5.4, 6, 6.9, 2, 'panel'), box(7.6, 5.4, 7.8, 6.9, 2, 'panel'), prop('bin', 13.2, 6.2), prop('cart', 12.6, 3.4, 0.6),
    dress('shards', 6, 1.6), dress('drip', 9, 2.2), dress('pipes', 7, 6.7, Math.PI, 2.5), dress('paper', 2, 3),
  ],
  lamps: [tube(7, 2, 2.85), tube(2, 5, 2.85, false)],
}

/** What stands on a stretch of open walk so it is not open: stalls, tall beds, hoardings, benches, a boat hauled out. Its frame is the world's from (168, 146). */
const riverWalk: Plan = {
  day: 'the walk\'s stalls, beds, hoardings and benches, and the arcade along the water',
  parts: [
    ground(-48, 4, 72, 20, 'paving'),
    // The arcade along the river, west of the river house.
    ground(-46, 1, 36, 5, 'boards'),
    ...[-44, -38, -32, -26, -20, -14, -8, -2, 4, 10, 16, 22, 28, 34].map((x) => post(x, 4.8, 0, 3, 0.2)),
    roof(-46, 0.6, 36, 5.4, 3.24),
    ...[[-42, -34], [-30, -22], [-18, -12], [-6, 2], [8, 14], [20, 27]].map(([a, b]) => wall(a!, 4.8, b!, 4.8, 'tile', { to: 1.2, thick: 0.3 })),
    ...[-34, -12, 15].map((x) => wall(x, 1, x, 4.7, 'tile', { to: 3, open: [door(2.5, 1.6)] })),
    ...bed(6, 8.6, 11.6, 10.6), ...bed(-16, 12.6, -10.4, 14.4), ...bed(-32, 8.6, -27, 10.6), ...bed(28.6, 12, 30.4, 18.6), ...bed(-24, 14, -22.2, 19.6), ...bed(41.4, 11, 43.2, 16.6),
    hoard(17, 11.4, 17, 18), hoard(-3, 7.4, -3, 13), hoard(-38.6, 11, -38.6, 17),
    prop('stall', 24, 9.4, 0), prop('stall', 11, 16.4, PI), prop('stall', -8, 17, 0), prop('ferry', 60, 14, 0.4), prop('cart', 40, 18.8, 0.2), prop('barrier', 66, 9, PI / 2), prop('barrier', 66, 12, PI / 2 + 0.2),
    prop('bench', -22, 3, 0), prop('bench', 18, 3, 0), prop('bin', -8, 11.6), prop('vending', 33.4, 2.2, PI / 2), prop('tableOver', 21, 17, 0.8), prop('barrier', 36, 14, 1.2),
    prop('lampPost', 20.6, 9), prop('lampPost', -20, 9.6), prop('lampPost', 62, 7),
    dress('paper', 10, 14), dress('leaves', 0, 8), dress('leaves', 44, 9), dress('poster', 17.14, 14, PI / 2, 0.5), dress('poster', 16.86, 15.4, -PI / 2, 0.5), dress('poster', -2.86, 10, PI / 2, 0.5), dress('poster', -38.46, 14, PI / 2, 0.5), dress('streamer', 26, 10),
  ],
  lamps: [lantern(20.6, 9), lantern(-20, 9.6), lantern(62, 7), tube(-40, 3, 2.9), tube(8, 3, 2.9, false), glow(34.1, 2.2)],
}

/** The ground between the food court and the back lane. Its frame is the world's from (120, 166). */
const courtYard: Plan = {
  day: 'the walk\'s paving, beds and hoardings, and the ground a carousel stands on',
  parts: [
    ground(0, 0, 66, 12, 'paving'), ground(47, 12, 66, 98, 'paving'), ground(0, 40, 47, 98, 'paving'), ground(0, 12, 7, 40, 'paving'),
    // The street east of the court, broken up along its length.
    ...bed(50, 8, 56, 10), ...bed(60.4, 13, 62.2, 19), hoard(52, 20, 58, 20), prop('stall', 53, 26, PI / 2), ...bed(57.4, 27, 63.6, 29), prop('vending', 48.2, 34, PI / 2), prop('vending', 48.2, 35.2, PI / 2), hoard(55, 36, 55, 42), ...bed(58.6, 40, 60.4, 47), ...bed(48.6, 47, 54, 49), prop('cage', 62.4, 36, 0.2), prop('stall', 62.4, 53, -PI / 2), hoard(56, 55, 62, 55), ...bed(49, 58, 50.8, 65), prop('ferry', 59.6, 62, PI / 2 + 0.1), ...bed(54.6, 69, 60.4, 71), hoard(50, 77, 55, 77), ...bed(60.6, 78, 62.4, 85), prop('cart', 56, 83, 0.7), ...bed(48, 85, 52.6, 86.8),
    // West of it and south, round the carousel.
    ...bed(2, 14, 4, 22), prop('bin', 5, 30), prop('bench', 1.6, 26, PI / 2), ...bed(1.6, 32, 6, 34), ...bed(20, 44, 26, 45.8), hoard(32, 44, 32, 51), hoard(12, 57, 12, 63), ...bed(4.6, 66, 6.4, 74), ...bed(13, 82, 19, 84), hoard(24, 80, 31, 80), ...bed(36, 77, 37.8, 84), prop('stall', 26, 90, PI),
    prop('tableOver', 26, 52, 0.4), prop('bench', 43.4, 58, PI / 2), prop('tableOver', 43, 72, 1), ...bed(41.6, 62, 45.6, 63.8), box(44, 76, 45.8, 82, 1.25, 'planter'), prop('urn', 33, 92),
    prop('lampPost', 50, 30), prop('lampPost', 57, 76), prop('lampPost', 36.6, 73),
    // The turnstiles of the south gate of this ground: three ways through a low wall.
    wall(46, 97, 50, 97, 'tile', { to: 2.4 }), prop('turnstile', 50.5, 97), prop('turnstile', 55.4, 97), wall(56, 97, 60, 97, 'tile', { to: 2.4 }),
    dress('paper', 50, 40), dress('leaves', 30, 48), dress('leaves', 58, 50), dress('streamer', 38, 50), dress('paper', 10, 70), dress('poster', 55, 20.14, 0, 0.5), dress('poster', 55.14, 39, PI / 2, 0.5), dress('poster', 59, 54.86, PI, 0.5), dress('poster', 32.14, 47.6, PI / 2, 0.5), dress('poster', 11.86, 60, -PI / 2, 0.5), dress('poster', 27.4, 80.14, 0, 0.5), dress('poster', 52.4, 76.86, PI, 0.5),
  ],
  lamps: [glow(48.9, 34), lantern(50, 30), lantern(57, 76), lantern(36.6, 73)],
}

/** The back lane's east side: the staff's clutter against the fence. Its frame is the world's from (168, 264). */
const backLane: Plan = {
  day: 'a service yard along a keeper lane',
  parts: [
    ground(4.6, 0, 24, 72, 'concrete'),
    box(17, 4, 19.4, 10, 2.6, 'container'), box(7.4, 11, 10.6, 13.4, 2, 'crates'), box(16.6, 16, 18.4, 19, 1.35, 'skip'), prop('cage', 20.4, 24, 0.1), prop('cage', 20.6, 26.4, -0.1), hoard(9.6, 21, 9.6, 27), ...bed(14, 27, 19.6, 28.8),
    box(17, 33, 23, 35.4, 2.6, 'container'), box(8.6, 41, 11.4, 43.6, 2, 'crates'), prop('cart', 15.6, 44.6, 0.8), box(19, 41, 21.4, 47, 2.6, 'container'), box(10, 50, 16, 52.4, 2.6, 'container'), hoard(18.6, 54, 18.6, 60), ...bed(7.6, 58, 9.4, 64), prop('barrier', 15, 61, 0.3), box(19.6, 64, 22.6, 66, 2, 'crates'), hoard(11, 67.6, 16.4, 67.6),
    prop('lampPost', 6.4, 36), dress('pipes', 22, 38, PI / 2, 0.2), dress('paper', 13, 22), dress('leaves', 12, 38), dress('leaves', 20, 56), dress('drip', 12, 47), dress('poster', 9.74, 24, PI / 2, 0.5), dress('poster', 13.6, 67.46, PI, 0.5), dress('arrowsSign', 17.8, 69, 0.6, 0, 2),
  ],
  lamps: [lantern(6.4, 36), lantern(20.6, 62), bulb(18.4, 11.4, 2.9)],
}

/** The ground round the great house. Its frame is the world's from (96, 336). */
const heart: Plan = {
  day: 'the zone\'s own square, its beds, kiosks and yard',
  parts: [
    ground(0, 0, 96, 18, 'paving'), ground(0, 18, 22, 50, 'paving'), ground(68, 18, 82, 88, 'paving'), ground(0, 48, 68, 88, 'concrete'),
    // North: the mast's own ring, and the ground either side of it.
    wall(30.5, 14.6, 41.5, 14.6, 'tile', { to: 1.2, open: [door(5.5, 2.4, 'open', 1.2)] }), wall(30.5, 9, 30.5, 14.6, 'tile', { to: 1.2 }), wall(41.5, 9, 41.5, 14.6, 'tile', { to: 1.2 }),
    ...bed(18, 3, 19.8, 9.6), ...bed(21, 11.4, 27, 13.2), hoard(29, 1.4, 34.6, 1.4), ...bed(50, 2, 51.8, 9), hoard(44, 14.4, 44, 8.6), ...bed(56.4, 11.6, 62.4, 13.4), hoard(61, 1.6, 61, 7), ...bed(66, 2, 67.8, 8), prop('stall', 73, 5.4, PI / 2), prop('bench', 47, 3, 0), prop('tableOver', 24.6, 3.6, 0.6),
    // West street.
    ...bed(3.4, 16.6, 5.2, 24), hoard(14.6, 22, 14.6, 28), ...bed(3, 31, 8.6, 32.8), prop('stall', 14.4, 35, PI / 2), prop('vending', 21, 37, -PI / 2), prop('vending', 21, 38.3, -PI / 2), ...bed(15.4, 43, 17.2, 49.4), hoard(3, 40, 7.4, 40),
    // East street.
    ...bed(71, 34.6, 72.8, 41), hoard(75.6, 44, 81, 44), prop('cage', 78.6, 40, 0.2), ...bed(77, 49, 78.8, 56), ...bed(83, 2, 88.6, 3.8),
    // South: the staff's yard and the way to the town's gate.
    box(49, 56.4, 57, 58.9, 2.6, 'container'), box(61, 60, 63.4, 68, 2.6, 'container'), box(50.4, 64, 52.8, 71, 2.6, 'container'), box(56, 74, 59, 76, 1.35, 'skip'), box(66, 74, 68.4, 77, 2, 'crates'), box(47, 76.4, 49.6, 79, 2, 'crates'), hoard(70, 60, 75.6, 60), box(72, 66, 78, 68.4, 2.6, 'container'), prop('ferry', 80, 77, PI / 2), prop('cart', 58, 64, 0.4), prop('cage', 82, 58, 0), prop('cage', 84, 58.2, 0.1), ...bed(85, 66, 90, 68), hoard(64, 80, 70, 80),
    ...bed(2, 65, 3.8, 72), ...bed(15.6, 63, 17.4, 69.6), ...bed(27.6, 75, 34, 77), hoard(25, 79, 25, 84), hoard(41, 75, 41, 81.6), prop('barrier', 8, 73, 0.2), prop('bench', 22.6, 74, PI / 2), prop('urn', 38, 73),
    prop('lampPost', 16, 13), prop('lampPost', 66, 16), prop('lampPost', 18.4, 53), prop('lampPost', 70, 52), prop('lampPost', 23, 77), prop('lampPost', 60, 71.6),
    dress('paper', 40, 6), dress('leaves', 16, 12), dress('leaves', 60, 8), dress('streamer', 52, 11), dress('paper', 74, 26), dress('leaves', 10, 37), dress('drip', 55, 62), dress('paper', 30, 73), dress('leaves', 14, 78), dress('poster', 32, 1.54, 0, 0.5), dress('poster', 43.86, 11.6, -PI / 2, 0.5), dress('poster', 61.14, 4.4, PI / 2, 0.5), dress('poster', 14.74, 25, PI / 2, 0.5), dress('poster', 78.4, 43.86, PI, 0.5), dress('poster', 72.8, 59.86, PI, 0.5),
  ],
  lamps: [glow(20.3, 37), lantern(16, 13), lantern(66, 16), lantern(18.4, 53), lantern(70, 52), lantern(23, 77), lantern(60, 71.6)],
}

/** A zone's wall: each plan a stretch of it, in the world's own frame. */
const zoneWall = (parts: Part[], lamps: Plan['lamps'] = []): Plan => ({ lamps, day: 'nothing: a zone\'s wall comes with its control room, as the gate to town comes with the road', parts })
const Z = { to: H.zone, thick: 0.45 }

export const PLANS: Readonly<Record<string, Plan>> = {
  ...HEART_PLANS,
  riverHouse, foodCourt, carousel, feedingWalk, overwalk, corridor, greatHouse, viewingDeck, giftShop, shed, kiosk, washroom, riverWalk, courtYard, backLane, heart,
  wallYard: zoneWall([
    wall(191, 93, 240, 93, 'zone', Z), wall(191, 93, 191, 104, 'zone', Z), wall(191, 112, 191, 120, 'zone', Z), wall(240, 93, 240, 120.4, 'zone', { ...Z, open: [door(15, 3, 'open', 2.9)] }),
    ground(191, 94, 240, 114, 'paving'), box(233, 97, 235.4, 104, 2.6, 'container'), ...bed(224, 105, 230, 107), hoard(207, 97.6, 213, 97.6), hoard(220, 95.6, 220, 101), prop('barrier', 226, 100.4, 0), prop('cart', 226, 97, 0.3), prop('bench', 200, 95.4, 0), ...bed(197.4, 111.6, 203, 113.4), prop('lampPost', 219, 104.6), prop('lampPost', 200, 100), dress('poster', 210, 97.74, 0, 0.5), dress('poster', 219.86, 98, -PI / 2, 0.5),
    dress('paper', 208, 103), dress('leaves', 230, 110), dress('poster', 224, 93.3, 0, 0.9, 1.5), dress('poster', 208, 93.3, 0, 0.9, 1.5), dress('arrowsSign', 214, 112, PI, 0, 4),
  ], [lantern(219, 104.6), lantern(200, 100, 4.2, false), bulb(238.6, 108, 3.2)]),
  wallWalk: zoneWall([
    wall(240, 143.6, 240, 168, 'zone', { ...Z, open: [door(12.4, 3, 'open', 2.9)] }), wall(120, 143.6, 120, 264, 'zone', { ...Z, open: [door(108.4, 3, 'open', 2.9)] }),
    dress('poster', 120.3, 160, PI / 2, 0.9, 1.5), dress('poster', 120.3, 206, PI / 2, 0.9, 1.5), dress('poster', 120.3, 240, PI / 2, 0.9, 1.5), dress('poster', 239.7, 150, -PI / 2, 0.9, 1.5),
  ], [bulb(238.6, 156, 3.2, false), bulb(121.4, 252, 3.2)]),
  wallLane: zoneWall([wall(192, 287.6, 192, 312.4, 'zone', { ...Z, open: [door(13.4, 3, 'open', 2.9)] }), dress('poster', 191.7, 307, -PI / 2, 0.9, 1.5)], [bulb(190.6, 301, 3.2)]),
  wallHeart: zoneWall([
    wall(96, 335.6, 96, 384.4, 'zone', Z), wall(120, 421.4, 192, 421.4, 'zone', Z), wall(192, 383.6, 192, 421.4, 'zone', { ...Z, open: [door(28.4, 3, 'open', 2.9)] }), wall(96, 418, 96, 421.4, 'zone', Z),
    dress('poster', 96.3, 352, PI / 2, 0.9, 1.5), dress('poster', 96.3, 372, PI / 2, 0.9, 1.5), dress('poster', 140, 421.1, PI, 0.9, 1.5), dress('poster', 170, 421.1, PI, 0.9, 1.5), dress('poster', 191.7, 402, -PI / 2, 0.9, 1.5),
  ], [bulb(190.6, 412, 3.2)]),
}
