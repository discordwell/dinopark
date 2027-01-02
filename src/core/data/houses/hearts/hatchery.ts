/**
 * The hatchery at night (notes/design/round-13/heart-houses.md): the three nest houses, the incubator hall, the nursery yard and the
 * silo the player bought, on their own cells. Known in the dark by the chick on the silo, a head as big as a house looking down
 * into the yard. What nobody forgets is in the sleeping hut: one crawls in to hide, and it is not empty. What is in it is small.
 *
 * Ways through that differ: a nest house's aisle, from nest to nest under lamps that still burn; under its boards, end to end,
 * where no hunter fits; the gutter along the opening in its roof, over everything. The hall between its tables, quick and lit as a
 * shop window; or behind its wall of drawers. The yard, from log to log. In the second house a mother was brought in to her nest,
 * and sleeps beside it; the keepers' hatch is in the straw behind her.
 */
import type { Part, PieceNight, Plan } from '../../../../contract/houses.ts'
import type { GivenStop } from '../../../../contract/prowl.ts'
import { bed, box, bulb, crawl, deck, door, dress, gable, ground, hay, holed, lantern, pane, post, prop, rail, redLamp, signLight, roof, stair, tube, wall, wx, wz } from '../build.ts'

const PI = Math.PI
/** A nest house's boards, over a space one creeps through; its eaves; the gutter along the opening in its roof. */
const F = 1.5
const EAVES = F + 3.2
const U = F + 3.4
/** Its walls, in its own frame (144 by 48 m, its doors toward +z), and the middles of its nests. */
const [X0, X1, Z0, Z1] = [4, 140, 8, 40]
const NESTS = [24, 47, 72, 97, 120] as const
/** Where the second house's boards begin: west of it, on the ground, what was brought in. */
const B = 37

/** One nest house; `mother`: the one whose first bay is a stall on the ground. */
function nests(mother: boolean): Plan {
  const x0 = mother ? B : X0
  const first = mother ? 1 : 0
  return {
    day: mother ? 'the nest house north of the yard, where the one that lays is brought in' : 'a nest house that comes with the hatchery: five nests down an aisle, its roof open along its length',
    parts: [
      ground(0, 0, 144, Z0, 'dirt'), ground(0, Z1, 144, 48, 'paving'), ground(0, Z0, X0, Z1, 'dirt'), ground(X1, Z0, 144, Z1, 'dirt'),
      // Under the boards: a skirt of slats with low ways in on every side (and open where the mother's stair comes down through it: its slats ran across the foot of that till 2027-01-01), the piers, and the footings of the nests.
      wx(Z0, x0, X1, 'skirt', { to: F - 0.24, thick: 0.1, open: [crawl(mother ? 48 : 26, 2.2), crawl(84, 2.2), crawl(122, 2.2)] }), wx(Z1, x0, X1, 'skirt', { to: F - 0.24, thick: 0.1, open: [...(mother ? [] : [crawl(20, 2.2)]), crawl(60, 2.2), crawl(88, 2.2), crawl(126, 2.2)] }), wz(X1, Z0, Z1, 'skirt', { to: F - 0.24, thick: 0.1, open: [crawl(33, 2.2)] }), wz(x0, Z0, Z1, 'skirt', { to: F - 0.24, thick: 0.1, open: [crawl(13, 2), ...(mother ? [crawl(24, 2.8)] : []), crawl(34, 2)] }),
      ...NESTS.slice(first).flatMap((x): Part[] => [box(x - 2.4, 22.4, x + 2.4, 25.6, F - 0.24, 'plinth'), ...[13, 19, 29, 35].map((z) => post(x + 11.4, z, 0, F - 0.24, 0.24))]),
      // The boards, two places in them where they have gone, and a slope of them down.
      ...holed(x0, Z0, X1, Z1, F, [[57.2, 33, 60, 37.6], [108.4, 9.4, 111.2, 14], ...(mother ? [[B, 22.6, B + 4, 25.4] as const] : [])]), stair(57.4, 33, 59.8, 37.6, 'n', F), stair(108.6, 9.4, 111, 14, 'n', F),
      // The walls: two wide doors and their steps in front, one behind, one at the far end; windows between.
      wx(Z1, x0, X1, 'panel', { from: F, to: EAVES, thick: 0.3, open: [...(mother ? [] : [door(40, 3.2, 'open', 2.6), pane(14, 4, 'glass'), pane(28, 4, 'broken')]), door(104, 3.2, 'open', 2.6), pane(52, 4, 'glass'), pane(66, 4, 'open'), pane(82, 4, 'glass'), pane(92, 4, 'broken'), pane(118, 4, 'glass'), pane(132, 4, 'broken')] }),
      wx(Z0, x0, X1, 'panel', { from: F, to: EAVES, thick: 0.3, open: [door(72, 1.8, 'open', 2.35), pane(56, 3, 'broken'), pane(90, 3, 'glass'), pane(126, 3, 'open')] }), wz(X1, Z0, Z1, 'panel', { from: F, to: EAVES, thick: 0.3, open: [door(24, 2.2, 'open', 2.4), pane(14, 3, 'broken'), pane(34, 3, 'glass')] }),
      ...(mother ? [] : [stair(38.2, Z1, 41.8, 44, 'n', F), wz(X0, Z0, Z1, 'panel', { from: F, to: EAVES, thick: 0.3, open: [pane(14, 3, 'broken'), pane(34, 3, 'glass')] }), dress('eggSign', X0 - 0.2, 24, -PI / 2, F + 1.7, 1.3)]), stair(102.2, Z1, 105.8, 44, 'n', F), stair(70.8, 4, 73.2, Z0, 's', F), stair(X1, 22.8, 143.8, 25.2, 'w', F), dress('eggSign', 72, Z1 + 0.2, 0, F + 1.9, 1.3),
      // Its roof, two long vaults with the sky between them, and in the sky's edge a gutter as wide as one man.
      gable(X0 - 0.8, Z0 - 0.8, X1 + 0.8, 16, EAVES, 8.8, 'x'), gable(X0 - 0.8, 32, X1 + 0.8, Z1 + 0.8, EAVES, 8.8, 'x'),
      deck(X0 + 0.3, 16.1, X1 - 0.3, 17.6, U), deck(X0 + 0.3, 30.4, X1 - 0.3, 31.9, U), deck(X0 + 0.3, 17.6, 6.9, 30.4, U), deck(137.1, 17.6, X1 - 0.3, 30.4, U),
      ...[[6.9, 34], [38, 62], [66, 90], [94, 137.1]].flatMap(([a, b]) => [rail(a!, 17.6, b!, 17.6, U)]), ...[[mother ? 6.9 : 14.6, 58], [62, 84], [88, 112], [116, 137.1]].flatMap(([a, b]) => [rail(a!, 30.4, b!, 30.4, U)]),
      ...[...NESTS.map((x) => x + 11.4), 13].flatMap((x) => [post(x, 17.3, mother && x < B ? 0 : F, U - 0.24), post(x, 30.7, mother && x < B ? 0 : F, U - 0.24), dress('beam', x, 24, 0, U + 0.5)]),
      stair(129.6, 17.9, 137.1, 19.9, 'e', U, F), rail(137.1, 19.9, 137.1, 30.4, U), ...(mother ? [rail(6.9, 17.6, 6.9, 30.4, U)] : [stair(6.9, 28.1, 14.4, 30.1, 'w', U, F), rail(6.9, 17.6, 6.9, 28.1, U)]),
      // Five nests in a row, each open on one side; what hatched here, and what did not.
      ...NESTS.slice(first).map((x, i) => prop('nest', x, 24, i % 2 === 0 ? 0 : PI, F)), dress('eggShells', 53.4, 21, 0.4, F), dress('eggShells', 78.6, 27, 1.4, F), dress('eggShells', 100, 30, 2.2, F), dress('smear', 84.6, 24, 1.5, F), dress('claws', 112, Z0 + 0.2, 0, F + 0.4),
      // Down both sides: bays of low boards, with the ways between them left open by the aisle; straw, barrows, lockers.
      ...[62, 86, 109].flatMap((x): Part[] => [wz(x, Z0 + 0.2, 14.4, 'stall', { from: F, to: F + 1.3, thick: 0.16, open: [crawl(11)] }), wz(x + 1.4, 33.6, Z1 - 0.2, 'stall', { from: F, to: F + 1.3, thick: 0.16, open: [crawl(37)] })]),
      hay(50, 9, 53.4, 11, 1, F), hay(80, 9, 84, 11.4, 2, F), hay(94, 36.6, 97, 39, 1, F), hay(121, 9, 124.4, 11, 1, F), hay(70, 36.4, 73, 39.2, 2, F), prop('cart', 66.4, 13, 0.6, F), prop('cart', 91, 34.6, 1.8, F), prop('cart', 116, 34.8, 0.2, F), prop('wardrobe', 76.4, 9, 0, F), prop('wardrobe', 78, 9, 0, F), prop('rack', 100.6, 9, 0, F), prop('rack', 128, 39, PI, F), prop('tableOver', 47.6, 34.6, 0.4, F), prop('bin', 87.8, 39, 0, F), prop('cage', 133.4, 12, 0.4, F), prop('bench', 80, 39, PI, F), prop('tableOver', 119, 14.6, 0.9, F), prop('cart', 133, 28, 0.4, F),
      ...(mother ? [] : [wz(35.6, Z0 + 0.2, 14.4, 'stall', { from: F, to: F + 1.3, thick: 0.16, open: [crawl(11)] }), hay(17, 9, 21, 11.2, 2, F), hay(24, 36.8, 28, 39.2, 1, F), prop('rack', 31.4, 9, 0, F), prop('cart', 33.4, 33, 1, F), prop('cage', 16.6, 34.6, 0.2, F), prop('tableOver', 13, 14, 1.2, F)]),
      // The first bay of the mother's house: a lobby from outside, from the aisle and from under the boards; her half door; her nest.
      ...(mother ? [
        ground(X0, Z0, 31.4, Z1, 'straw'), ground(31.4, Z0, B, Z1, 'concrete'), wx(Z1, X0, B, 'panel', { to: EAVES, thick: 0.3, open: [door(34.2, 3, 'open', 2.6), pane(16, 4, 'mesh', 2.2, 3.4)] }), wx(Z0, X0, B, 'panel', { to: EAVES, thick: 0.3, open: [pane(12, 4, 'mesh', 2.2, 3.4), door(34.2, 1.7, 'broken', 2.3)] }), wz(X0, Z0, Z1, 'panel', { to: EAVES, thick: 0.3, open: [pane(24, 5, 'mesh', 2.2, 3.4)] }), dress('eggSign', X0 - 0.2, 24, -PI / 2, F + 2.6, 1.1),
        stair(B, 22.6, B + 4, 25.4, 'e', F), rail(B, Z0 + 0.3, B, 22.6, F), rail(B, 25.4, B, Z1 - 0.3, F), rail(B + 0.2, 22.6, B + 4, 22.6, F), rail(B + 0.2, 25.4, B + 4, 25.4, F), box(32.2, 28.4, 34, 31.6, 1.3, 'crates'), prop('cart', 33.4, 15, 0.3), prop('bin', 36.2, 20.6),
        wz(31.4, 17.4, 30.6, 'stall', { to: 1.35, thick: 0.24, open: [{ at: 24, width: 1.8, from: 0, to: 1.35, fill: 'leaf' }] }), wz(31.4, Z0, 17.4, 'stall', { to: EAVES, thick: 0.24 }), wz(31.4, 30.6, Z1, 'stall', { to: EAVES, thick: 0.24, open: [pane(35, 3, 'mesh', 1.4, 2.6)] }), dress('number', 31.6, 21.4, PI / 2, 2.6),
        // The keepers' lanterns by the lobby's two doors, and on a post by the half door.
        dress('hatchSign', 32, Z1 + 0.15, 0, 1.6), dress('hatchSign', 35.8, Z0 - 0.15, PI, 1.6), dress('hatchSign', 31.75, 25.6, PI / 2, 0, 2),
        // And on its walls without a door, which way that is (R374); and one by the lid itself, across her straw.
        dress('hatchWay', X0 - 0.15, 33, -PI / 2, 1.8), dress('hatchWay', 64, Z1 + 0.15, 0, 1.9, 2), dress('hatchWay', 60, Z0 - 0.15, PI, 1.9), dress('hatchSign', 6.6, 11.4, 0.6, 0, 2),
        prop('nest', 14.4, 33.6, 2.2), hay(22, 9, 27, 11.6, 2), hay(26.8, 33, 30.4, 36, 1), box(5, 20, 6.4, 27, 1.2, 'trough'), hay(12.4, 14.6, 15.4, 16.8, 1), ...([[18, 19, 0.4], [22, 24, 1.4], [15, 24, 2.2], [24.6, 17, 3], [10, 28, 0.8], [9, 12, 2]] as const).map(([x, z, a]) => dress('strawHeap', x, z, a)),
      ] : []),
      // Round it: what was being carried in, and the beds along the guests' side.
      box(14, 1.6, 22, 4, 1.7, 'crates'), hay(50, 2, 55, 4.4, 2), box(92, 1.8, 98, 4, 1.3, 'crates'), hay(116, 2, 120, 4.4), ...bed(48, 43.4, 60, 46.6), ...bed(80, 43.4, 94, 46.6), ...bed(114, 43.4, 130, 46.6), prop('barrier', 30, 44.6, 0.2), prop('cart', 66, 44.4, 1), prop('bench', 97, 42.4), box(141.4, 30, 143.2, 36, 1.3, 'crates'),
    ],
    lamps: [...(mother ? [signLight(32, Z1 + 0.7), signLight(35.8, Z0 - 0.7), signLight(32.4, 25.6), signLight(X0 - 0.7, 33), signLight(64, Z1 + 0.7), signLight(60, Z0 - 0.7), signLight(7.3, 12.1)] : []), bulb(24, 24, F + 2.8), { ...bulb(47, 24, F + 2.8), beat: { every: 12, lit: 3, at: mother ? 0 : 5 } }, bulb(72, 24, F + 2.8, !mother), bulb(97, 24, F + 2.8, mother), { ...bulb(120, 24, F + 2.8), beat: { every: 15, lit: 9.4, at: 6 } }, redLamp(X1 - 0.3, 26.6, F + 2.6), tube(88, 36, F + 2.9, false)],
  }
}

/** The incubator hall: glass from the knee up on every side, six tables under lamps, and behind the wall of drawers the way the keepers took. */
const incubator: Plan = {
  day: 'the incubator hall: six tables of eggs under lamps, glass all round, a wall of drawers',
  parts: [
    ground(0, 0, 72, 72, 'paving'), ground(12, 10, 60, 58, 'tiles'),
    wx(58, 18, 54, 'glasshouse', { to: 4.4, open: [door(36, 3.6, 'open', 2.7), pane(26, 13, 'glass', 0.6, 3.4), pane(46.4, 13, 'broken', 0.4, 3.4)] }), wx(10, 18, 54, 'panel', { to: 4.4, open: [door(30, 1.8, 'open', 2.3), pane(44, 3, 'glass', 1.5, 2.5)] }), wz(10, 18, 50, 'glasshouse', { to: 4.4, open: [pane(26, 14, 'glass', 0.6, 3.4), pane(42, 14, 'broken', 0.4, 3.4)] }), wz(62, 18, 50, 'glasshouse', { to: 4.4, open: [pane(25, 12, 'broken', 0.4, 3.4), pane(41, 16, 'glass', 0.6, 3.4)] }),
    ...([[10, 18, 18, 10], [54, 10, 62, 18], [62, 50, 54, 58], [18, 58, 10, 50]] as const).map(([a, b, c, d], i) => wall(a, b, c, d, 'glasshouse', { to: 4.4, open: [pane(5.6, 8, i === 3 ? 'broken' : 'glass', 0.6, 3.4)] })),
    gable(9.4, 9.4, 62.6, 58.6, 4.4, 9.8, 'x', 'glasshouse'), dress('eggSign', 36, 58.3, 0, 3.6, 1.1), ...[[24, 36], [48, 36]].map(([x, z]) => post(x!, z!, 0, 4.4, 0.2)),
    ...([[23, 29], [36, 28], [49, 29], [23, 44], [36, 45.4], [49, 44]] as const).map(([x, z]) => prop('eggTable', x, z, x + z)),
    // The wall of drawers, higher than a man, a way through its middle and round both its ends; behind it the sink, the scales, the lockers.
    box(17, 18.4, 32.4, 19.6, 2.3, 'shelf'), box(38.6, 18.4, 55, 19.6, 2.3, 'shelf'), box(38, 11, 50, 12.2, 1.15, 'counter'), prop('rack', 20.6, 11.2), prop('wardrobe', 53, 12.4, 0), prop('bin', 36.6, 11.2), prop('cart', 24, 15, 0.4), prop('tableOver', 47, 15.4, 0.6), prop('bench', 14.4, 24, PI / 2), prop('tableOver', 58, 33, 1.3), prop('cart', 15, 37, 1.4), prop('sofa', 57.6, 46, -PI / 2), box(28, 51.6, 31, 53, 1.15, 'counter'), box(41, 51.6, 44, 53, 1.15, 'counter'),
    dress('eggShells', 36, 36.4, 0.4), dress('eggShells', 41, 34, 1.7), dress('smear', 34.4, 38.4, 0.8), dress('shards', 46.4, 56), dress('shards', 12, 42), dress('paper', 28, 15), dress('claws', 44, 18.3, PI, 0.4), dress('cables', 36, 26, 0.6, 3.8),
    ...bed(4, 4, 7.4, 16), ...bed(65, 40, 68.4, 56), ...bed(8, 62, 24, 65), prop('stall', 60, 64, PI), prop('table', 50, 66), prop('tableOver', 46, 62.6, 0.4), prop('bench', 30, 64, PI), prop('barrier', 40, 68, 0.3), box(22, 3, 28, 5.4, 1.7, 'crates'), hay(46, 4, 50, 6.4), box(65, 14, 68, 20, 1.3, 'crates'), prop('bin', 42, 61), box(3, 36, 5.4, 44, 1.3, 'crates'),
  ],
  lamps: [bulb(23, 29, 3.4), bulb(36, 28, 3.4, false), { ...bulb(49, 29, 3.4), beat: { every: 10, lit: 2 } }, bulb(23, 44, 3.4, false), bulb(36, 45.4, 3.4), bulb(49, 44, 3.4), tube(30, 14, 3.4, false), redLamp(36, 57.6, 3.2)],
}

/** The yard: its rail, its track, the pond, what the young played with; and the hut they slept in. */
const nursery: Plan = {
  day: 'the nursery yard: a low rail, a track, a pond a hand deep, a sleeping hut one crawls into, a ball higher than a man',
  parts: [
    ground(0, 0, 120, 96, 'dirt'), ground(52, 0, 68, 6, 'paving'), ground(52, 90, 68, 96, 'paving'),
    rail(3, 3, 52, 3, 0), rail(68, 3, 117, 3, 0), rail(3, 93, 30, 93, 0), rail(36, 93, 52, 93, 0), rail(68, 93, 117, 93, 0), rail(3, 3, 3, 40, 0), rail(3, 52, 3, 93, 0), rail(117, 3, 117, 40, 0), rail(117, 52, 117, 93, 0),
    prop('hut', 24, 22, 0.35), box(44, 44, 72, 58, 0.36, 'pool', { sight: false }), prop('ball', 86, 58), prop('ball', 14, 74), prop('log', 42, 34, 0.3), prop('log', 82, 38, -0.5), prop('log', 32, 62, 1.2), prop('log', 94, 76, 0.2), prop('log', 62, 72, -0.2), prop('log', 100, 26, 1.1),
    ...[34, 37, 40, 43].map((x) => prop('bowl', x, 84)), dress('smear', 38.6, 82, 0.3), dress('eggShells', 46, 82, 1),
    // Hedges about the track, and what was left out: straw, crates, the keepers' barrow, a gate laid flat.
    ...bed(14, 38, 26, 41), ...bed(74, 14, 88, 17), ...bed(98, 46, 101, 58), ...bed(48, 84, 56, 87), ...bed(76, 84, 88, 87), ...bed(10, 56, 13, 66), hay(34, 12, 39, 14.6, 2), hay(46, 22, 49, 26), hay(74, 27, 79, 29.4, 2), hay(108, 66, 111, 72, 2), hay(18, 86, 24, 88.4), hay(52, 62, 56, 64.4), box(108, 14, 112, 19, 1.7, 'crates'), box(104, 84, 110, 86.6, 1.3, 'crates'), box(64, 28, 68, 30.4, 1.3, 'crates'), prop('cart', 72, 66, 0.6), prop('cage', 34, 26, 0.4), prop('cage', 9, 14, 0.1), prop('tableOver', 90, 48, 0.8), prop('bench', 30, 6, 0), prop('bench', 92, 90, PI), prop('barrier', 60, 8, 0.4), prop('barrier', 57.4, 88, -0.2),
    prop('lampPost', 58, 34), prop('lampPost', 104, 60), prop('lampPost', 20, 50), dress('streamer', 84, 6, 0.1), dress('streamer', 40, 6, 0), dress('leaves', 84, 66), dress('leaves', 28, 76), dress('paper', 66, 80),
  ],
  movers: [{ what: 'young', at: { x: 23.3, z: 20.6 }, turn: 0.35 }],
  lamps: [lantern(58, 34, 4.2, false), lantern(104, 60), lantern(20, 50, 4.2, false), redLamp(24.9, 24.4, 2.2)],
}

/** The silo: a steel drum one goes into by its chute, up its ladder and in at its hatch, down through its feed floor and out. On it the chick. */
const G = 4.2
const silo: Plan = {
  day: 'the feed silo: a chute at its foot, a ladder up its side, a chick as big as a house hatching out of its top',
  parts: [
    ground(0, 0, 48, 48, 'dirt'), ground(14, 14, 34, 34, 'concrete'),
    wx(33, 20.27, 27.73, 'steel', { to: 10, open: [crawl(24, 1.7)] }), wx(15, 20.27, 27.73, 'steel', { to: 10, open: [door(24, 1.6, 'open', 2.2)] }), wz(15, 20.27, 27.73, 'steel', { to: 10 }), wz(33, 20.27, 27.73, 'steel', { to: 10, open: [{ at: 24, width: 1.8, from: G, to: G + 2.3, fill: 'open' }] }),
    ...([[20.27, 15, 15, 20.27], [27.73, 15, 33, 20.27], [33, 27.73, 27.73, 33], [20.27, 33, 15, 27.73]] as const).map(([a, b, c, d]) => wall(a, b, c, d, 'steel', { to: 10 })),
    dress('chick', 24, 24, 0.6 - PI / 2, 10, 1.15), post(10.2, 32.4, 0, 13.4, 0.14),
    ...holed(18, 18, 30, 30, G, [[19, 20, 22, 24]]), deck(30, 22.4, 33.2, 25.6, G), rail(22, 20, 22, 24, G), post(18.3, 18.3, 0, G - 0.24), post(29.7, 18.3, 0, G - 0.24), post(18.3, 29.7, 0, G - 0.24), post(29.7, 29.7, 0, G - 0.24), hay(24, 26, 28, 28.6, 1, G), box(24, 18.6, 27, 20.6, G + 1.3, 'crates', { from: G }), dress('strawHeap', 20.6, 22, 0.4), dress('strawHeap', 24, 29, 1.4), dress('strawHeap', 22, 26, 2.4, G),
    hay(26.6, 18.6, 29, 22, 2), box(18.8, 26.6, 21, 29.2, 1.3, 'crates'),
    deck(33.3, 21.8, 36.6, 26.2, G), stair(34.2, 26.2, 36.4, 35.6, 'n', G), rail(33.3, 21.8, 36.6, 21.8, G), rail(36.6, 21.8, 36.6, 26.2, G), rail(33.3, 26.2, 34.2, 26.2, G), post(36.4, 22, 0, G - 0.24), post(33.6, 26, 0, G - 0.24),
    box(8, 36, 14, 38.4, 1.7, 'crates'), box(38, 8, 42, 12, 2.3, 'skip'), hay(6, 10, 10, 13, 2), prop('cart', 18, 38, 0.5), prop('rack', 11.4, 24, PI / 2), hay(27, 38, 31, 40.4), box(20, 6, 25, 8.4, 1.3, 'crates'), prop('cart', 40.4, 30, 1.2), prop('bin', 13.4, 31), dress('smear', 24, 35.4, 0.1), dress('claws', 22, 33.2, 0, 0.4), dress('leaves', 24, 42),
  ],
  // The yard's flood lamp, left on: what it shows is the face over the silo, and it lights nobody on the ground.
  lamps: [{ ...lantern(10.2, 32.4, 14.6), reach: 0 }, bulb(24, 34.2, 3), bulb(24, 24, 3.2, false), redLamp(35, 21.9, G + 2)],
}

export const HATCHERY_PLANS = { nestHouse: nests(false), motherHouse: nests(true), incubator, nursery, silo }

const [N, S, E, W] = [0, PI, -PI / 2, PI / 2]
const stop = (x: number, z: number, wait: number, looks: readonly number[] = [], y = 0): GivenStop => ({ at: { x, z, y }, wait, looks })
const HOUSE = (plan: string): PieceNight['houses'] => [{ key: 'house', plan, at: { x: 0, z: 0 }, turn: 0 }]

/** In by one of the front doors, along the nests, out by the other, and back along the beds. */
const AISLE: PieceNight['rounds'] = [{ fit: 'small', stops: [stop(104, 46, 2.5, [N, W]), stop(104, 32, 2, [N, E, W], F), stop(84.6, 24, 3, [W, E], F), stop(59.6, 24, 3, [W, S], F), stop(66, 16.4, 0, [], F), stop(72, 10.4, 0, [], F), stop(72, 2.4, 2.5, [N, S]), stop(107, 5.6, 0), stop(142, 6, 0), stop(142, 40, 0)] }]
const DOORS: PieceNight['doors'] = [{ at: { x: 104, z: 48 }, out: { x: 0, z: 1 } }, { at: { x: 40, z: 48 }, out: { x: 0, z: 1 } }, { at: { x: 72, z: 0 }, out: { x: 0, z: -1 } }, { at: { x: 144, z: 24 }, out: { x: 1, z: 0 } }]

export const HATCHERY_NIGHTS: Readonly<Record<string, PieceNight>> = {
  nestHouse: { houses: HOUSE('nestHouse'), doors: DOORS, rounds: AISLE, cartridges: [{ at: { x: 74, z: 28 }, rounds: 2 }] },
  // R402: the one nearest the gate, for her straw is where the area's own way goes down (till 2026-12-27 it was the one east of the yard, 430 m off, and hardly anybody came to it).
  nestsA: {
    houses: HOUSE('motherHouse'), doors: DOORS, rounds: AISLE,
    stalls: [{ key: 'mother', box: { min: { x: 4.2, z: 8.2 }, max: { x: 31.2, z: 39.8 } }, gate: { x: 31.4, z: 24 }, out: { x: 1, z: 0 }, hatch: { x: 8.6, z: 12.8 }, bed: { x: 19, z: 22 }, who: 'mount' }],
  },
  incubator: {
    houses: HOUSE('incubator'),
    cartridges: [{ at: { x: 51.4, z: 14.4 }, rounds: 3 }],
    doors: [{ at: { x: 36, z: 72 }, out: { x: 0, z: 1 } }, { at: { x: 30, z: 0 }, out: { x: 0, z: -1 } }, { at: { x: 72, z: 30 }, out: { x: 1, z: 0 } }],
    rounds: [
      /** In at the front, between the tables, and behind the drawers from end to end. */
      { fit: 'small', stops: [stop(36, 63, 4, [N, E]), stop(36, 54, 0), stop(29.4, 40, 2.5, [N, W, E]), stop(15.4, 31, 0), stop(15.4, 20, 0), stop(33, 15.6, 3, [E, W]), stop(56.6, 18, 0), stop(56, 26, 2, [S, W]), stop(43, 38, 0)] },
    ],
    feeds: [{ x: 38, z: 36.6, y: 0 }],
  },
  nursery: {
    houses: HOUSE('nursery'),
    doors: [{ at: { x: 60, z: 0 }, out: { x: 0, z: -1 } }, { at: { x: 60, z: 96 }, out: { x: 0, z: 1 } }, { at: { x: 0, z: 46 }, out: { x: -1, z: 0 } }, { at: { x: 120, z: 46 }, out: { x: 1, z: 0 } }],
    mast: { x: 60, z: 18 },
    rounds: [
      /** Round the track, with a long stop before the hut. */
      { fit: 'big', stops: [stop(26, 32, 5, [N, S]), stop(54, 37, 0), stop(92, 32, 3, [E, S]), stop(94, 66, 0), stop(70, 78, 3, [N, W]), stop(34, 74, 3, [W, S]), stop(24, 52, 0)] },
      /** Along the rail, by the bowls. */
      { fit: 'small', stops: [stop(38, 88.4, 3, [N, E]), stop(66, 89, 0), stop(112, 80, 2.5, [N, W]), stop(113, 40, 0), stop(96, 9, 3, [S, W]), stop(113, 40, 0), stop(66, 91, 0)] },
    ],
  },
  silo: {
    houses: HOUSE('silo'), cartridges: [{ at: { x: 28.4, z: 24.6 }, rounds: 3 }],
    doors: [{ at: { x: 24, z: 48 }, out: { x: 0, z: 1 } }, { at: { x: 0, z: 24 }, out: { x: -1, z: 0 } }],
    rounds: [{ fit: 'small', stops: [stop(24, 44, 3, [N]), stop(5, 41, 0), stop(5, 17, 2, [E, S]), stop(15, 9.6, 0), stop(31, 10, 2.5, [S, E]), stop(44, 14, 0), stop(44, 41, 0)] }],
  },
}
