/**
 * The open range at night (docs/design/round-13/heart-houses.md): the lodge, the jeep yard and the gun room the player bought, on
 * their own cells. Known in the dark by one steep black roof with horns on it, and by the only light that still shines
 * straight: a jeep's, left on. What nobody forgets hangs on the lodge's walls at the height of a face, row by row, eyes of
 * glass, with a window between each two; and something looks in at the windows.
 *
 * Ways through that differ: the front steps and the hall (quick, lit by what is left of the fire); under the whole house, on
 * hands and knees between its piers, with what walks on the boards heard and seen through them; the gallery and the terrace on the
 * roof, over it. Past the yard: through the beam, or round behind the shed; and the gun room, whose shutter stands a crawl
 * high, so that whoever lies inside sees what goes by from the claws to the knee.
 */
import type { Part, PieceNight, Plan } from '../../../../contract/houses.ts'
import type { GivenStop } from '../../../../contract/prowl.ts'
import { box, bulb, cloth, crawl, deck, door, dress, gable, glow, ground, high, holed, lantern, pane, post, prop, rail, redLamp, signLight, roof, stair, tube, wall, wx, wz } from '../build.ts'

const PI = Math.PI
/** The lodge's floor, on its stone foot; the gallery's; the eaves and the ridge. */
const F = 1.5
const G = F + 3.4
const EAVES = 8.2
const RIDGE = 15.4

/** Over the lodge's floor: an opening's heights told from the floor and not from the ground (its walls stand from the floor up, so they are). */
const heads = (z: number, turn: number, xs: readonly (readonly [number, 'headBig' | 'headSmall' | 'headHorns'])[]): Part[] => xs.map(([x, what]) => dress(what, x, z, turn, F + 1.6))
const headsZ = (x: number, turn: number, zs: readonly (readonly [number, 'headBig' | 'headSmall' | 'headHorns'])[], base = F + 1.6): Part[] => zs.map(([z, what]) => dress(what, x, z, turn, base))

const lodge: Plan = {
  day: 'the lodge that comes with the open range: a timber hall on a stone foot, a porch along its front, horns over its door',
  parts: [
    ground(0, 0, 72, 72, 'dirt'), ground(30, 58, 42, 72, 'paving'),
    // The stone foot, open here and there to who goes on hands and knees; its piers; the hearth's own footing.
    wx(10, 8, 43, 'stone', { to: F - 0.24, thick: 0.5, open: [crawl(26, 2), crawl(37, 2)] }), wz(8, 10, 57, 'stone', { to: F - 0.24, thick: 0.5, open: [crawl(20, 2), crawl(42, 2)] }), wz(64, 10, 57, 'stone', { to: F - 0.24, thick: 0.5, open: [crawl(31, 2), crawl(50, 2)] }),
    wx(57, 8, 32, 'skirt', { to: F - 0.24, thick: 0.1, open: [crawl(14, 2.4), crawl(27, 2)] }), wx(57, 40, 64, 'skirt', { to: F - 0.24, thick: 0.1, open: [crawl(52, 2.4)] }),
    wx(30, 8, 30, 'stone', { to: F - 0.24, thick: 0.5, open: [crawl(13, 2.2), crawl(25, 2.2)] }), wx(30, 42, 64, 'stone', { to: F - 0.24, thick: 0.5, open: [crawl(48, 2.2), crawl(60, 2.2)] }), wz(36, 36, 50, 'stone', { to: F - 0.24, thick: 0.5, open: [crawl(43, 2.4)] }), wz(22, 14, 26, 'stone', { to: F - 0.24, thick: 0.5 }), wx(44, 12, 24, 'stone', { to: F - 0.24, thick: 0.5 }), wx(44, 46, 58, 'stone', { to: F - 0.24, thick: 0.5 }),
    box(32, 18, 40, 23, F - 0.24, 'plinth'),
    ...[14, 20, 26, 32, 40, 46, 52, 58].flatMap((x) => [16, 35, 40, 53].filter((z) => z !== 16 || x < 42).map((z) => post(x, z, 0, F - 0.24, 0.24))),
    // The floor, a hole in it where the boards have gone, a slope of them down; and the porch, one floor with it.
    ...holed(8, 10, 64, 57, F, [[25, 32, 28, 36.4], [59.6, 24.6, 62.4, 28.2], [43, 10, 64, 22]]), stair(25.2, 32, 27.8, 36.4, 'n', F), stair(59.8, 24.6, 62.2, 28.2, 'n', F),
    // The front steps, and the porch's own at its end.
    stair(31, 57, 41, 61, 'n', F), stair(4.4, 51.4, 8, 54.6, 'e', F), stair(64, 51.4, 67.6, 54.6, 'w', F),
    rail(8, 57, 31, 57, F), rail(41, 57, 64, 57, F), rail(8, 50, 8, 51.4, F), rail(8, 54.6, 8, 57, F), rail(64, 50, 64, 51.4, F), rail(64, 54.6, 64, 57, F),
    ...[9, 18, 27, 45, 54, 63].map((x) => post(x, 56.6, F, 4.9, 0.24)), box(8, 50, 64, 57.6, 5.2, 'wing', { from: 4.9 }),
    // The hall's front wall: its door, and a window on the porch between each two heads.
    wx(50, 8, 64, 'log', { from: F, to: EAVES, thick: 0.4, open: [door(36, 3.4, 'open', 2.9), ...[11, 17, 24, 30, 42, 48, 60].map((x) => pane(x, 1.8, x === 24 || x === 48 ? 'broken' : x === 42 ? 'open' : 'glass', 0.95, 2.2))] }),
    // North, west and east.
    wx(10, 8, 64, 'log', { from: F, to: EAVES, thick: 0.4, open: [pane(13, 1.8, 'glass', 0.95, 2.2), door(28, 1.6, 'open', 2.3), pane(35, 2, 'broken', 0.95, 2.2)] }), stair(26.8, 6.4, 29.2, 10, 's', F),
    wz(8, 10, 50, 'log', { from: F, to: G, thick: 0.4, open: [pane(16, 1.8, 'broken', 0.95, 2.2), pane(24, 1.8, 'glass', 0.95, 2.2), door(33, 1.6, 'open', 2.3), pane(42, 2.4, 'broken', 0.95, 2.2)] }), stair(4.4, 31.8, 8, 34.2, 'e', F),
    wz(64, 10, 50, 'log', { from: F, to: EAVES, thick: 0.4, open: [pane(28, 1.8, 'glass', 0.95, 2.2), pane(36, 1.8, 'broken', 0.95, 2.2), pane(44, 1.8, 'glass', 0.95, 2.2)] }),
    // The hall: two floors high, a gallery round three sides, the hearth in the middle of its north wall.
    wx(22, 20, 52, 'log', { from: F, to: EAVES, thick: 0.3, open: [door(23, 1.7, 'open', 2.3), door(49, 1.7, 'open', 2.3), high(27, 1.8, G - F, G - F + 2.3), high(45, 1.8, G - F, G - F + 2.3)] }),
    wz(20, 10, 50, 'log', { from: F, to: EAVES, thick: 0.3, open: [door(14, 1.5, 'open', 2.3), door(26, 1.7, 'open', 2.3), door(47, 1.7, 'open', 2.3), high(38, 1.8, G - F, G - F + 2.3)] }), wz(52, 22, 50, 'log', { from: F, to: EAVES, thick: 0.3, open: [door(26, 1.7, 'open', 2.3), door(46, 1.7, 'open', 2.3), high(33, 1.8, G - F, G - F + 2.3)] }),
    box(32, 20.4, 40, 23.4, EAVES + 3, 'hearth', { from: F }),
    ...holed(20, 22, 52, 50, G, [[23.4, 25.4, 48.6, 46.6], [23.4, 46.6, 48.6, 50]], 'boards'), rail(23.4, 25.4, 48.6, 25.4, G), rail(23.4, 25.4, 23.4, 50, G), rail(48.6, 25.4, 48.6, 50, G),
    ...[[23.6, 25.6], [30, 25.6], [42, 25.6], [48.4, 25.6], [23.6, 37], [48.4, 37], [23.6, 46.6], [48.4, 46.6]].map(([x, z]) => post(x!, z!, F, G - 0.24, 0.2)),
    gable(6.6, 8.6, 65.4, 51.4, EAVES, RIDGE, 'x'), dress('horns', 36, 51.6, 0, EAVES - 1.6, 3), dress('horns', 6.6, 30, -PI / 2, EAVES + 2, 2),
    // What stands in the hall: settles before the fire, a table as long as the party that ate at it, a beast's hide on the floor.
    prop('sofa', 31.4, 28.6, PI / 2 + 0.2, F), prop('sofa', 40.6, 28.8, -PI / 2 - 0.1, F), prop('sofa', 36, 31.4, PI, F), dress('rug', 36, 27.6, 0.2, F, 2), prop('longTable', 40.6, 39.4, PI / 2, F), prop('longTable', 31.6, 42, PI / 2 + 0.06, F), prop('tableOver', 45.4, 33, 1.3, F), prop('chandelier', 36, 37.2, 0.4, F), prop('antlerTree', 26, 28, 0, F), prop('antlerTree', 46.4, 28.6, 0, F),
    // The heads. In the hall: either side of the fire, by the windows of its front, and down both its sides.
    ...heads(22.3, 0, [[25.4, 'headSmall'], [29.4, 'headBig'], [42.6, 'headBig'], [46.8, 'headSmall']]), ...heads(49.7, PI, [[21.6, 'headSmall'], [27, 'headBig'], [33, 'headSmall'], [39, 'headSmall'], [45, 'headBig'], [51, 'headSmall']]), ...headsZ(20.3, PI / 2, [[30, 'headSmall'], [33.6, 'headHorns'], [41, 'headSmall'], [44, 'headBig']]), ...headsZ(51.7, -PI / 2, [[30.4, 'headBig'], [35, 'headSmall'], [39, 'headHorns'], [43, 'headSmall']]),
    ...headsZ(20.3, PI / 2, [[29, 'headSmall'], [32, 'headSmall'], [44, 'headSmall']], G + 1.6), ...headsZ(51.7, -PI / 2, [[28, 'headSmall'], [40, 'headSmall'], [44, 'headSmall']], G + 1.6),
    // The long passage down the west side: heads on both walls at the height of yours, and one lamp that is failing: they are there, and gone, and there.
    wz(14, 28, 50, 'papered', { from: F, to: G - 0.24, thick: 0.2, open: [door(47.4, 1.6, 'open', 2.3)] }), wx(28, 8, 20, 'log', { from: F, to: G - 0.24, thick: 0.3, open: [door(17, 1.6, 'open', 2.3)] }),
    ...headsZ(14.2, PI / 2, [[29.8, 'headSmall'], [32.2, 'headHorns'], [34.6, 'headSmall'], [37, 'headBig'], [39.6, 'headSmall'], [42, 'headHorns'], [44.4, 'headSmall']], F + 1.5), ...headsZ(19.7, -PI / 2, [[31, 'headBig'], [33.4, 'headSmall'], [35.8, 'headHorns'], [40.4, 'headSmall'], [43, 'headSmall']], F + 1.5),
    // The boots and the coats, west of it; north of it the store.
    prop('wardrobe', 9.2, 39.4, PI / 2, F), prop('wardrobe', 9.2, 46.8, PI / 2, F), prop('bench', 12.6, 36.6, -PI / 2, F), prop('tableOver', 11.4, 44, 0.5, F), prop('rack', 9.4, 12.6, PI / 2, F), prop('rack', 9.4, 20, PI / 2, F), box(12.4, 15, 15.4, 17, F + 1.3, 'crates', { from: F }), box(16.4, 21.4, 19, 24, F + 1.3, 'crates', { from: F }), prop('bin', 18.6, 11.4, 0, F),
    deck(8, 10, 20, 50, G, 'boards'), post(8.3, 49.7, G, EAVES, 0.22), post(8.3, 40, G, EAVES, 0.22), post(20, 49.7, G, EAVES, 0.22), wz(8, 30, 50, 'log', { from: G, to: G + 1.2, thick: 0.3 }), wz(8, 10, 30, 'log', { from: G, to: EAVES, thick: 0.4, open: [pane(17, 1.8, 'broken', 0.95, 2.2), pane(25, 1.8, 'open', 0.95, 2.2)] }), wx(30, 8, 20, 'log', { from: G, to: EAVES, thick: 0.3 }), wx(50, 8, 20, 'log', { from: G, to: G + 1.2, thick: 0.3 }),
    // The kitchen, and the cold room, dug down to the ground: what was shot yesterday hangs in it. From the kitchen one looks down into it by its
    // serving hatch; one goes in from under the house, where the offal went out.
    ground(43, 10, 64, 22, 'concrete'), wz(43, 10, 22, 'steel', { to: G - 0.24, thick: 0.3, open: [{ at: 16, width: 1.8, from: 0, to: 1.3, fill: 'leaf' }, high(13, 1.7, F + 1.15, F + 2.3), high(19.6, 1.7, F + 1.15, F + 2.3)] }), wx(22, 43, 64, 'steel', { to: G - 0.24, thick: 0.3 }), wx(10.3, 43, 64, 'steel', { to: G - 0.24, thick: 0.16 }), wz(63.8, 10, 22, 'steel', { to: G - 0.24, thick: 0.16 }), dress('smear', 42, 16, 0.4), dress('smear', 40.6, 17, 1.7), dress('smear', 41, 14.6, 2.6), box(24, 12.4, 26, 18, F + 1.15, 'steel', { from: F }), box(30, 14.4, 38, 16, F + 1.15, 'steel', { from: F }), prop('rack', 41.6, 11, PI, F), prop('stove', 40.6, 20.6, PI, F), box(30, 19.8, 34, 21.4, F + 1.15, 'steel', { from: F }), dress('smear', 36, 18.4, 1, F), dress('claws', 42.8, 13.2, -PI / 2, F + 0.2),
    ...[[48.8, 11.4], [47.8, 19.6], [51.6, 11.4], [50.4, 20.6], [54.6, 11.6], [55.8, 20.6], [57.4, 15.8], [58.4, 19.6]].map(([x, z]) => prop('carcass', x!, z!, x! * 1.7, 0.5)),
    // The keepers' lanterns: the hatch in it is come to from under the house, by the low way in the foot of its back wall or by the one beside its front steps.
    dress('hatchSign', 38.6, 9.7, PI, 0.35), dress('hatchSign', 28.6, 57.1, 0, 0.35), dress('hatchSign', 23.4, 30.3, 0, 0.35), dress('hatchSign', 42.8, 17.4, -PI / 2, 0.4),
    // The butcher's blocks, end to end from the door to the hatch, a gap in the middle: on one side of them what eats, on the other the way past it.
    box(45.6, 13.4, 46.6, 18.2, 1.3, 'counter'), box(46.6, 13.4, 51.2, 14.3, 1.3, 'counter'), box(53, 13.4, 58.4, 14.3, 1.3, 'counter'), dress('smear', 52, 16, 0.4), dress('smear', 48.4, 16, 1.6), dress('claws', 63.6, 16, -PI / 2, 0.6),
    // East: the stair to the gallery, the bar.
    deck(52, 10, 64, 22, G, 'boards'), ...holed(52, 22, 64, 50, G, [[61, 40, 63.6, 46.6]]), stair(61.2, 40, 63.4, 46.6, 'n', G, F), rail(61, 40, 61, 46.6, G), rail(61, 46.6, 63.6, 46.6, G), deck(20, 10, 52, 22, G, 'boards'),
    box(54, 34, 55, 42.4, F + 1.15, 'counter', { from: F }), prop('rack', 63.2, 38, -PI / 2, F), prop('rack', 63.2, 31, -PI / 2, F), prop('table', 57, 30.6, 0, F), prop('tableOver', 56.6, 46.6, 0.2, F),
    // Upstairs: three rooms along the back, a bed turned over in one.
    wz(32, 10, 22, 'papered', { from: G, to: EAVES, thick: 0.2 }), wz(42, 10, 22, 'papered', { from: G, to: EAVES, thick: 0.2, open: [door(16, 1.6, 'open', 2.3)] }), box(22, 11, 25, 13.6, G + 0.6, 'bed', { from: G }), box(29, 14, 29.6, 18, G + 1.4, 'mattress', { from: G }), box(46, 11, 49, 13.6, G + 0.6, 'bed', { from: G }), prop('wardrobe', 40.6, 20.6, PI, G), prop('wardrobe', 34, 11, 0, G), box(57, 12, 60, 15, G + 0.6, 'bed', { from: G }), prop('wardrobe', 63, 18, -PI / 2, G), prop('sofa', 56, 31, 0, G), prop('antlerTree', 54, 47, 0, G),
    prop('bench', 14, 34, 0, G), prop('urn', 9.6, 48, 0, G), prop('urn', 18.6, 31.6, 0, G), prop('tableOver', 15, 42, 0.4, G), prop('barrier', 11, 39, 0.4, G),
    // Round the house: hides stretched to dry on their frames, wood in stacks, the rail the riding animals stood at.
    ...([[10, 66, 0.1], [17, 63, -0.2], [48, 66.4, 0.2], [56, 63, -0.1], [63, 67, 0.15]] as const).map(([x, z, a]) => dress('hides', x, z, a)), ...([[10, 66], [17, 63], [48, 66.4], [56, 63], [63, 67]] as const).flatMap(([x, z]): Part[] => [cloth(x - 1.7, z - 0.12, x + 1.7, z + 0.12, 2.3, 0.3), post(x - 1.8, z, 0, 2.6, 0.09), post(x + 1.8, z, 0, 2.6, 0.09)]),
    box(1.6, 14, 3.4, 26, 1.7, 'crates'), box(14, 2.4, 24, 4.2, 1.7, 'crates'), box(36, 1.6, 46, 3.4, 1.7, 'crates'), box(68, 14, 69.8, 22, 1.7, 'crates'), prop('cart', 52, 4.4, 0.4), box(1.4, 38, 4, 41, 1.25, 'trough'), prop('carcass', 68.6, 34, 0), prop('carcass', 68.4, 37.4, 1), prop('barrier', 26, 68, 0.1), prop('antlerTree', 44, 61.6, 0), prop('antlerTree', 28, 61.6, 0), dress('smear', 67.4, 35.6, 0.2),
  ],
  movers: [{ what: 'swings', at: { x: 52.6, z: 18.4 }, turn: 0.4, base: G - 0.3 }],
  lamps: [signLight(38.6, 9.1, 0.7), signLight(28.6, 57.7, 0.7), signLight(23.4, 30.9, 0.7), signLight(42.2, 17.4, 0.7), redLamp(36, 24.2, F + 0.5), { at: { x: 36, z: 25 }, y: F + 0.9, kind: 'ember', reach: 7, on: true }, { at: { x: 36, z: 28.4 }, y: F + 1.6, kind: 'ember', reach: 0, on: true }, bulb(28, 15, F + 2.8), { ...bulb(17, 38.6, F + 2.9), beat: { every: 9, lit: 1.8 } }, bulb(57, 38, F + 2.8), lantern(36, 55.4, 4.4), lantern(63, 55.4, 4.4), { ...tube(58, 16, F + 2.9), beat: { every: 10, lit: 6.2, at: 2 } }],
}

/** The jeep yard: the long shed, jeeps in it and before it, a red pump, a rail round it with one wide gate. */
const jeepYard: Plan = {
  day: 'the jeep yard: a long shed, three jeeps before it, the pump, the gate onto the range',
  parts: [
    ground(0, 0, 96, 72, 'dirt'), ground(6, 3, 90, 19, 'concrete'),
    // The shed: its back and ends shut, its front open between posts, two walls between its three bays.
    wx(3.4, 6, 90, 'steel', { to: 4.4, open: [door(15, 1.6, 'open', 2.3), pane(38, 3, 'mesh', 1.3, 2.4), door(80, 1.6, 'broken', 2.3)] }), wz(6, 3.4, 18, 'steel', { to: 4.4, open: [pane(12, 2.4, 'broken', 1.2, 2.4)] }), wz(90, 3.4, 18, 'steel', { to: 4.4, open: [door(14, 2, 'open', 2.5)] }),
    ...[20, 34, 48, 62, 76].map((x) => post(x, 18, 0, 4.4, 0.24)), box(5, 2.6, 91, 19.6, 5.6, 'wing', { from: 4.4 }),
    wz(34, 3.4, 14, 'steel', { to: 2.6, open: [crawl(6.4), door(12, 1.8, 'open', 2.4)] }), wz(62, 3.4, 14, 'steel', { to: 2.6, open: [door(6, 1.8, 'open', 2.4)] }),
    // The bays: a jeep on its lift, one crawls under it; tyres; drums; the bench.
    prop('jeepUp', 26, 10.4, 0.04), prop('jeep', 55, 10, PI - 0.05), box(8, 4, 14, 5.4, 1.2, 'steel'), box(38, 4, 46, 5.4, 1.2, 'steel'), box(66, 4, 74, 5.4, 1.2, 'steel'), prop('wheels', 16.6, 9, 0.2), prop('wheels', 18.8, 14, 1), prop('wheels', 43, 13, 0.5), prop('wheels', 70, 12, 0), prop('wheels', 72.4, 11, 0.4), prop('rack', 86, 5, 0), prop('rack', 88.6, 8.6, -PI / 2), box(80, 10, 83, 13, 1.3, 'crates'), prop('cage', 65, 15.6, 0.3), prop('cage', 67.2, 15.4, 0.1), prop('cart', 40, 9, 0.8), dress('smear', 26.4, 14.6, 0.4), dress('drip', 51, 14), dress('cables', 40, 10, 0.2, 4.2),
    // Out in the yard: the three jeeps, the middle one with its lamps still on; the trailers, sheeted; the pump.
    prop('jeep', 21, 32, 0.16), prop('jeep', 48, 40, -0.06), prop('jeep', 74, 34, 0.3), prop('pump', 88, 52), prop('barrier', 85.4, 49, 0.5), box(6, 40, 9, 47, 2.3, 'container'), box(60, 24, 67, 26.8, 1.3, 'crates'), box(28, 48, 34.6, 50.6, 2.2, 'container'), box(80, 40, 83, 46, 1.3, 'crates'), box(62, 54, 64.6, 61, 2.2, 'container'), box(12, 58, 18, 60, 1.3, 'crates'), box(34, 26, 36.4, 31, 1.3, 'crates'), box(76, 60, 83, 62.4, 2.2, 'container'), box(24, 62, 26, 67, 1.3, 'crates'), prop('cage', 40, 56, 0.3), prop('cage', 42.2, 57, -0.1), prop('cage', 41.4, 59.4, 0.6), prop('wheels', 54, 50, 0), prop('wheels', 13, 36, 0.6), prop('wheels', 66, 44, 1), box(88, 24, 91, 30, 1.3, 'crates'), prop('cart', 14, 50, 1), prop('tableOver', 82, 28, 0.4),
    rail(2, 70, 35, 70, 0), rail(61, 70, 94, 70, 0), rail(2, 8, 2, 26, 0), rail(2, 32, 2, 70, 0), rail(94, 20, 94, 32, 0), rail(94, 40, 94, 70, 0), post(35.4, 70, 0, 5.2, 0.34), post(60.6, 70, 0, 5.2, 0.34), box(34.6, 69.7, 61.4, 70.3, 5.8, 'wing', { from: 4.7 }), dress('horns', 48, 70.3, 0, 5.8, 1.9),
    dress('leaves', 20, 44), dress('paper', 50, 30), dress('smear', 46, 52, 1.2), dress('smear', 48.6, 57, 1.5), dress('smear', 50, 62, 1.4), dress('claws', 34.9, 49.4, PI / 2, 0.5), prop('lampPost', 90, 60),
  ],
  // The jeep's lamps, and how far down the yard they are seen in: the way out by the gate goes through them.
  lamps: [{ at: { x: 47.4, z: 43 }, y: 1.05, kind: 'beam', reach: 3, on: true, turn: -0.06 }, { at: { x: 48.7, z: 43 }, y: 1.05, kind: 'beam', reach: 3, on: true, turn: -0.06 }, ...[47, 51.5, 56, 60.5, 65].map((z, i) => ({ at: { x: 48 - i * 0.3, z }, y: 1.2, kind: 'lit' as const, reach: 2.6 + i * 0.5, on: true })), tube(40, 9, 4, false), redLamp(88, 52, 2.3), lantern(90, 60, 4.2, false), bulb(80, 2.6, 2.7)],
}

/** The gun room: a stone box with no window, and a shutter that stopped a crawl from the ground. */
const gunRoom: Plan = {
  day: 'the gun room: stone, one barred door, its sign of crossed guns',
  parts: [
    ground(0, 0, 48, 48, 'dirt'), ground(7, 7, 41, 35, 'concrete'), ground(14, 35, 34, 44, 'paving'),
    wx(35, 7, 41, 'stone', { to: 4.4, thick: 0.6, open: [{ at: 24, width: 5, from: 0, to: 1.3, fill: 'open' }] }), wx(7, 7, 41, 'stone', { to: 4.4, thick: 0.6, open: [crawl(35, 1.6)] }), wz(7, 7, 35, 'stone', { to: 4.4, thick: 0.6 }), wz(41, 7, 35, 'stone', { to: 4.4, thick: 0.6 }),
    roof(6, 6, 42, 36, 4.7, 0.3), wx(6.4, 6, 42, 'stone', { from: 4.7, to: 5.6, thick: 0.4 }), wx(35.6, 6, 42, 'stone', { from: 4.7, to: 5.6, thick: 0.4 }), wz(6.4, 6, 36, 'stone', { from: 4.7, to: 5.6, thick: 0.4 }), wz(41.6, 6, 36, 'stone', { from: 4.7, to: 5.6, thick: 0.4 }), dress('gunSign', 24, 35.7, 0, 3), prop('grille', 24, 35.05, 0, 1.3),
    // The counter, the grille behind it, the guns behind that; the cartridge store; a coal hole at the back.
    box(10, 26, 21, 27, 1.15, 'counter'), box(27, 26, 38, 27, 1.15, 'counter'), wx(20, 7, 41, 'steel', { to: 3, open: [door(24, 1.8, 'open', 2.4), pane(14, 6, 'mesh', 1, 2.5), pane(34, 6, 'mesh', 1, 2.5)] }),
    prop('gunRack', 10.6, 17, 0), prop('gunRack', 13.6, 17, 0), prop('gunRack', 16.6, 17, 0), prop('gunRack', 31, 17, 0), prop('gunRack', 34, 17, 0), prop('gunRack', 37, 17, 0), prop('gunRack', 10.6, 12.6, PI), prop('gunRack', 13.6, 12.6, PI), wz(26, 7, 20, 'tile', { to: 4.4, open: [door(10, 1.6, 'open', 2.3)] }), box(28, 8, 32, 9.6, 2, 'crates'), box(37.4, 8.4, 40.4, 13, 1.3, 'crates'), box(28.6, 12.6, 31, 14, 1.3, 'crates'), prop('bench', 12, 31.6, 0), prop('wardrobe', 39.8, 31, -PI / 2), prop('table', 34, 31), dress('paper', 24, 29), dress('claws', 22.4, 35.36, 0, 1.75), dress('claws', 26.6, 34.6, PI, 1.75), dress('smear', 24, 36.8, 0.1), dress('smear', 24.4, 33.4, 1.4),
    ...headsZ(7.4, PI / 2, [[23, 'headSmall'], [30, 'headSmall']], 2), box(2, 16, 4.4, 24, 1.7, 'crates'), box(43.4, 8, 46, 14, 2.2, 'container'), box(10, 41, 16, 43.6, 1.3, 'crates'), prop('urn', 34, 38), prop('urn', 14, 38), box(37, 40, 43, 42.4, 2.2, 'container'), prop('barrier', 30, 42, 0.3), prop('wheels', 44, 30, 0.3), box(18, 2, 26, 3.6, 1.7, 'crates'),
  ],
  // "90 seconds in black with nothing I could find" (playtest far-3, 1609 to 1725): from under the shutter one sees the counter by the tube that is failing over it, the carton at its end in a
  // light of its own, and through the grille the one that still burns in the store.
  lamps: [bulb(24, 38.4, 3.7), { ...tube(24, 30, 3.6), beat: { every: 13, lit: 10.4 } }, { ...bulb(13.4, 25.2, 2.7), reach: 2.6 }, bulb(34.4, 11.4, 3.1), redLamp(24, 20.5, 2.8)],
}

export const SAFARI_PLANS = { lodge, jeepYard, gunRoom }

const [N, S, E, W] = [0, PI, -PI / 2, PI / 2]
const stop = (x: number, z: number, wait: number, looks: readonly number[] = [], y = 0): GivenStop => ({ at: { x, z, y }, wait, looks })
const HOUSE = (plan: string): PieceNight['houses'] => [{ key: 'house', plan, at: { x: 0, z: 0 }, turn: 0 }]

export const SAFARI_NIGHTS: Readonly<Record<string, PieceNight>> = {
  lodge: {
    houses: HOUSE('lodge'),
    cartridges: [{ at: { x: 17, z: 24 }, rounds: 2 }],
    doors: [{ at: { x: 36, z: 72 }, out: { x: 0, z: 1 } }, { at: { x: 28, z: 0 }, out: { x: 0, z: -1 } }, { at: { x: 0, z: 33 }, out: { x: -1, z: 0 } }, { at: { x: 72, z: 53 }, out: { x: 1, z: 0 } }],
    rounds: [
      /** Along the porch, a stop at each window to look in; in by the door, by the fire, out through the passage of heads and round by the steps. */
      { fit: 'small', stops: [stop(60, 53.4, 2.5, [N, S], F), stop(48, 52.4, 3, [N], F), stop(42, 52.4, 4, [N], F), stop(36, 46, 2, [N, E, W], F), stop(28, 38.4, 0, [], F), stop(22.4, 47, 0, [], F), stop(17, 47, 2, [N], F), stop(17, 30, 3, [S, N], F), stop(12, 25, 0, [], F), stop(17, 30, 0, [], F), stop(17, 47, 0, [], F), stop(24, 47.6, 0, [], F), stop(36, 54, 3, [S, E, W], F)] },
      /** Up the stair by the bar and round the gallery to the terrace. */
      { fit: 'small', stops: [stop(58, 48, 2, [N, W], F), stop(62.3, 38.6, 0, [], G), stop(56, 27, 0, [], G), stop(50.6, 34, 3, [W], G), stop(45, 23.6, 0, [], G), stop(27, 23.6, 3, [S], G), stop(21.6, 38, 0, [], G), stop(14, 38, 4, [W, S, N], G), stop(21.8, 36, 2, [E], G), stop(36, 23.8, 0, [], G), stop(57, 36, 0, [], G)] },
      /** About the front of it, among the hides. */
      { fit: 'big', stops: [stop(36, 66, 4, [N, S, E]), stop(52, 69.4, 0), stop(69, 60, 3, [N, W]), stop(52, 61, 0), stop(22, 66.6, 3, [N, W]), stop(6, 60, 3, [N, E])] },
    ],
    stalls: [{ key: 'cold', box: { min: { x: 43.2, z: 10.2 }, max: { x: 63.8, z: 21.8 } }, gate: { x: 43, z: 16 }, out: { x: -1, z: 0 }, hatch: { x: 61, z: 12.45 }, faces: { x: -1, z: 0 }, bed: { x: 52.6, z: 18.4 }, who: 'eaters' }],
  },
  jeepYard: {
    houses: HOUSE('jeepYard'),
    doors: [{ at: { x: 48, z: 72 }, out: { x: 0, z: 1 } }, { at: { x: 0, z: 29 }, out: { x: -1, z: 0 } }, { at: { x: 80, z: 0 }, out: { x: 0, z: -1 } }],
    mast: { x: 57, z: 33 },
    rounds: [
      /** Through the shed and round before the jeep whose lamps are on: they cross its light. */
      { fit: 'small', stops: [stop(12, 24, 3, [N, S, E]), stop(28, 22, 0), stop(45, 21.6, 3, [N, S]), stop(58, 22.4, 0), stop(70, 46, 3, [W, S]), stop(56, 57, 0), stop(48.4, 55, 2, [S, N]), stop(38, 53, 0), stop(22, 56, 3, [S, E]), stop(20, 44, 0)] },
      { fit: 'big', stops: [stop(48, 66, 4, [S, N]), stop(72, 66, 0), stop(86, 58, 3, [W, N]), stop(72, 50, 0), stop(58, 47, 2, [N, W]), stop(56, 60, 0)] },
    ],
  },
  gunRoom: {
    houses: HOUSE('gunRoom'),
    cartridges: [{ at: { x: 12.4, z: 24.6 }, rounds: 6 }, { at: { x: 36, z: 10 }, rounds: 6 }],
    doors: [{ at: { x: 24, z: 48 }, out: { x: 0, z: 1 } }, { at: { x: 35, z: 0 }, out: { x: 0, z: -1 } }],
    rounds: [
      /** Up to the shutter, along it, and round the house: from inside, claws. */
      { fit: 'small', stops: [stop(24, 38, 5, [N, S]), stop(38, 37.4, 0), stop(43.6, 26, 0), stop(42.6, 4.4, 3, [S, W]), stop(30, 4, 2, [S]), stop(4.8, 4.8, 0), stop(4.8, 32, 3, [E, S]), stop(14, 40, 0)] },
    ],
  },
}
