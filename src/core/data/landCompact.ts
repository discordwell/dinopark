/**
 * The land world as laid on the reference park `compact`: its south-west quarter and the ground from the guard post to it
 * (docs/design/round-11/world-land.md, which says for each piece what the player places by day that brings it). World metres,
 * x to the east, z to the south. Written by hand for this one zone; what a rule would lay for any park is in the document.
 */
import type { LandLevel, LandPoint, LandStand } from '../../contract/land.ts'
import type { Vec2 } from '../geom/vec2.ts'

const at = (x: number, z: number): Vec2 => ({ x, z })
const line = (y: number, ...points: readonly (readonly [number, number])[]): LandPoint[] => points.map(([x, z]) => [x, z, y])
const box = (x0: number, z0: number, x1: number, z1: number) => ({ min: at(x0, z0), max: at(x1, z1) })
const CUT = -2.4

/** The three pens of the zone and the diplodocus's beside the way to it, by the park's pen ids. */
export const PENS = { gallimimus: 2, diplodocus: 4, raptors: 6, dilophosaurus: 18 } as const

/** The pairs of the park's own that walk here: the dilophosaurus pen's (it stands open), and raptors of the open ground beside the valley. */
export const PROWLERS = { dilophosaurus: 1, raptors: 7 } as const

type Ground = Pick<LandLevel, 'bounds' | 'sheet' | 'rim' | 'ways' | 'crossings' | 'clearings' | 'mounds' | 'lamps'>
export const COMPACT_GROUND: Ground = {
  bounds: box(8, 70, 330, 476),
  sheet: box(66, 92, 262, 430),
  rim: [
    at(191.5, 103), at(191.5, 97), at(199, 92), at(214, 91), at(226, 97), at(231, 108), at(232, 118), at(242, 124), at(242, 139), at(228, 146), at(207, 150),
    // Along the diplodocus's pen, whose level ground is seen past its fence.
    at(200, 162), at(316, 162), at(316, 291), at(250, 291), at(249, 311), at(266, 311), at(266, 386), at(196, 386), at(196, 402), at(190, 417), at(176, 425), at(150, 425), at(126, 422),
    at(120, 421.2), at(96.2, 421.2), at(97, 457), at(22, 457), at(22, 382), at(74, 381),
    at(77, 362), at(74, 338), at(77, 312), at(74, 288), at(78, 262), at(86, 246), at(94, 236), at(92, 218), at(99, 206), at(112, 199), at(116, 184), at(113, 168), at(119, 152),
    at(131, 143), at(143, 126), at(162, 121), at(174, 120), at(181, 114), at(191.5, 112.4),
  ],
  ways: [
    // ---- the guests' walk: off the terrace, over the river, up over the bank and down to the pens, round the yard to the gate
    { id: 'walk:terrace', kind: 'walk', half: 2.6, at: line(0, [203, 104], [201, 112], [200, 119]) },
    { id: 'walk:valley', kind: 'walk', half: 2.6, at: [[195, 146, 0], [190, 154, 0], [181, 166, 0.2], [178, 181, 0.7], [181, 196, 1.6], [179, 208, 2.0], [175, 222, 1.4], [177, 238, 0.4], [181, 252, 0], [181, 272, 0], [180, 296, 0], [180, 318, 0], [179, 334, 0], [180, 344, 0]] },
    { id: 'walk:yard', kind: 'walk', half: 2.6, at: line(0, [180, 352], [181, 366], [180, 382], [177, 398], [169, 409], [152, 412], [136, 409], [121, 406], [108, 411]) },
    { id: 'walk:north', kind: 'walk', half: 2.4, at: line(0, [181, 254], [167, 255], [150, 256], [131, 256], [114, 254], [101, 249], [90, 255]) },
    { id: 'walk:west', kind: 'walk', half: 2.2, at: line(0, [90, 255], [86, 270], [85, 292], [87, 314], [85, 334], [89, 347], [97, 352]) },
    { id: 'walk:east', kind: 'walk', half: 2.2, at: [[181, 300, 0], [196, 301, 0], [214, 299, 0.4], [230, 301, 1.2], [239, 300, 1.4]] },
    // ---- gardeners' tracks: between the banks, and the gaps through them
    { id: 'track:middle', kind: 'track', half: 1.3, at: line(0, [193, 149], [180, 151], [167, 155], [159, 167], [163, 182], [157, 197], [163, 211], [156, 225], [160, 239], [154, 252]) },
    { id: 'track:gap1', kind: 'track', half: 1.1, at: [[161, 175, 0], [169, 179, 0.3], [177, 181, 0.7]] },
    { id: 'track:gap2', kind: 'track', half: 1.1, at: [[160, 204, 0], [169, 206, 1.0], [178, 207, 2.0]] },
    { id: 'track:gap3', kind: 'track', half: 1.1, at: [[157, 231, 0], [167, 233, 0.2], [176, 236, 0.5]] },
    { id: 'track:ford1', kind: 'track', half: 1.2, at: line(0, [160, 171], [148, 170], [122, 172]) },
    { id: 'track:ford2', kind: 'track', half: 1.4, at: line(0, [158, 198], [147, 200], [133, 199], [119, 196]) },
    { id: 'track:ford3', kind: 'track', half: 1.2, at: line(0, [156, 226], [146, 229], [120, 229]) },
    { id: 'track:bank', kind: 'track', half: 1.3, at: line(0, [128, 153], [121, 163], [120, 177], [121, 191], [118, 204], [122, 214], [123, 230], [119, 242], [114, 253]) },
    // ---- the keepers' roads, sunk, and the steps out of the yard
    { id: 'road:east', kind: 'road', half: 3, at: line(CUT, [168, 348], [195, 348]) },
    { id: 'road:west', kind: 'road', half: 2.7, at: line(CUT, [110, 361], [99, 367], [91, 375], [89, 386]) },
    { id: 'road:ramp', kind: 'road', half: 3.1, at: [[121, 373, CUT], [116, 384, -1.6], [111, 394, -0.5], [109, 400, 0], [108, 404, 0]] },
    { id: 'steps:east', kind: 'steps', half: 1.1, at: [[170, 367, CUT], [172.4, 367.2, CUT], [177, 367.6, 0]] },
    { id: 'steps:west', kind: 'steps', half: 1.1, at: [[108, 354, CUT], [105.8, 353.6, CUT], [101.2, 352.8, 0]] },
    // ---- the stream: past the post, down the valley, under the walk into the gallimimus's pen and its pool
    { id: 'stream:river', kind: 'stream', half: 2.6, at: [[300, 129, -2.6], [262, 133, -2.6], [236, 131, -2.6], [214, 132, -2.6], [198, 131.5, -2.6], [180, 134, -2.6], [164, 132, -2.6], [151, 135, -2.6], [141, 144, -2.6]] },
    { id: 'stream:valley', kind: 'stream', half: 1.8, at: [[141, 144, -2.6], [134, 157, -2.5], [138, 172, -2.5], [131, 188, -2.5], [138, 204, -2.5], [133, 220, -2.5], [128, 234, -2.6], [131, 245, -2.6]] },
    { id: 'stream:pen', kind: 'stream', half: 1.2, at: [[131.5, 265.5, -2.6], [127, 280, -2.65], [134, 296, -2.7], [145, 308, -2.75], [151, 315, -2.8]] },
  ],
  crossings: [
    { id: 'river', kind: 'deck', a: at(200, 118.4), b: at(195.4, 146.2), half: 1.5, upper: 0, lower: -2.6 },
    { id: 'road', kind: 'deck', a: at(180, 343.4), b: at(180, 352.6), half: 1.7, upper: 0, lower: CUT },
    { id: 'stream', kind: 'pipe', a: at(131, 247.6), b: at(131.5, 265.3), half: 0.95, upper: 0, lower: -2.5 },
  ],
  clearings: [
    // The post's yard; the places guests stood to look; the stations' pads; the town's gate.
    { at: at(205, 104), radius: 12 },
    { at: at(178, 331), radius: 5 },
    { at: at(100, 351), radius: 3.5 },
    { at: at(238, 300), radius: 4 },
    { at: at(172, 290), radius: 4 },
    { at: at(90, 300), radius: 4 },
    { at: at(108, 228), radius: 9 },
    { at: at(156, 396), radius: 8.5 },
    { at: at(108, 411), radius: 9 },
    { at: at(180, 108), radius: 6 },
    // Past the gate: the visitor center's forecourt.
    { at: at(118, 448), radius: 27 },
  ],
  mounds: [
    // The yard's heaps, sand and bark tipped off a truck.
    { at: at(137.5, 372.5), radius: 5.2, rise: 1.7 },
    { at: at(118, 358.5), radius: 4.4, rise: 1.5 },
    { at: at(149, 341.5), radius: 4.6, rise: 1.6 },
    // The dilophosaurus's hill, its den under it; the gallimimus's look-out; the bank by the raptors' trough.
    { at: at(218, 349), radius: 15, rise: 2.3 },
    { at: at(240, 332), radius: 10, rise: 1.6 },
    { at: at(112, 290), radius: 13, rise: 1.9 },
    { at: at(152, 288), radius: 10, rise: 1.5 },
    { at: at(110, 318), radius: 10, rise: 1.5 },
    { at: at(60, 421), radius: 14, rise: 1.7 },
  ],
  lamps: [
    // The yard's two and the pen's one, on posts down in the cut: what crosses them is seen from the walk above.
    { at: at(157.5, 349), on: true },
    { at: at(118, 368.5), on: true },
    { at: at(207, 345.5), on: false },
    { at: at(203.6, 116.5), on: true },
    { at: at(191.2, 148.5), on: true },
    { at: at(175.4, 178), on: false },
    { at: at(182.3, 207.5), on: true },
    { at: at(173.6, 239), on: false },
    { at: at(184.4, 256.5), on: true },
    { at: at(147, 252.4), on: false },
    { at: at(98, 253.6), on: true },
    { at: at(183.2, 290), on: false },
    { at: at(82, 292), on: false },
    { at: at(176, 325.5), on: true },
    { at: at(236, 297.4), on: false },
    { at: at(184.2, 372), on: false },
    { at: at(168, 413.2), on: true },
    { at: at(114.8, 398), on: true },
  ],
}

/** The land's pits, from the pens' own squares: each sunk to the cut's floor. The yard lies between them, over the keepers' room. */
export const YARD = { box: box(104, 336, 172, 378), y: CUT, round: 3 } as const

/** Where the stream goes under the walk: a stone mouth to the culvert. */
export const MOUTH = { box: box(128.4, 240.5, 133.8, 248.6), y: -2.6, round: 0 } as const

/** The sides the guests look in from: a ha-ha, the wall alone; the rest keep their fence on the wall's top. */
export const HAHA: LandLevel['haha'] = [
  { pen: PENS.gallimimus as never, sides: ['north', 'west', 'east'] },
  { pen: PENS.dilophosaurus as never, sides: ['north', 'west'] },
]

export const COMPACT_ROUNDS: LandLevel['rounds'] = [
  {
    // The pair whose pen stands open: the yard, its own den, up the ramp, along the walk, over the bridge, and down into the yard again.
    pack: PROWLERS.dilophosaurus as never,
    speed: 3.9,
    ring: [
      at(127, 357), at(142, 362), at(160, 352), at(176, 348), at(190, 348), at(195.4, 352.8), at(190, 347.4), at(170, 347), at(157, 362), at(143, 366), at(123, 372), at(116.4, 384), at(110, 398),
      at(114, 407), at(136, 409), at(154, 412), at(169, 408), at(177, 397), at(180, 380), at(181, 366), at(180, 352), at(180, 343), at(177.5, 334), at(170.5, 339), at(163, 343), at(146, 343),
    ],
    stops: [{ at: 2, seconds: 4 }, { at: 5, seconds: 7 }, { at: 12, seconds: 4 }, { at: 22, seconds: 6 }],
  },
  {
    // The raptors of the open ground beside the valley: up the guests' walk over the bank, back by the track, through its gap
    // to drink, down the stream's bed, round by the station and over the culvert to the walk again.
    pack: PROWLERS.raptors as never,
    speed: 3.4,
    ring: [
      at(181, 252), at(177, 238), at(175.4, 222), at(178.6, 208), at(180.4, 196), at(178.4, 181), at(181, 166), at(181, 152), at(168, 155), at(160, 168), at(162.4, 182), at(158, 197),
      at(147, 200), at(135, 199.4), at(137.6, 205), at(133.4, 219), at(131, 228.6), at(122.6, 230.4), at(118.6, 243), at(131, 255), at(150, 256), at(168, 255),
    ],
    stops: [{ at: 3, seconds: 5 }, { at: 9, seconds: 4 }, { at: 13, seconds: 7 }, { at: 19, seconds: 4 }],
  },
]

/** What the guests had here: a kiosk where the walks meet, its tables, seats and signs at the places to look from, and a jeep where its driver left it. */
export const COMPACT_THINGS: LandLevel['things'] = [
  { id: 'kiosk', asset: 'prop.ices', at: at(173.4, 263.6), facing: 0.9 },
  { id: 'table:a', asset: 'prop.parasol', at: at(173, 287.5), facing: 0.3 },
  { id: 'table:b', asset: 'prop.parasol', at: at(171.4, 293.4), facing: 1.1 },
  { id: 'bin:a', asset: 'prop.bin', at: at(176, 285), facing: 1.57 },
  { id: 'sign:gallimimus', asset: 'prop.sign.exhibit', at: at(170.2, 290.4), facing: 1.57 },
  { id: 'sign:gallimimus:west', asset: 'prop.sign.exhibit', at: at(93.6, 300), facing: -1.57 },
  { id: 'bench:west', asset: 'prop.bench', at: at(90, 303.6), facing: 1.57 },
  { id: 'sign:dilophosaurus', asset: 'prop.sign.exhibit', at: at(236, 309), facing: 3.14 },
  { id: 'bench:east', asset: 'prop.bench', at: at(231.4, 304.4), facing: 0 },
  { id: 'balloons', asset: 'prop.balloons', at: at(233.6, 306.2), facing: 0.4 },
  { id: 'sign:yard', asset: 'prop.sign.exhibit', at: at(173.8, 330), facing: 1.2 },
  { id: 'bench:yard', asset: 'prop.bench', at: at(181.6, 328.4), facing: -1.57 },
  { id: 'flags', asset: 'prop.flags', at: at(191.4, 151.6), facing: 0.55 },
  { id: 'jeep:post', asset: 'prop.jeep', at: at(213.5, 102), facing: 0.7 },
  { id: 'jeep:yard', asset: 'prop.jeep', at: at(160.6, 345.4), facing: 1.9 },
  { id: 'crate:post:a', asset: 'prop.crate', at: at(208.6, 97.8), facing: 0.3 },
  { id: 'crate:post:b', asset: 'prop.crate', at: at(209.9, 98.6), facing: 0.9 },
  { id: 'crate:yard:a', asset: 'prop.crate', at: at(119.5, 352.2), facing: 0.2 },
  { id: 'crate:yard:b', asset: 'prop.crate', at: at(120.6, 353.1), facing: 1 },
  { id: 'carcass:den', asset: 'prop.carcass', at: at(195.6, 355.6), facing: 0.8 },
]

const rock = (id: string, x: number, z: number, radius: number, top: number, yaw = 0): LandStand => ({ id: `rock:${id}`, kind: 'rock', at: at(x, z), radius, top, yaw })
const thicket = (id: string, x: number, z: number, radius = 1.5, top = 1.5, yaw = 0): LandStand => ({ id: `thicket:${id}`, kind: 'thicket', at: at(x, z), radius, top, yaw })
const skip = (id: string, x: number, z: number, yaw = 0): LandStand => ({ id: `skip:${id}`, kind: 'skip', at: at(x, z), radius: 0.85, half: 1.05, top: 1.35, yaw })
const stack = (id: string, x: number, z: number, top: number, yaw = 0): LandStand => ({ id: `stack:${id}`, kind: 'stack', at: at(x, z), radius: 1.2, top, yaw })

/** What was put down by hand: the yard's store and bales, the pens' rocks and planting, the rock that closes the park's other ways. */
export const COMPACT_STANDS: readonly LandStand[] = [
  { id: 'shed:yard', kind: 'shed', at: at(148.5, 352.5), radius: 2.6, top: 3, yaw: 0.12 },
  { id: 'tank:yard', kind: 'tank', at: at(113.5, 341.5), radius: 1.7, top: 3.2, yaw: 0 },
  stack('a', 119.5, 345.5, 1.9, 0.2),
  stack('b', 123.6, 351.4, 1.9, 1.1),
  stack('c', 136, 353.4, 1.9, 0.4),
  stack('d', 164.6, 360.4, 1.9, 0.9),
  stack('f', 143.5, 371.6, 1.9, 1.4),
  stack('g', 155.6, 340.4, 1.3, 1.2),
  stack('h', 152.2, 360.2, 1.3, 0.7),
  stack('i', 124.8, 363.6, 1.3, 1.9),
  stack('j', 165, 367.6, 1.3, 0.1),
  skip('a', 127.6, 342.8, 0.5),
  skip('b', 140.5, 353, 1.75),
  skip('c', 133.6, 366.8, 0.12),
  skip('d', 158.4, 368.6, -0.5),
  skip('e', 112.6, 356.4, 1.4),
  // ---- the gallimimus's pen: planting along its stream, a rock by the hatch
  thicket('g1', 125, 271, 1.8), thicket('g2', 137, 283, 1.8), thicket('g3', 125.5, 294, 1.8), thicket('g4', 141, 300, 2), thicket('g5', 157, 311, 1.8), thicket('g6', 139.5, 318, 1.8), thicket('g7', 124, 316, 1.8),
  rock('g1', 116, 284, 2.2, 2.3, 0.4), rock('g2', 150, 290, 1.8, 1.7, 1.9), rock('g3', 126.4, 325.2, 1.6, 1.5, 0.9), rock('g4', 104, 306, 2.1, 2.2, 2.4), rock('g5', 143.5, 329.5, 1.5, 1.4, 0.1), rock('g6', 162, 272, 2, 2.1, 1.2),
  // ---- the dilophosaurus's: its rocks, and brush by the hatch
  rock('d1', 209, 342, 2.4, 2.6, 0.7), rock('d2', 214, 353, 2.6, 3, 2.1), rock('d3', 206.5, 358.5, 1.7, 1.6, 1.3), rock('d4', 227, 331, 2.2, 2.2, 0.2), rock('d5', 236, 352, 2.4, 2.4, 1), rock('d6', 222, 370, 2.1, 2.1, 2.7),
  thicket('d1', 203, 325, 1.9), thicket('d2', 216, 319, 1.9), thicket('d3', 219, 342.5, 1.8), thicket('d4', 199.5, 339.5, 1.6), thicket('d5', 203.5, 370, 1.8), thicket('d6', 238, 340, 1.8),
  // ---- the raptors': bare, a rock to walk round
  rock('r1', 60, 420, 3, 2.6, 0.4), rock('r2', 74, 404, 2, 1.9, 1.6), rock('r3', 45, 402, 2.2, 2, 2.2), rock('r4', 84, 440, 2, 1.8, 0.2),
  thicket('r1', 82, 396, 1.6), thicket('r2', 67, 392, 1.6),
  // ---- fallen rock across the park's other ways out of the post, and in the river's bed
  rock('w1', 226.5, 104, 2.6, 2.8, 0.3), rock('w2', 228.5, 109.5, 2.4, 2.4, 1.5), rock('w3', 210.5, 94, 2.4, 2.7, 0.8), rock('w4', 205.5, 95.2, 1.9, 1.9, 2.2),
  rock('w5', 240, 128, 2.6, 4, 0.2), rock('w6', 240.4, 133, 2.6, 4, 1.7), rock('w7', 236.6, 135.6, 1.8, 2, 0.6),
]
