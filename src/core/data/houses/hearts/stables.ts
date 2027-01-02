/**
 * The stables at night (notes/design/round-13/heart-houses.md): the two barns, the riding yard and the treat store the player bought,
 * on their own cells. Known in the dark by two long steep roofs over an open yard, and an arch at each end of its rail. What
 * nobody forgets is behind the last half door of the second barn: one of the player's own animals, brought in for the night,
 * breathing. The keepers' hatch is in the straw beside it.
 *
 * Ways through that differ: the aisle (quick, seen down its whole length); the stalls, one into the next by the holes low in
 * their boards (slow, and no hunter fits); the lofts and the hay bridge between them (over everything, and one of the pairs goes
 * there too); the yard, along the trough and the bales.
 */
import type { Part, PieceNight, Plan, PlanLamp } from '../../../../contract/houses.ts'
import type { GivenStop } from '../../../../contract/prowl.ts'
import { bulb, box, cloth, crawl, deck, door, dress, gable, ground, half, hay, high, holed, lantern, pane, post, prop, rail, redLamp, signLight, stair, tube, wall, wx, wz } from '../build.ts'

const PI = Math.PI
/** The loft's floor, and the eaves and the ridge over it. */
const LOFT = 3.4
const EAVES = 6.6
const RIDGE = 12
/** The barns' outer walls, in each barn's own frame (72 by 48 m, the yard at z 48), and the aisle between their stalls. */
const [X0, X1, Z0, Z1] = [3, 69, 6, 36]
const [A0, A1] = [18.5, 23.5]
const P = 2.3

/**
 * 590 (playtest day-6, 2026-12-27: both barns "dark as a sack", a minute lost, its screen turned up, "black boards in black", and out by the creak of the hoist): a lantern on a nail inside each door that leads on, low under its lintel, so
 * that from the aisle and over a stall's front there is always one to go to. It lights its door and not the barn (`tools/play/barnLamps.ts` counts the floor that sees none, `tools/look/barns.ts` measures the picture).
 */
const byDoor = (x: number, z: number): PlanLamp => ({ at: { x, z }, y: 2.6, kind: 'nail', reach: 2.4, on: true })

/** A stall's front on the aisle: boards to a crouching person's cover, a post at each end, and its half door, `shut` or gone. */
const front = (z: number, x0: number, x1: number, gap: 'shut' | 'gone' = 'shut'): Part[] => [
  wx(z, x0, x1, 'stall', { to: 1.3, thick: 0.16, ...(gap === 'gone' ? { open: [door((x0 + x1) / 2, 2.2, 'open', 1.3)] } : {}) }),
  post(x0, z, 0, LOFT - 0.24, 0.17), post(x1, z, 0, LOFT - 0.24, 0.17), dress('halfDoor', (x0 + x1) / 2, z, gap === 'gone' ? 1.9 : 0, 0),
]
/** The boards between two stalls, a hole kicked low in them. */
const between = (x: number, z0: number, z1: number, hole: number): Part => wz(x, z0, z1, 'stall', { to: P, thick: 0.16, open: [crawl(hole)] })

/** The first barn: stalls either side of an aisle, a loft over both sides, two bridges over the aisle, a passage to the yard in its middle. */
const barnA: Plan = {
  day: 'the first of the two barns that come with the stables: stalls, and a hay loft over them',
  parts: [
    ground(0, 0, 72, 6, 'dirt'), ground(0, 36, 72, 48, 'dirt'), ground(0, 6, 3, 36, 'dirt'), ground(69, 6, 72, 36, 'dirt'),
    ground(X0, Z0, X1, A0, 'straw'), ground(X0, A1, X1, Z1, 'straw'), ground(X0, A0, X1, A1, 'concrete'),
    // Its walls: a great door at each end of the aisle, one in the middle of the yard's side, and one of the arches by it with its half door shut.
    wz(X0, Z0, Z1, 'barn', { to: EAVES, open: [door(21, 4, 'open', 3)] }), wz(X1, Z0, Z1, 'barn', { to: EAVES, open: [door(21, 4, 'open', 3), high(12, 2, LOFT, EAVES - 0.8)] }),
    wx(Z0, X0, X1, 'barn', { to: EAVES, open: [pane(8, 2, 'broken', 1.3, 2.5), pane(28, 2, 'open', 1.3, 2.5), door(38, 1.6, 'broken', 2.2), pane(58, 2, 'glass', 1.3, 2.5)] }),
    wx(Z1, X0, X1, 'barn', { to: EAVES, open: [half(18, 4), door(36, 5, 'open', 3), half(54, 4), pane(8, 1.6, 'broken', 1.3, 2.4), pane(64, 1.6, 'open', 1.3, 2.4), ...[14, 28, 44, 60].map((x) => high(x, 2, LOFT + 1.15, LOFT + 2.4))] }),
    gable(X0 - 0.8, Z0 - 1, X1 + 0.8, Z1 + 1, EAVES, RIDGE, 'x'), dress('vane', 20, 21, 0, RIDGE - 0.6),
    // North of the aisle, six stalls; the holes in their boards are the quiet way.
    ...front(A0, 3, 13, 'gone'), ...front(A0, 13, 23), ...front(A0, 23, 33, 'gone'), ...front(A0, 33, 43), ...front(A0, 43, 56), ...front(A0, 56, 69, 'gone'),
    between(13, Z0, A0, 8.6), between(23, Z0, A0, 15.6), between(33, Z0, A0, 8.4), between(43, Z0, A0, 15.2), between(56, Z0, A0, 9),
    // South of it, two and two, the passage between them.
    ...front(A1, 3, 13), ...front(A1, 13, 23, 'gone'), ...front(A1, 23, 33), ...front(A1, 39, 49), ...front(A1, 49, 59, 'gone'), ...front(A1, 59, 69, 'gone'),
    between(13, A1, Z1, 33), between(23, A1, Z1, 26.6), wz(33, A1, Z1, 'stall', { to: LOFT - 0.24, thick: 0.16, open: [door(33.4, 1.4, 'open', 2.2)] }), wz(39, A1, Z1, 'stall', { to: LOFT - 0.24, thick: 0.16, open: [crawl(27)] }), between(49, A1, Z1, 33.4), between(59, A1, Z1, 26.4),
    // The loft: over both sides, two bridges, and the holes the hay goes down by.
    ...holed(X0, Z0, X1, A0, LOFT, [[3, 8.2, 5.6, 15], [16.6, 11, 19, 13.2], [47, 9, 49.4, 11.4]]),
    ...holed(X0, A1, X1, Z1, LOFT, [[26, 29, 28.4, 31.2], [62, 27.4, 64.6, 33.8]]),
    deck(8, A0, 11.4, A1, LOFT), deck(45, A0, 48, A1, LOFT),
    stair(3.2, 8.2, 5.5, 15, 'n', LOFT), stair(62.2, 27.4, 64.4, 33.8, 'n', LOFT),
    rail(5.6, 8.2, 5.6, 15, LOFT), rail(3.2, 15, 5.6, 15, LOFT),
    rail(62, 27.4, 62, 33.8, LOFT), rail(64.6, 27.4, 64.6, 33.8, LOFT), rail(62, 33.8, 64.6, 33.8, LOFT),
    ...([[3, 8], [11.4, 21], [25, 45], [48, 60], [64, 69]] as const).map(([a, b]) => rail(a, A0, b, A0, LOFT)),
    ...([[3, 8], [11.4, 30], [34, 45], [48, 56], [60, 69]] as const).map(([a, b]) => rail(a, A1, b, A1, LOFT)),
    wall(8, A0, 8, A1, 'stall', { from: LOFT, to: LOFT + 1.2, thick: 0.12 }), rail(11.4, A0, 11.4, A1, LOFT), rail(45, A0, 45, A1, LOFT), wall(48, A0, 48, A1, 'stall', { from: LOFT, to: LOFT + 1.2, thick: 0.12 }),
    // What the loft holds: bales in stacks, and a way between them.
    hay(9, 6.4, 14, 9, 2, LOFT), hay(21, 12.6, 26, 15, 2, LOFT), hay(30, 6.4, 38, 8.8, 3, LOFT), hay(34, 13.4, 36.4, 17.6, 1, LOFT), hay(41, 11, 44, 13.4, 2, LOFT), hay(53, 6.4, 58, 11, 2, LOFT), hay(60, 14, 66, 16, 1, LOFT),
    hay(5, 27, 9, 29.4, 2, LOFT), hay(14, 31, 22, 33.4, 2, LOFT), hay(31, 25.6, 33.4, 30, 1, LOFT), hay(38, 32, 46, 35.4, 3, LOFT), hay(50, 26, 53, 31, 2, LOFT), hay(55, 32.4, 59, 35, 1, LOFT),
    // What the stalls and the aisle hold.
    box(4, 6.4, 8, 7.6, 1.1, 'trough'), box(24, 6.4, 29, 7.6, 1.1, 'trough'), box(44, 6.4, 50, 7.6, 1.1, 'trough'), box(40, 34.4, 46, 35.6, 1.1, 'trough'), box(5, 34.4, 10, 35.6, 1.1, 'trough'),
    hay(26, 15.4, 29, 17.8), hay(9.6, 30, 12.6, 31.8), hay(65, 7, 68.4, 9.6, 2), hay(50, 24.4, 53, 26.2), prop('cart', 31, 20, 0.3), prop('saddleBig', 16, 20, PI / 2), prop('bin', 24.6, 22.8), prop('bin', 25.5, 22.9), prop('cart', 55, 22.4, 1.2), hay(40, 18.9, 42.6, 20.2), prop('cage', 60, 21.8, 0.1),
    dress('strawHeap', 9, 12, 0.4), dress('strawHeap', 18, 12, 1), dress('strawHeap', 28, 11, 2), dress('strawHeap', 47.6, 13, 0.4), dress('strawHeap', 62, 11, 1.6), dress('strawHeap', 18, 29, 0.2), dress('strawHeap', 54, 30, 2.4), dress('strawHeap', 36, 22, 1),
    dress('bridles', 33.12, 29, PI / 2, 1.5), dress('harness', 20, A0 - 0.2, PI, 1.2), dress('harness', 63.6, A1 + 0.2, 0, 1.2), dress('claws', 47, A0 + 0.12, 0, 0.4), dress('claws', 3.14, 25.6, PI / 2, 0.6), dress('smear', 52.5, 20.4, 1.2), dress('leaves', 36, 40), dress('cables', 36, 21, 0.4, 3),
    dress('beam', 36, 21, PI / 2, EAVES - 0.4), dress('beam', 14, 21, PI / 2, EAVES - 0.4), dress('beam', 58, 21, PI / 2, EAVES - 0.4),
    // Before it: the bales by the door, a water butt, the grooms' bench.
    hay(20, 38.4, 25, 41, 2), hay(25.6, 40, 28, 43), hay(44, 39, 47.6, 41.4, 2), prop('urn', 31.6, 38), prop('bench', 12, 37, 0), hay(60, 40.6, 65, 42.8), prop('cart', 8, 42, 0.8), hay(20, 1.4, 26, 3.6, 2), hay(48, 2, 51, 4.6),
  ],
  lamps: [byDoor(4.2, 21), byDoor(67.8, 21), byDoor(38, 7.2), bulb(36, 29.6, 2.75), bulb(36, 37.1, 3.4), { ...bulb(12, 21, 2.9), beat: { every: 11, lit: 7.6 } }, { ...tube(57, 21, 3), beat: { every: 9, lit: 5.2, at: 4 } }, lantern(70.6, 21, 3.6), redLamp(3.4, 23.8, 2.6)],
}

/** The second barn: the saddles and the grooms at one end, the big stall at the other, open to its roof. */
const barnB: Plan = {
  day: 'the second barn: the saddles, and a stall for the largest of them',
  parts: [
    ground(0, 0, 72, 6, 'dirt'), ground(0, 36, 72, 48, 'dirt'), ground(0, 6, 3, 36, 'dirt'), ground(69, 6, 72, 36, 'dirt'),
    ground(X0, Z0, 27, A0, 'boards'), ground(27, Z0, 45, A0, 'straw'), ground(45, Z0, X1, 25, 'straw'), ground(X0, A1, 27, Z1, 'boards'), ground(27, 25, X1, Z1, 'straw'), ground(27, A1, 45, 25, 'concrete'), ground(X0, A0, 45, A1, 'concrete'),
    wz(X0, Z0, Z1, 'barn', { to: EAVES, open: [door(21, 4, 'open', 3), high(12, 2, LOFT, EAVES - 0.8)] }), wz(X1, Z0, Z1, 'barn', { to: EAVES, open: [pane(10, 1.6, 'mesh', 2, 3), pane(20, 1.6, 'broken', 2, 3), door(31, 3, 'open', 3)] }),
    wx(Z0, X0, X1, 'barn', { to: EAVES, open: [pane(9, 2, 'broken', 1.3, 2.4), pane(20, 2, 'glass', 1.3, 2.4), door(33, 1.6, 'broken', 2.2), pane(57, 2.4, 'mesh', 2.2, 3.2)] }),
    wx(Z1, X0, X1, 'barn', { to: EAVES, open: [pane(9, 2, 'glass', 1.3, 2.4), door(21, 1.6, 'open', 2.3), door(36, 5, 'open', 3), half(54, 4), ...[12, 30, 46, 62].map((x) => high(x, 2, LOFT + 1.15, LOFT + 2.4))] }),
    gable(X0 - 0.8, Z0 - 1, X1 + 0.8, Z1 + 1, EAVES, RIDGE, 'x'), dress('vane', 16, 21, 0.4, RIDGE - 0.6), dress('vane', 57, 21, 2.6, RIDGE - 0.6, 1.4),
    // The hay bridge from the first barn's loft.
    deck(-3, 10.6, X0, 13.4, LOFT), wall(-3, 10.6, X0, 10.6, 'stall', { from: LOFT, to: LOFT + 1.2, thick: 0.12 }), rail(-3, 13.4, X0, 13.4, LOFT), post(0, 10.8, 0, LOFT - 0.24), post(0, 13.2, 0, LOFT - 0.24),
    // The tack room: rows of saddles as large as a man is tall, and bridles from its rails.
    wx(A0, X0, 27, 'stall', { to: LOFT - 0.24, thick: 0.18, open: [door(7, 1.8, 'open', 2.3), pane(16, 3, 'open', 1.3, 2.3)] }), wz(27, Z0, A0, 'stall', { to: LOFT - 0.24, thick: 0.18, open: [crawl(8), door(16.4, 1.6, 'open', 2.3)] }),
    prop('saddleBig', 7.6, 9.4, 0), prop('saddleBig', 11.4, 9.4, 0), prop('saddleBig', 15.2, 9.4, 0), prop('saddleBig', 19, 9.4, 0), prop('saddleBig', 11.4, 14.4, PI), prop('saddleBig', 15.2, 14.4, PI), prop('saddleBig', 19, 14.4, PI), prop('saddleBig', 22.8, 14.4, PI), prop('rack', 25.6, 10.6, -PI / 2),
    ...[6, 9.6, 13.2, 16.8, 20.4, 24].map((x) => dress('bridles', x, Z0 + 0.16, 0, 1.5)), dress('harness', 22.6, 11.8, 0, 1.4), dress('harness', 9, 12, PI / 2, 1.4), cloth(4, 12.2, 9, 12.5, 2.2, 0.35),
    // The grooms' room: bunks, a stove still warm, boots.
    wx(A1, X0, 27, 'stall', { to: LOFT - 0.24, thick: 0.18, open: [door(21, 1.6, 'open', 2.3), pane(12, 2.4, 'broken', 1.3, 2.3)] }), wz(27, A1, Z1, 'stall', { to: LOFT - 0.24, thick: 0.18, open: [crawl(30.4)] }),
    box(4, 32.6, 6.2, 35.6, 1.5, 'bed'), box(8, 32.6, 10.2, 35.6, 1.5, 'bed'), box(12, 32.6, 14.2, 35.6, 1.5, 'bed'), box(4, 24.6, 7, 26.6, 0.55, 'bed'), prop('stove', 15.4, 25, 0), prop('table', 11, 28.8), prop('wardrobe', 25.8, 27, -PI / 2), prop('wardrobe', 25.8, 33.6, -PI / 2), prop('tableOver', 18.6, 30.6, 0.6), dress('paper', 10, 31), dress('rug', 11, 28.8, 0.1),
    // The wash stall and the way round, south of the big one.
    ...front(A0, 27, 36, 'gone'), ...front(A0, 36, 45), between(36, Z0, A0, 8.8), box(37, 6.4, 43, 7.6, 1.1, 'trough'), hay(28, 7, 31, 9.4),
    wz(45, 25, 30, 'stall', { to: P, thick: 0.16 }), hay(48, 31.4, 52, 34, 2), hay(58, 26, 62.4, 28.4), prop('cart', 43, 28, 0.6), prop('rack', 44, 34.6, PI), prop('bin', 28.4, 34.8), hay(64, 33, 68, 35.4),
    // The big stall. Its front on the aisle is boards to a man's chest and its half door; its other walls go up to the loft, and nothing is over it but the roof.
    wz(45, Z0, 25, 'stall', { to: 1.35, thick: 0.24, open: [{ at: 21, width: 1.8, from: 0, to: 1.35, fill: 'leaf' }] }), post(45, 18.6, 0, EAVES, 0.24), post(45, 23.4, 0, EAVES, 0.24),
    wz(45, Z0, 18.4, 'stall', { from: 1.35, to: LOFT, thick: 0.2, open: [{ at: 11, width: 3, from: 0.05, to: 1, fill: 'open' }] }),
    wx(25, 45, X1, 'stall', { to: LOFT, thick: 0.24, open: [{ at: 61, width: 2.2, from: 1.4, to: 2.2, fill: 'mesh' }] }),
    box(47, 6.4, 54, 7.8, 1.3, 'trough'), hay(65.6, 16, 68.6, 19, 1), dress('strawHeap', 52, 14, 0.4), dress('strawHeap', 56, 16.4, 1.4), dress('strawHeap', 59, 13, 2.2), dress('strawHeap', 50, 19, 3), dress('claws', 46.4, 24.86, PI, 0.4), dress('harness', 58, 24.7, PI, 1.6), dress('number', 45.2, 18.9, PI / 2, 2.6),
    // The loft, up to its edge over the big stall.
    ...holed(X0, Z0, 45, A0, LOFT, [[33.4, 9, 35.6, 11.2]]), ...holed(X0, A1, 45, Z1, LOFT, [[38, 26.8, 40.6, 33.2]]), deck(24, A0, 27, A1, LOFT), deck(45, 25.2, X1, Z1, LOFT),
    stair(38.2, 26.8, 40.4, 33.2, 'n', LOFT), rail(38, 26.8, 38, 33.2, LOFT), rail(40.6, 26.8, 40.6, 33.2, LOFT), rail(38, 33.2, 40.6, 33.2, LOFT),
    ...([[3, 12], [16, 24], [27, 36], [40, 45]] as const).map(([a, b]) => rail(a, A0, b, A0, LOFT)), ...([[3, 9], [13, 24], [27, 34]] as const).map(([a, b]) => rail(a, A1, b, A1, LOFT)),
    rail(24, A0, 24, A1, LOFT), rail(27, A0, 27, A1, LOFT), rail(45, Z0, 45, 13, LOFT), wall(45, 16, 45, A0, 'stall', { from: LOFT, to: LOFT + 1.2, thick: 0.12 }), wall(45, 25.1, 56, 25.1, 'stall', { from: LOFT, to: LOFT + 1.2, thick: 0.12 }), rail(56, 25.1, X1, 25.1, LOFT), rail(45, A1, 45, 25.1, LOFT),
    hay(6, 14.4, 10, 17, 2, LOFT), hay(14, 6.4, 22, 8.8, 3, LOFT), hay(29, 12.8, 32, 17, 2, LOFT), hay(38, 6.6, 41, 9, 1, LOFT), hay(40.4, 13, 43.4, 15.4, 2, LOFT), hay(6, 26, 12, 28.4, 2, LOFT), hay(18, 31, 24, 35, 3, LOFT), hay(29, 25, 32, 28, 1, LOFT), hay(48, 31, 55, 35.4, 2, LOFT), hay(60, 27.6, 63, 30, 1, LOFT), hay(64.6, 32, 68.6, 35.4, 2, LOFT),
    dress('beam', 14, 21, PI / 2, EAVES - 0.4), dress('beam', 36, 21, PI / 2, EAVES - 0.4), dress('beam', 57, 15, PI / 2, EAVES - 0.4), dress('strawHeap', 32, 30, 0.4), dress('strawHeap', 40, 12, 2), dress('smear', 42, 21.6, 0.2), dress('leaves', 36, 39),
    // The keepers' lanterns: this barn has their hatch in it and the other has none; and one by the half door it lies behind.
    dress('hatchSign', 31.4, Z0 - 0.12, PI, 1.6), dress('hatchSign', 39.4, Z1 + 0.12, 0, 1.6), dress('hatchSign', X1 + 0.12, 28.6, PI / 2, 1.6), dress('hatchSign', 44.76, 23.4, -PI / 2, 1.6),
    // And one by the lid itself, twenty metres in from that door across a dark stall (R374; far-6, 2094 to 2123: 35 seconds of looking).
    dress('hatchSign', 66.6, 8.8, -0.7, 0, 2),
    hay(24, 39, 29, 41.4, 2), hay(43, 38, 45.4, 42), prop('saddleBig', 60, 38, PI), hay(64, 40, 69, 42.4, 1), prop('bench', 12, 37, 0), prop('cart', 50, 41, 0.4), hay(56, 1.4, 62, 3.6, 2), hay(28, 2, 31, 4.6),
  ],
  // One bulb at the far end of the aisle, before the half door: from the first barn it is a long dark way with that at its end.
  lamps: [byDoor(4.2, 21), byDoor(67.8, 31), byDoor(33, 7.2), signLight(31.4, Z0 - 0.7), signLight(39.4, Z1 + 0.7), signLight(X1 + 0.7, 28.6), signLight(44.3, 23.4), signLight(65.9, 9.4), bulb(41.6, 21, 2.9), { ...bulb(36, 37.1, 3.4), beat: { every: 14, lit: 10.8, at: 3 } }, /* over the trestles; dead till 2026-12-24 (far-4, 93 and 114: "too dark to read") */ { ...tube(12, 13, 2.95), beat: { every: 10, lit: 6.6, at: 2 } }, bulb(15.6, 28, 2.6), redLamp(27.3, 23.8, 2.6)],
}

/** The riding yard: a rail round sand, an arch at either end of its open side, the trough down its middle. */
const rideYard: Plan = {
  day: 'the riding yard: its rail, its two arches, the trough, the steps riders mount by',
  parts: [
    ground(0, 0, 144, 72, 'dirt'),
    rail(2, 4, 2, 28, 0), rail(2, 36, 2, 70, 0), rail(142, 28, 142, 70, 0), rail(142, 0, 142, 16, 0),
    rail(2, 70, 26, 70, 0), rail(46, 70, 98, 70, 0), rail(118, 70, 142, 70, 0),
    dress('horns', 36, 70.2, 0, 5.7, 1.5), dress('horns', 108, 70.2, 0, 5.7, 1.5), post(28, 70, 0, 5.2, 0.3), post(44, 70, 0, 5.2, 0.3), post(100, 70, 0, 5.2, 0.3), post(116, 70, 0, 5.2, 0.3),
    box(27.4, 69.7, 44.6, 70.3, 5.8, 'wing', { from: 4.6 }), box(99.4, 69.7, 116.6, 70.3, 5.8, 'wing', { from: 4.6 }),
    // The trough, long and high as the animals that drink at it: the middle of the yard is crossed along it.
    box(60, 31, 71, 34, 1.25, 'trough'), box(74, 31, 86, 34, 1.25, 'trough'), prop('pump', 72.5, 30.4),
    // The steps they are mounted by, a man's height and a half: up them one sees the yard, and under them one is out of it.
    ...([34, 106] as const).flatMap((x): Part[] => [stair(x, 48, x + 3, 53.4, 'n', 2.6), deck(x, 43.6, x + 3, 48, 2.6), rail(x, 43.6, x + 3, 43.6, 2.6), rail(x, 43.6, x, 48, 2.6), wz(x, 43.6, 53, 'skirt', { to: 1.2, thick: 0.1 }), post(x + 0.2, 43.8, 0, 2.36), post(x + 2.8, 43.8, 0, 2.36), post(x + 2.8, 47.8, 0, 2.36)]),
    // Bales set out for the riders to go round.
    hay(12, 10, 17, 13, 2), hay(17.6, 9, 20, 13), hay(122, 8, 128, 11, 2), hay(128.6, 9.4, 131, 14), hay(48, 14, 50.4, 20), hay(94, 15, 96.4, 21), hay(20, 34, 26, 36.4), hay(48, 42, 50.4, 48, 2), hay(60, 50, 66, 52.4), hay(80, 54, 82.4, 60, 2), hay(92, 42, 98, 44.4), hay(120, 36, 122.4, 42, 2), hay(128, 54, 134, 56.4), hay(14, 54, 16.4, 60, 2), hay(48, 62, 54, 64.4), hay(8, 22, 10.4, 27, 2), hay(110, 24, 116, 26.4), hay(130, 26, 132.4, 32),
    prop('barrier', 40, 26, 0.2), prop('barrier', 42.6, 26.6, 0.2), prop('barrier', 102, 33, -0.3), prop('barrier', 104.6, 32.2, -0.3), prop('saddleBig', 66, 36.4, 0.4), prop('saddleBig', 137, 24, PI / 2), prop('cart', 30, 62, 0.5), prop('urn', 24, 66), prop('urn', 120, 66), prop('barrier', 72, 64, 0), prop('barrier', 74.6, 64.4, 0.2),
    prop('lampPost', 72, 12.4), prop('lampPost', 24, 48), prop('lampPost', 134, 44), dress('streamer', 36, 66, 0), dress('streamer', 108, 66, 0.2), dress('leaves', 60, 60), dress('leaves', 130, 20), dress('smear', 88, 38, 0.6), dress('smear', 84.6, 42, 1), dress('paper', 108, 58), dress('poster', 10.5, 13.1, 0, 0.4),
  ],
  lamps: [lantern(72, 12.4), lantern(24, 48, 4.2, false), lantern(134, 44)],
}

/** The treat store: a small house with its counter to the yard and a treat as long as a man over its roof. */
const treats: Plan = {
  day: 'the treat store that comes with the stables',
  parts: [
    ground(0, 0, 48, 48, 'dirt'), ground(6, 32, 42, 42, 'paving'), ground(8, 8, 40, 32, 'boards'),
    wx(8, 8, 40, 'panel', { open: [pane(14, 2, 'mesh', 1.3, 2.4), door(22, 1.6), pane(34, 2, 'broken', 1.2, 2.4)] }), wz(8, 8, 32, 'panel', { open: [door(26, 1.6, 'open'), pane(14, 2.4, 'glass')] }), wz(40, 8, 32, 'panel', { open: [pane(26, 3, 'broken'), door(13, 1.6)] }),
    wx(32, 8, 40, 'panel', { open: [door(12, 1.8), pane(26, 16, 'open', 1.15, 2.5)] }), box(18, 31, 34, 31.8, 1.15, 'counter'),
    gable(7, 7, 41, 34.6, 3.2, 6.4, 'x'), dress('awning', 26, 33.4, 0, 2.6, 1.6), dress('treat', 24, 20, 0, 6.4),
    wx(20, 8, 40, 'tile', { open: [door(12, 1.7), door(36, 1.7), pane(24, 3, 'broken')] }), wz(24, 8, 20, 'tile', { open: [door(17.4, 1.6)] }),
    box(14, 23.4, 21, 24.4, 1.8, 'shelf'), box(14, 27, 21, 28, 1.8, 'shelf'), box(25.6, 23.4, 33, 24.4, 1.8, 'shelf'), prop('tableOver', 36, 28, 0.8), prop('bin', 9.2, 30.8), prop('rack', 10.4, 9, 0), prop('rack', 13, 9, 0), box(9, 14.6, 12.4, 17.6, 2, 'crates'), box(17, 10.4, 20, 12.4, 1.3, 'crates'), box(27, 12.6, 32, 14, 2.1, 'crates'), prop('rack', 38.6, 17, -PI / 2), box(34.6, 8.6, 37, 10.6, 1.3, 'crates'),
    dress('shards', 34, 9.4), dress('paper', 20, 22), dress('paper', 28, 26), dress('smear', 16, 15, 0.4), dress('claws', 23.8, 12, -PI / 2, 0.4), dress('menu', 14, 32.16, 0, 1.4, 0.7),
    prop('table', 12, 38), prop('table', 35, 39.4), prop('tableOver', 22, 40.4, 0.5), hay(40, 38, 45, 40.4, 2), box(2, 34, 4.4, 40, 1.3, 'crates'), prop('bench', 30, 44, PI), hay(3, 4, 8, 6.4), prop('barrier', 44, 20, PI / 2), box(42, 10, 45, 13, 2, 'crates'),
  ],
  lamps: [bulb(26, 28, 2.8), tube(16, 14, 2.9, false), bulb(12, 33, 2.8, false)],
}

export const STABLES_PLANS = { barnA, barnB, rideYard, treats }

const [N, S, E, W] = [0, PI, -PI / 2, PI / 2]
const stop = (x: number, z: number, wait: number, looks: readonly number[] = [], y = 0): GivenStop => ({ at: { x, z, y }, wait, looks })

/** Each piece's night, by the piece's key among the heart's (data/areas.ts HEART). */
export const STABLES_NIGHTS: Readonly<Record<string, PieceNight>> = {
  barnA: {
    houses: [{ key: 'house', plan: 'barnA', at: { x: 0, z: 0 }, turn: 0 }],
    doors: [{ at: { x: 0, z: 21 }, out: { x: -1, z: 0 } }, { at: { x: 38, z: 0 }, out: { x: 0, z: -1 } }],
    rounds: [
      /** Raptors down the aisle and out by the middle, along the bales and in again at the end. */
      { fit: 'small', stops: [stop(8, 21, 3, [E, S]), stop(30, 21, 0), stop(36, 30, 2.5, [E, W]), stop(36, 42, 4, [S, W, E]), stop(16, 45, 0), stop(-2, 44, 2, [N, W]), stop(-1, 21, 0)] },
    ],
  },
  barnB: {
    houses: [{ key: 'house', plan: 'barnB', at: { x: 0, z: 0 }, turn: 0 }],
    cartridges: [{ at: { x: 24.6, z: 30.4 }, rounds: 3 }],
    doors: [{ at: { x: 33, z: 0 }, out: { x: 0, z: -1 } }, { at: { x: 72, z: 31 }, out: { x: 1, z: 0 } }],
    rounds: [
      /** Raptors that go up: along the aisle toward the breathing and no nearer, up to the loft, over the hay bridge, over the first barn's aisle, and down there. */
      { fit: 'small', stops: [stop(20, 21, 0), stop(38, 21.4, 4, [E, S]), stop(39.3, 34.4, 0), stop(35, 31, 2, [N, W], LOFT), stop(24.6, 27, 0, [], LOFT), stop(6, 12, 3, [E, S], LOFT), stop(-12, 12.4, 0, [], LOFT), stop(-25.4, 17, 0, [], LOFT), stop(-25.4, 25.4, 3, [S, E, W], LOFT), stop(-12, 26, 0, [], LOFT), stop(-8.7, 34.9, 0), stop(-7, 21, 2.5, [W, E]), stop(1.5, 21, 0)] },
    ],
    stalls: [{ key: 'stall', box: { min: { x: 45.2, z: 6.2 }, max: { x: 68.8, z: 24.8 } }, gate: { x: 45, z: 21 }, out: { x: -1, z: 0 }, hatch: { x: 64.4, z: 10.4 }, bed: { x: 55.4, z: 14 }, who: 'mount' }],
  },
  rideYard: {
    houses: [{ key: 'house', plan: 'rideYard', at: { x: 0, z: 0 }, turn: 0 }],
    doors: [{ at: { x: 0, z: 32 }, out: { x: -1, z: 0 } }, { at: { x: 36, z: 72 }, out: { x: 0, z: 1 } }, { at: { x: 108, z: 72 }, out: { x: 0, z: 1 } }],
    mast: { x: 72, z: 20 },
    rounds: [
      /** Out in the yard, by the trough and both arches. */
      { fit: 'big', stops: [stop(72, 28, 5, [S, N, E]), stop(100, 38, 0), stop(108, 62, 4, [S, W]), stop(88, 50, 0), stop(72, 58, 3, [N, W, E]), stop(36, 62, 4, [S, E]), stop(30, 40, 0), stop(44, 30, 0)] },
    ],
  },
  treats: {
    houses: [{ key: 'house', plan: 'treats', at: { x: 0, z: 0 }, turn: 0 }],
    doors: [{ at: { x: 22, z: 0 }, out: { x: 0, z: -1 } }, { at: { x: 48, z: 26 }, out: { x: 1, z: 0 } }],
    rounds: [
      /** Round the store and through it, to the yard's end and back. */
      { fit: 'small', stops: [stop(26, 36, 3, [S, W]), stop(12, 34.6, 0), stop(12, 26, 0), stop(23, 26, 3, [N, E, W]), stop(12, 21.6, 0), stop(14, 13.4, 0), stop(22, 6, 3, [N, E]), stop(44.6, 5, 0), stop(43.6, 30, 2.5, [E, S]), stop(42, 44, 0)] },
    ],
    feeds: [{ x: 31, z: 17, y: 0 }],
  },
}
