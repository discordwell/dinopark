/**
 * The cliffs at night (notes/design/round-13/heart-houses.md): the gorge the player bought, and every rock, mast and lookout he
 * stood about it. Known in the dark by the masts, white, over everything. The gorge is dug two floors down and is walked through
 * from end to end; what is left of the net lies over it in folds. What nobody forgets hangs on its north wall halfway down the
 * keepers' boards: what looked like folded sacking turns its head. The hatch is at the foot of them, in the only light down there.
 *
 * Ways through that differ: the keepers' boards (slow, and they ring); the slide of earth at either end, by which the hunters come and
 * go; the crack in the south wall, which no hunter fits; the bridge over it all, quick and seen from everywhere; or over the edge and
 * down, which is heard. On the floor: from rock to rock, or on hands and knees under the net.
 */
import type { Part, PieceNight, Plan } from '../../../../contract/houses.ts'
import type { GivenStop } from '../../../../contract/prowl.ts'
import { bed, box, bulb, crawl, deck, door, dress, ground, hay, lantern, legs, pane, post, prop, rail, redLamp, signLight, roof, stair, wx, wz } from '../build.ts'

const PI = Math.PI
/** The gorge's floor, and the shelves halfway up it: over a hunter's bound from the rim to the floor (HEIGHTS.bound.most). */
const D = -5.4
const L = -2.7

/** A rock where a thing to stand behind is wanted: `h` over ground at `y`. */
const rock = (x: number, z: number, w: number, d: number, h: number, y = D): Part => box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y + h, 'rock', y === 0 ? {} : { from: y })
/** The net come down over what lies there: one goes under it on hands and knees, and no hunter does; from outside nothing is seen in it. */
const fold = (x0: number, z0: number, x1: number, z1: number, y = D): Part[] => [
  box(x0, z0, x1, z1, y + 1.5, 'net', { from: y + 1.2 }),
  ...([[x0, z0, x1, z0 + 0.12], [x0, z1 - 0.12, x1, z1], [x0, z0, x0 + 0.12, z1], [x1 - 0.12, z0, x1, z1]] as const).map(([a, b, c, d]) => box(a, b, c, d, y + 1.2, 'net', { from: y, move: false })),
]
/** The net where it still hangs: a wall to the eye, and one goes through it or stands behind it. */
const hangs = (x0: number, z0: number, x1: number, z1: number, to: number, y = D): Part => box(x0, z0, x1, z1, to, 'net', { from: y, move: false })

const gorge: Plan = {
  day: 'the gorge that comes with the cliffs: ledges with nests, the keepers\' boards down its north wall, the round hatch at its foot',
  parts: [
    ground(92, 0, 116, 12, 'dirt'), ground(132, 0, 150, 13, 'dirt'), ground(94, 54, 108, 72, 'paving'), ground(144, 63, 168, 72, 'paving'), ground(0, 34, 16, 46, 'dirt'), ground(178, 34, 192, 46, 'dirt'),
    // The rail round its lip, broken here and there: one drops in anywhere, and is heard.
    rail(24, 21.2, 42, 21.2, 0), rail(48, 21.2, 66, 21.2, 0), rail(75, 13.2, 90, 13.2, 0), rail(101.6, 13.2, 127.6, 13.2, 0), rail(142, 21.2, 156, 21.2, 0), rail(162, 21.2, 170, 21.2, 0),
    rail(24, 58.8, 46, 58.8, 0), rail(58, 58.8, 80, 58.8, 0), rail(88, 52.8, 98.4, 52.8, 0), rail(101.6, 52.8, 114, 52.8, 0), rail(126, 60.8, 146, 60.8, 0), rail(152, 60.8, 170, 60.8, 0),
    rail(17.2, 27, 17.2, 35.6, 0), rail(17.2, 44.4, 17.2, 53, 0), rail(176.8, 27, 176.8, 36.6, 0), rail(176.8, 45.4, 176.8, 55, 0),
    // The keepers' boards: from the rim down the north wall to a landing, and on down to the floor.
    deck(127.8, 12.4, 131.6, 17.2, 0), rail(131.6, 14, 131.6, 17.2, 0), rail(127.8, 17.2, 131.6, 17.2, 0), post(131.3, 16.9, D, -0.24), post(128.1, 16.9, D, -0.24),
    stair(114, 14.8, 127.8, 17.2, 'e', 0, L), deck(107.6, 14.6, 114, 19.4, L), stair(94, 14.8, 107.6, 17.2, 'e', L, D),
    rail(107.6, 19.4, 114, 19.4, L), rail(114, 17.2, 114, 19.4, L), rail(107.6, 17.2, 107.6, 19.4, L), post(107.9, 19.1, D, L - 0.24), post(113.7, 19.1, D, L - 0.24), post(120.6, 17, D, L), post(113.7, 14.9, D, L - 0.24),
    prop('hung', 110.6, 14.3, 0, L), prop('cart', 112.8, 18.4, 1.4, L),
    // The bridge, rim to rim over all of it.
    deck(98.8, 12.6, 101.2, 53.4, 0), rail(98.8, 13.4, 98.8, 52.6, 0), rail(101.2, 13.4, 101.2, 52.6, 0), ...[22, 33, 44].flatMap((z) => [post(99.1, z, D, -0.24, 0.2), post(100.9, z, D, -0.24, 0.2)]),
    // A shelf along the south wall with the nests on it: dropped onto from the rim, come up to from the floor by the steps cut at its end.
    box(105, 45.6, 121, 52.6, L - 0.24, 'ledge', { from: D }), deck(105, 45.6, 121, 52.6, L, 'dirt'), stair(121, 46, 128, 48.6, 'w', L, D), prop('nestRock', 108.4, 49.8, 0.4, L), prop('nestRock', 116.6, 50, 2, L), rock(112.4, 46.5, 4, 1.4, 1.25, L), rock(106.2, 46.6, 2, 1.6, 1.3, L),
    // The place at the boards' foot, barred on two sides: the hatch, and what the light is on. Crates from its half door to the hatch, a gap in the middle.
    wz(88, 14.2, 27, 'steel', { from: D, to: D + 3.2, open: [{ at: 17.4, width: 1.8, from: 0, to: 1.3, fill: 'leaf' }, pane(22.6, 5, 'mesh', 0.9, 2.4)] }), wx(27, 70.6, 88, 'steel', { from: D, to: D + 3.2, open: [pane(79.6, 9, 'mesh', 0.9, 2.4)] }), wz(70.8, 14.2, 27, 'steel', { from: D, to: D + 3.2, open: [pane(23, 4, 'mesh', 0.9, 2.4)] }),
    box(76, 19, 80.8, 20, D + 1.3, 'crates', { from: D }), box(82.6, 19, 87.6, 20, D + 1.3, 'crates', { from: D }), roof(70.8, 14.2, 77, 27, D + 3.5), dress('wingDead', 80.4, 23.8, 0.5, D), dress('smear', 82.6, 21.6, 0.8, D), dress('smear', 90.6, 19, 1.9, D), dress('claws', 88.16, 20, PI / 2, D + 0.4),
    // The keepers' lanterns: at the head of their boards, and by the half door at the foot.
    dress('hatchSign', 127.2, 12, PI, 0, 2), dress('hatchSign', 88.1, 19.2, PI / 2, D + 1.6), dress('number', 88.2, 15.4, PI / 2, D + 2.5),
    // Its floor, from the slide in the west to the slide in the east: rocks to stand behind and to crouch behind, and the net in three places.
    rock(38, 29, 6, 4.4, 2.6), rock(27, 50, 5, 4, 1.3), rock(43, 36, 3.6, 3, 1.3), rock(47, 49, 4, 3.4, 2.4), rock(52.6, 41, 3.4, 3, 1.3), rock(29, 28, 4, 3, 1.3), rock(64, 40, 4.6, 3.6, 2.6), rock(59, 53, 3.6, 3, 1.3), rock(70, 34, 3.4, 3, 1.3), rock(73.6, 48, 5, 4, 2.4), rock(36, 53.6, 3, 2.6, 1.3),
    ...fold(52, 26, 62, 34), rock(57, 30, 1.6, 1.4, 1.1), prop('nest', 80, 37.4, 2.6, D),
    rock(93, 31, 4, 3.4, 1.3), rock(94, 43, 5, 4, 2.6), rock(105, 27, 4.4, 3.6, 2.4), rock(110, 36, 3.6, 3, 1.3), rock(101.6, 38.4, 3, 2.6, 1.3), rock(118, 28, 5, 4, 1.3), rock(121, 38, 4.6, 4, 2.6), rock(88.6, 48.6, 3.6, 3, 1.3), ...fold(108, 20.6, 117, 25.4), rock(126.6, 25, 3.4, 3, 1.3),
    rock(131, 43, 4, 3.4, 1.3), rock(134, 55, 5, 4, 2.4), ...fold(136, 29, 147, 38), rock(141, 33.4, 1.6, 1.4, 1.1), rock(142, 45, 4.6, 4, 2.6), rock(151, 53.6, 4, 3.4, 1.3), rock(152.6, 43.4, 3.4, 2.8, 1.3), rock(156, 29, 5, 4, 2.4), rock(166, 52, 5, 4.4, 2.6), rock(166, 29, 4, 3.4, 1.3), rock(160, 48, 3, 2.6, 1.3), prop('nest', 126.4, 54, 3.6, D),
    hangs(58, 56.2, 72, 56.4, 0.4), hangs(142, 23.6, 156, 23.8, 0.4), hangs(29, 23.4, 36, 23.6, 0.4), hangs(154, 58.2, 164, 58.4, 0.4), hangs(83.6, 50.2, 92, 50.4, 0.4),
    dress('wingDead', 148.4, 48.6, 2.2, D), dress('smear', 146.6, 50, 1.2, D), dress('leaves', 62, 46, 0, D), dress('leaves', 124, 33, 1, D), dress('eggShells', 112, 48.6, 0.6, L), dress('eggShells', 68, 30, 2, D), dress('cables', 100, 38, 0.3, -0.5),
    // The crack in the south wall: boards over it, a low way at its foot, and up to the rim.
    deck(47.2, 60.4, 50.8, 66.4, 0.06, 'boards', 0.2), wx(58.6, 47.2, 50.8, 'stone', { from: D, to: -0.1, thick: 0.5, open: [crawl(49, 1.7)] }), rail(47, 67, 47, 71, 0), rail(51, 67, 51, 71, 0),
    // North of it: the keepers' hut by the head of the boards, their stores, and the mast over their room.
    wx(2.4, 135, 147, 'panel', { open: [pane(141, 2.4, 'broken')] }), wx(10.6, 135, 147, 'panel', { open: [door(138, 1.8), pane(143.4, 2.4, 'glass')] }), wz(135, 2.4, 10.6, 'panel', { open: [door(5, 1.6)] }), wz(147, 2.4, 10.6, 'panel', { open: [door(8.4, 1.6, 'broken')] }), roof(134.4, 1.8, 147.6, 11.2), prop('rack', 144, 3.4, 0), prop('tableOver', 140.4, 6.6, 0.4), box(145, 4.6, 146.6, 6.8, 1.3, 'crates'), dress('paper', 142, 8), prop('wardrobe', 136.2, 8.6, PI / 2),
    box(120, 2, 126, 4.4, 1.7, 'crates'), box(110, 7.6, 114, 9.6, 1.3, 'crates'), box(84, 4, 90, 6.4, 2.3, 'container'), box(92, 9, 95, 11, 1.3, 'crates'), rock(72, 5, 6, 4.4, 2.6, 0), rock(62, 15, 4.6, 3.4, 1.3, 0), rock(32, 6, 6, 4.6, 2.6, 0), rock(22, 14.6, 4.6, 3.6, 1.3, 0), rock(8, 8, 7, 5.6, 2.8, 0), rock(52, 4.6, 4, 3, 1.3, 0), rock(38, 16.6, 4, 3, 1.3, 0), ...fold(76, 6.6, 82.4, 11.6, 0), prop('cage', 104, 3, 0.3), prop('cage', 106, 3.4, -0.2),
    rock(156, 6, 6, 5, 2.6, 0), rock(166, 14.4, 5, 4, 1.3, 0), rock(180, 8, 7, 6, 2.8, 0), rock(152, 16.6, 4, 3, 1.3, 0), rock(186, 24, 5, 4.4, 2.4, 0), rock(181, 31, 3.4, 3, 1.3, 0), rock(183, 50, 4.6, 4, 1.3, 0), rock(186, 62, 6, 5, 2.6, 0), rock(8, 24, 5, 4.4, 2.4, 0), rock(12.6, 31, 3.4, 3, 1.3, 0), rock(11, 50, 4.6, 4, 1.3, 0), rock(7, 62, 6, 5, 2.6, 0),
    // South of it: where the guests looked in.
    prop('spyglass', 62, 60), prop('spyglass', 70, 60), prop('spyglass', 134, 62), prop('spyglass', 142, 62), prop('bench', 66, 62.4, PI), prop('bench', 138, 64.4, PI), prop('stall', 84, 64, PI), prop('tableOver', 90, 60.6, 0.6), prop('table', 88, 67), prop('bin', 95, 58), ...bed(22, 62, 34, 65), ...bed(60, 65.4, 74, 68), ...bed(112, 56, 122, 58.6), ...bed(126, 66, 138, 69), ...bed(172, 63, 182, 66), hay(108, 62, 111, 65), ...fold(36, 61, 44, 68, 0), ...fold(148.4, 63.6, 155, 68, 0), rock(160, 67.6, 4, 3, 1.3, 0), rock(118, 66, 4.4, 3.4, 1.3, 0), prop('barrier', 104, 57, 0.2), prop('barrier', 96, 66, 1.2),
  ],
  movers: [{ what: 'flyer', at: { x: 110.6, z: 15.02 }, turn: 1.1, base: L + 1.15 }],
  lamps: [signLight(127.2, 11.4), signLight(88.7, 19.2, D + 1.9), bulb(81, 22.4, D + 2.9), lantern(129.6, 11.6, 3.6), bulb(138, 11.4, 2.7, false), redLamp(100, 12.8, 1.4), lantern(100, 54.6, 3.8, false)],
}

/** A rock that stands alone: gone round, pressed against, or crept through. */
const crag: Plan = {
  day: 'a rock of the cliffs\' own, where a mast could have stood',
  parts: [prop('crag', 11, 12), rock(5.4, 19.6, 4, 2.6, 1.3, 0), rock(18.6, 18.6, 3.4, 2.6, 1.3, 0), rock(16.6, 4.6, 4.4, 3, 1.3, 0), rock(3.2, 5, 2.8, 2.6, 2, 0), dress('leaves', 13, 18)],
}

/** A mast on its rock, its stays and its ropes; the net hangs from the rock's shoulders and makes a dark lane round two sides of it. */
const cragMast: Plan = {
  day: 'a mast the player stood on a rock: the net was let out from its head',
  parts: [
    prop('cragMast', 12, 12), dress('ropes', 12, 12, 0, 7),
    hangs(5, 19.4, 19, 19.6, 4.4, 0), hangs(19.4, 6, 19.6, 19, 4.4, 0), hangs(4.2, 9, 4.4, 14, 3.4, 0),
    rock(4, 4, 3.4, 3, 1.3, 0), rock(20.6, 21.4, 3, 2.6, 1.3, 0), rock(3, 20, 3, 2.6, 1.3, 0), ...fold(12.6, 1, 19.4, 4.8, 0),
  ],
}

/** The deck, over a floor of legs, its stair at its back in two flights. */
const T = 6.4
const lookout: Plan = {
  day: 'a lookout the player stood by the net: a deck on legs, a stair at its back',
  parts: [
    ground(6, 10, 42, 46, 'paving'), ...legs(9, 11, 39, 41, T - 0.24, 10, 0.3),
    stair(29, 3.4, 39, 5.6, 'w', T / 2), deck(25.6, 3.4, 29, 8.2, T / 2), stair(29, 6, 39, 8.2, 'e', T, T / 2), deck(39, 6, 41.6, 12, T), rail(25.6, 3.4, 29, 3.4, T / 2), rail(25.6, 3.4, 25.6, 8.2, T / 2), rail(25.6, 8.2, 29, 8.2, T / 2), post(25.9, 3.7, 0, T / 2 - 0.24), post(25.9, 7.9, 0, T / 2 - 0.24), post(41.3, 6.3, 0, T - 0.24, 0.24),
    rail(39, 6, 41.6, 6, T), rail(41.6, 6, 41.6, 12, T), rail(40, 12, 41.6, 12, T),
    deck(8, 10, 40, 42, T), rail(8, 10, 39, 10, T), rail(40, 12, 40, 20, T), wz(8, 10, 42, 'timber', { from: T, to: T + 1.2, thick: 0.18 }), wx(42, 8, 30, 'timber', { from: T, to: T + 1.2, thick: 0.18 }), rail(33, 42, 40, 42, T), wz(40, 20, 42, 'timber', { from: T, to: T + 1.2, thick: 0.18 }),
    // On it: the glasses the guests looked through, a roof over the back half, and the gap in the boards at the front somebody went off by.
    ...legs(12, 14, 36, 24, T + 3, 12, 0.14).map((p): Part => (p.k === 'post' ? { ...p, from: T } : p)), roof(11, 13, 37, 25, T + 3.2, 0.2), prop('spyglass', 14, 39.6, 0, T), prop('spyglass', 21, 39.6, 0, T), prop('spyglass', 37, 39.4, 0, T), prop('bench', 24, 22, 0, T), prop('bench', 16, 32, PI / 2, T), prop('tableOver', 30, 30, 0.7, T), box(12, 16, 15, 18, T + 1.3, 'crates', { from: T }), box(30, 15, 34, 16.4, T + 1.15, 'counter', { from: T }), dress('smear', 31.4, 39, 0.1, T), dress('claws', 29.7, 41.84, PI, T + 0.1),
    // Under it: what was kept there, and the net where it blew against the legs.
    prop('stall', 24, 34), box(12, 20, 16, 23, 2, 'crates'), box(30, 22, 34, 24, 1.3, 'crates'), prop('bench', 20, 14, 0), prop('tableOver', 32, 34, 1), prop('bin', 10.4, 32), hangs(9, 27, 9.2, 40, 4.4, 0), hangs(28, 41, 38, 41.2, 4.4, 0), ...fold(29.4, 43.4, 36, 47, 0), rock(4, 8, 4, 3, 1.3, 0), rock(4.4, 44, 4, 3.4, 1.3, 0), rock(46.4, 24, 2.6, 4, 1.3, 0), prop('barrier', 16, 46.6, 0.1),
  ],
  lamps: [bulb(24, 26, 4.6, false), redLamp(40, 9, T + 1.3)],
}

export const CLIFFS_PLANS = { gorge, crag, cragMast, lookout }

const [N, S, E, W] = [0, PI, -PI / 2, PI / 2]
const stop = (x: number, z: number, wait: number, looks: readonly number[] = [], y = 0): GivenStop => ({ at: { x, z, y }, wait, looks })
const HOUSE = (plan: string): PieceNight['houses'] => [{ key: 'house', plan, at: { x: 0, z: 0 }, turn: 0 }]

export const CLIFFS_NIGHTS: Readonly<Record<string, PieceNight>> = {
  gorge: {
    houses: HOUSE('gorge'),
    pits: [
      { box: { min: { x: 18, z: 22 }, max: { x: 84, z: 58 } }, y: D, round: 5, slopes: [{ head: { x: 18, z: 40 }, foot: { x: 33, z: 40 }, half: 3.4, fallen: true }] },
      { box: { min: { x: 70, z: 14 }, max: { x: 136, z: 52 } }, y: D, round: 5 },
      { box: { min: { x: 122, z: 22 }, max: { x: 176, z: 60 } }, y: D, round: 5, slopes: [{ head: { x: 176, z: 41 }, foot: { x: 161, z: 41 }, half: 3.6 }] },
      { box: { min: { x: 47.4, z: 56 }, max: { x: 50.6, z: 71 } }, y: D, round: 0, slopes: [{ head: { x: 49, z: 71 }, foot: { x: 49, z: 59.6 }, half: 1.6 }] },
    ],
    cartridges: [{ at: { x: 145.6, z: 9 }, rounds: 3 }, { at: { x: 57, z: 32.4 }, rounds: 6 }],
    doors: [{ at: { x: 108, z: 0 }, out: { x: 0, z: -1 } }, { at: { x: 156, z: 72 }, out: { x: 0, z: 1 } }, { at: { x: 49, z: 72 }, out: { x: 0, z: 1 } }, { at: { x: 0, z: 40 }, out: { x: -1, z: 0 } }, { at: { x: 192, z: 40 }, out: { x: 1, z: 0 } }],
    mast: { x: 44, z: 10 },
    rounds: [
      /** Down the slide in the east and along the floor to the boards' foot, a look at what is eating there, and back by the other side. */
      { fit: 'small', stops: [stop(182, 41, 3, [W, N]), stop(158, 41, 0, [], D), stop(131, 36, 2.5, [W, S], D), stop(97, 34.6, 0, [], D), stop(91.4, 22.4, 4, [W, N], D), stop(108, 30.6, 0, [], D), stop(131, 28, 2, [E, S], D), stop(158, 38, 0, [], D)] },
      /** Over the bridge and along both rims, looking down. */
      { fit: 'small', stops: [stop(100, 8, 3, [S, E]), stop(100, 33, 5, [E, W]), stop(100, 58, 2.5, [N, W]), stop(68, 63.6, 2, [N]), stop(100, 60, 0), stop(100, 33, 0), stop(116, 10.6, 0)] },
      /** The west slide and the floor under it. */
      { fit: 'small', stops: [stop(11, 40, 3, [E, N]), stop(36, 40, 0, [], D), stop(57, 45, 3, [N, E], D), stop(76, 43, 2, [N, E], D), stop(66, 35.6, 0, [], D), stop(48, 32, 2, [W, N], D), stop(36, 40, 0, [], D)] },
      { fit: 'big', stops: [stop(182, 18, 4, [W, S]), stop(181, 40, 0), stop(172, 69, 3, [N, W]), stop(142, 70.6, 2, [N]), stop(172, 69.6, 0), stop(181, 40, 0)] },
    ],
    stalls: [{ key: 'foot', box: { min: { x: 71, z: 14.6 }, max: { x: 87.8, z: 26.8 } }, walks: { min: { x: 73.4, z: 19.6 }, max: { x: 88, z: 27.2 } }, gate: { x: 88, z: 17.4 }, out: { x: 1, z: 0 }, hatch: { x: 74, z: 17 }, bed: { x: 80.4, z: 23.4 }, who: 'eaters' }],
  },
  crag: { houses: HOUSE('crag'), doors: [] },
  mast: { houses: HOUSE('cragMast'), doors: [] },
  lookout: {
    houses: HOUSE('lookout'), cartridges: [{ at: { x: 13.6, z: 24.6 }, rounds: 2 }],
    doors: [{ at: { x: 24, z: 48 }, out: { x: 0, z: 1 } }, { at: { x: 24, z: 0 }, out: { x: 0, z: -1 } }],
    rounds: [{ fit: 'big', stops: [stop(24, 45, 3, [N, E]), stop(43.4, 38, 0), stop(43.4, 12, 2, [W, N]), stop(22, 6, 0), stop(4.6, 18, 2, [E, S]), stop(5, 38, 0)] }],
  },
}
