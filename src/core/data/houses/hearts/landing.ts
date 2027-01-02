/**
 * The landing at night (notes/design/round-13/heart-houses.md): the hotel and the runway the island begins with, on their own
 * cells; and every resort the player built, which is the same house (its rooms are written once). Known in the dark by three
 * rows of dead windows with a tower over them, and by a wing against the sky. What nobody forgets is the lift: its doors shut on a
 * suitcase, open, and shut again, all night, and each time its light goes down the corridor and comes back.
 *
 * Ways through that differ: the lobby and the great stair (quick, in the lift's light); the baggage hall, in by the flap the cases
 * come through; the corridor upstairs, a door open here and there on either side; the balconies past the bedrooms, out in the
 * rain; from room to room by the walls that are down. The strip is the one bare crossing, and the plane stands in the middle of it.
 */
import type { Opening, Part, PieceNight, Plan } from '../../../../contract/houses.ts'
import type { GivenStop } from '../../../../contract/prowl.ts'
import { box, bulb, cloth, crawl, deck, door, dress, gable, glow, ground, high, holed, lantern, pane, post, prop, rail, redLamp, roof, signLight, stair, tube, wall, wx, wz } from '../build.ts'

const PI = Math.PI
/** Its floors, and the roof over the third, which is shut. */
const U = 3.2
const T = 6.4
const TOP = 9.6
/** The two wings and the tower between them, in the hotel's own frame (72 by 72 m, its front at z 72). */
const [L0, L1, M0, M1, R0, R1] = [4, 26, 26, 46, 46, 68]
const [B, F] = [12, 34]
/** The corridor of the upper floor. */
const [C0, C1] = [21.4, 24.6]
const BAY = 5.5
/** Where the belt goes through the front wall: whoever crouches on it goes through with the cases. */
const BELT_FLAP: Opening = { at: 9.2, width: 1.2, from: 0.42, to: 1.64, fill: 'open' }

/** The upper rooms of one wing: four to the back, four to the front, a bed and a wardrobe in each, their doors on the corridor, and two of the walls between them down. */
function rooms(x0: number, away: 1 | -1): Part[] {
  /** The first of the west wing's front rooms has the back stair in it. */
  const stairwell = (i: number): boolean => away < 0 && i === 0
  const out: Part[] = []
  for (let i = 0; i < 4; i++) {
    const a = x0 + i * BAY
    const b = a + BAY
    const mid = (a + b) / 2
    const n = away > 0 ? i : 3 - i
    // To the back.
    out.push(box(mid - 1.9, B + 0.5, mid + 0.1, B + 2.9, U + 0.6, 'bed', { from: U }), prop('wardrobe', b - 0.7, C0 - 1.4, -PI / 2, U), dress('number', mid - 1.2, C0 + 0.14, 0, U + 1.5))
    if (n === 1) out.push(box(mid + 0.2, B + 4.4, mid + 0.65, B + 6.6, U + 1.4, 'mattress', { from: U }))
    if (n === 2) out.push(prop('tableOver', mid - 0.4, B + 5.6, 0.8, U), dress('smear', mid, B + 7, 0.6, U))
    // To the front, over the pool.
    if (!stairwell(i)) out.push(box(mid - 1.9, F - 4.4, mid + 0.1, F - 2, U + 0.6, 'bed', { from: U }), prop('wardrobe', a + 0.7, C1 + 1.4, PI / 2, U), dress('number', mid + 1.2, C1 - 0.14, PI, U + 1.5))
    if (n === 0) out.push(box(mid + 0.2, F - 5.4, mid + 0.65, F - 3, U + 1.4, 'mattress', { from: U }))
    if (n === 3) out.push(prop('sofa', mid + 1.2, F - 3.2, 0.4, U))
    if (i < 3) {
      out.push(wz(b, B, C0, 'papered', { from: U, to: T, thick: 0.16, ...(n === 1 ? { open: [crawl(B + 4, 1.6)] } : n === 2 ? { open: [door(B + 6.4, 1.6, 'open', 2.2)] } : {}) }))
      out.push(wz(b, C1, F, 'papered', { from: U, to: T, thick: 0.16, ...(n === 0 ? { open: [door(F - 6, 1.6, 'open', 2.2)] } : n === 2 ? { open: [crawl(F - 2, 1.6)] } : {}) }))
    }
  }
  // The corridor's two walls: a door to each room, some open, some shut.
  const at = (i: number, by: number): number => x0 + i * BAY + BAY / 2 + by
  const swung = (i: number, back: boolean): 'open' | 'shut' => ((back ? [0, 2] : [1, 3, 0]).includes(away > 0 ? i : 3 - i) ? 'open' : 'shut')
  out.push(wx(C0, x0, x0 + 4 * BAY, 'papered', { from: U, to: T, thick: 0.18, open: [0, 1, 2, 3].map((i) => door(at(i, 0.6), 1.2, swung(i, true), 2.2)) }))
  out.push(wx(C1, x0, x0 + 4 * BAY, 'papered', { from: U, to: T, thick: 0.18, open: [0, 1, 2, 3].map((i) => (stairwell(i) ? door(x0 + 1.6, 2.4, 'open', 2.3) : door(at(i, -0.6), 1.2, swung(i, false), 2.2))) }))
  return out
}

/** Rows of windows on a wall of the hotel: `floors` says at which floors, `every` metres apart. */
const windows = (a: number, b: number, floors: readonly number[], fill: readonly ('glass' | 'broken' | 'open')[] = ['glass']): ReturnType<typeof high>[] =>
  floors.flatMap((y, f) => Array.from({ length: Math.max(0, Math.round((b - a) / BAY)) }, (_, i) => high(a + (i + 0.5) * ((b - a) / Math.round((b - a) / BAY)), 2.6, y + 0.95, y + 2.5, fill[(i + f) % fill.length]!)))
/** Two rows of openings over one another in one wall: a wall takes one opening at a place, so each floor is a wall of its own. */
const outer = (make: (from: number, to: number, row: number) => Part): Part[] => [make(0, U, 0), make(U, T, 1), make(T, TOP, 2)]

const hotel: Plan = {
  day: 'the hotel that comes with the landing, and every resort: two wings, a tower, a pool before it',
  parts: [
    ground(0, 38, 72, 72, 'paving'), ground(0, 0, 72, B, 'concrete'), ground(0, B, 4, 38, 'paving'), ground(68, B, 72, 38, 'paving'),
    ground(L0, B, L1, F, 'concrete'), ground(M0, B, M1, 38, 'tiles'), ground(R0, B, R1, F, 'tiles'),
    // Its outer walls, floor by floor.
    ...outer((a, b, row) => wx(B, L0, M0, 'hotel', { from: a, to: b, thick: 0.4, open: row === 0 ? [door(20, 3, 'open', 2.7)] : windows(L0, L1, [0], row === 1 ? ['glass', 'broken', 'glass', 'open'] : ['glass']).map((o) => o) })),
    ...outer((a, b, row) => wx(B, M1, R1, 'hotel', { from: a, to: b, thick: 0.4, open: row === 0 ? [door(62, 1.6, 'open', 2.3), pane(52, 2.4, 'broken', 1.15, 2.4)] : windows(R0, R1, [0], row === 1 ? ['open', 'glass', 'broken', 'glass'] : ['glass']) })),
    ...outer((a, b, row) => wx(F, L0, L1, 'hotel', { from: a, to: b, thick: 0.4, open: row === 0 ? [BELT_FLAP, crawl(11, 2.4), pane(18, 3, 'mesh', 1.3, 2.4)] : row === 1 ? [0, 1, 2, 3].map((i) => door(L0 + (i + 0.5) * BAY + 1, 1.7, i === 1 ? 'broken' : i === 3 ? 'open' : i === 0 ? 'open' : 'glass', 2.3)) : windows(L0, L1, [0]) })),
    ...outer((a, b, row) => wx(F, R0, R1, 'hotel', { from: a, to: b, thick: 0.4, open: row === 0 ? [pane(50, 3.4, 'broken', 0.95, 2.6), door(57, 3, 'open', 2.6), pane(64, 3.4, 'glass', 0.95, 2.6)] : row === 1 ? [0, 1, 2, 3].map((i) => door(R0 + (i + 0.5) * BAY + 1, 1.7, i === 2 ? 'broken' : i === 0 ? 'open' : i === 3 ? 'open' : 'glass', 2.3)) : windows(R0, R1, [0]) })),
    ...outer((a, b, row) => wz(L0, B, F, 'hotel', { from: a, to: b, thick: 0.4, open: row === 1 ? [door(23, 1.6, 'open', 2.3)] : row === 0 ? [door(20, 1.6, 'open', 2.3)] : windows(B, F, [0]) })),
    ...outer((a, b, row) => wz(R1, B, F, 'hotel', { from: a, to: b, thick: 0.4, open: row === 1 ? [door(23, 1.6, 'open', 2.3)] : row === 0 ? [door(23, 2, 'open', 2.5), pane(30, 2.4, 'broken', 0.95, 2.4)] : windows(B, F, [0]) })),
    // The tower: the lobby in it goes up two floors, its front all glass, and over it stands what is shut.
    wx(38, M0, M1, 'hotel', { to: T, thick: 0.4, open: [door(36, 4, 'broken', 2.7), pane(30, 3.4, 'broken', 0.95, 2.6), pane(42, 3.4, 'glass', 0.95, 2.6)] }), wx(B, M0, M1, 'hotel', { to: T, thick: 0.4, open: [door(30, 1.8, 'open', 2.4), pane(41, 3, 'glass', 1.3, 2.4)] }), wz(M0, F, 38, 'hotel', { to: T, thick: 0.4 }), wz(M1, F, 38, 'hotel', { to: T, thick: 0.4 }),
    ...[[B, M0, M1], [38, M0, M1]].map(([z, a, b]) => wx(z!, a!, b!, 'hotel', { from: T, to: TOP + 5, thick: 0.4, open: [high(31, 3, 1, 2.6, 'glass'), high(41, 3, 1, 2.6, 'glass'), ...[36].map((x) => high(x, 2, 5, 7, 'glass'))] })), wz(M0, B, 38, 'hotel', { from: TOP, to: TOP + 5, thick: 0.4 }), wz(M1, B, 38, 'hotel', { from: TOP, to: TOP + 5, thick: 0.4 }),
    roof(M0, B, M1, 38, TOP + 5.3, 0.3), roof(L0, B, R1, F, T + 0.02, 0.26), roof(M0, F, M1, 38, T + 0.02, 0.26), gable(L0 - 1, B - 1, L1 + 0.4, F + 1, TOP, TOP + 3.4, 'x'), gable(R0 - 0.4, B - 1, R1 + 1, F + 1, TOP, TOP + 3.4, 'x'), dress('hotelSign', 36, 38.3, 0, T + 0.2),
    // The lobby: the desk and its keys, the lift, the great stair, the gallery round it.
    wz(M0, B, F, 'hotel', { to: U, thick: 0.24, open: [door(29.4, 2, 'open', 2.4)] }), wz(M1, B, F, 'hotel', { to: U, thick: 0.24, open: [door(32.4, 2.4, 'open', 2.6), door(14.2, 1.6, 'open', 2.3)] }),
    box(31, 19.6, 41, 20.6, 1.15, 'counter'), box(31, 17.4, 32, 19.6, 1.15, 'counter'), wx(16.6, 30, 42, 'papered', { to: 2.7, thick: 0.2 }), dress('keys', 36, 16.75, 0, 1.2), prop('chandelier', 35.4, 28.4, 0.3), prop('sofa', 30, 33.6, 0.3), prop('sofa', 40.6, 34.4, -0.5), prop('sofa', 32.6, 26, PI + 0.4), prop('porter', 38.8, 24.4, 0.7), box(27, 30.8, 29.4, 32.4, 1.3, 'cases'), prop('urn', 27.6, 36.6), prop('urn', 44.4, 36.6), prop('tableOver', 39, 30.6, 1.1), dress('shards', 36, 36.6), dress('shards', 30, 36.8), dress('paper', 34, 22), dress('rug', 36, 30.6, 0, 0, 1.6), dress('smear', 33, 22.4, 1.2), dress('leaves', 41, 37),
    // The lift, let into the west side of the lobby, upstairs and down.
    wz(28.4, 18.4, 23.6, 'papered', { to: U, thick: 0.2, open: [door(21, 1.9, 'open', 2.35)] }), wx(18.4, M0, 28.4, 'papered', { to: U, thick: 0.2 }), wx(23.6, M0, 28.4, 'papered', { to: U, thick: 0.2 }), dress('liftFrame', 28.5, 21, PI / 2), box(26.3, 20.1, 28.2, 21.9, 0.02, 'steel', { sight: false }),
    // The stair up its east side, to a gallery round three of its sides.
    stair(42.8, C1, 45.6, 31, 'n', U), ...holed(M0, B, M1, F, U, [[30, 20.4, 42.6, F], [42.6, C1, M1, F]], 'carpet'),
    rail(30, 20.4, 30, F, U), rail(30, 20.4, 42.6, 20.4, U), rail(42.6, 20.4, 42.6, 31, U), rail(26, F, 30, F, U),
    ...[[30.2, 20.6], [30.2, 27], [30.2, 33.6], [42.4, 20.6]].map(([x, z]) => post(x!, z!, 0, U - 0.24, 0.24)),
    // Upstairs the lift again, its doors half open on a dark shaft; the corridor either way.
    wz(M0, B, F, 'papered', { from: U, to: T, thick: 0.18, open: [door((C0 + C1) / 2, 2.4, 'open', 2.6), door(30, 1.6, 'open', 2.3)] }), wz(M1, B, F, 'papered', { from: U, to: T, thick: 0.18, open: [door((C0 + C1) / 2, 2.4, 'open', 2.6)] }),
    ...holed(L0, B, L1, F, U, [[4.2, C1, 7, 31]], 'carpet'), deck(R0, B, R1, F, U, 'carpet'), ...rooms(L0, -1), ...rooms(R0, 1),
    // The back stair, from the baggage hall to the corridor's west end; the iron one outside at its east end.
    stair(4.4, C1, 6.8, 31, 'n', U), rail(7, C1, 7, 31, U), rail(4.2, 31, 7, 31, U),
    deck(R1, 21.6, R1 + 2.2, 24.4, U, 'grate'), stair(R1 + 0.2, 24.4, R1 + 2.2, 31, 'n', U), rail(R1 + 2.2, 21.6, R1 + 2.2, 24.4, U), rail(R1, 21.6, R1 + 2.2, 21.6, U),
    // The balconies, one long ledge past four rooms, a screen between each two that does not come down to the floor.
    deck(L0, F, L1, F + 1.9, U, 'tiles'), rail(L0, F + 1.9, L1, F + 1.9, U), deck(R0, F, R1, F + 1.9, U, 'tiles'), rail(R0, F + 1.9, R1 - 2.6, F + 1.9, U), rail(L0, F, L0, F + 1.9, U), rail(L1, F, L1, F + 1.9, U), rail(R1, F, R1, F + 1.9, U),
    ...[1, 2, 3].flatMap((i) => [L0 + i * BAY, R0 + i * BAY].map((x) => wz(x, F + 0.2, F + 1.9, 'panel', { from: U, to: U + 2.2, thick: 0.1, open: [crawl(F + 1.2, 1.2)] }))), ...[L0 + 2, L0 + 11, L1 - 2, R0 + 2, R0 + 11, R1 - 4].map((x) => post(x, F + 1.7, 0, U - 0.24, 0.17)),
    // The awning that came down takes one from the last balcony to the pool.
    stair(R1 - 2.6, F + 1.9, R1 - 0.4, F + 8.4, 'n', U), box(18, F + 2.6, 20.4, F + 3, 1.2, 'steel'),
    // The baggage hall: the belt, still running, in and out by its flap; the cases it has brought; the porters' carts.
    deck(8.6, 17, 21.4, 18.4, 0.42, 'belt', 0.42), deck(8.6, 29.6, 9.8, 38, 0.42, 'belt', 0.42), deck(8.6, 28.2, 21.4, 29.6, 0.42, 'belt', 0.42), deck(20, 18.4, 21.4, 28.2, 0.42, 'belt', 0.42), cloth(8.6, F - 0.1, 9.8, F + 0.1, 1.64, 0.42), cloth(9.8, F - 0.1, 12.2, F + 0.1, 1.3),
    box(13, 20.4, 17.4, 22.6, 1.4, 'cases'), box(12.4, 24.8, 15, 27, 2.1, 'cases'), box(22.6, 13, 25.4, 16, 1.4, 'cases'), box(22.8, 24, 25.4, 27.4, 2.1, 'cases'), box(12, 31, 16, 33.2, 1.4, 'cases'), prop('porter', 23.6, 20.4, 0.4), prop('porter', 18, 25, 1.4), prop('cart', 23, 31.6, 0.2), dress('paper', 16, 19.4), dress('claws', 17.5, 21.6, PI / 2, 0.3),
    // In its corner, behind bars, where the animals that came by air were let out of their crates.
    wz(17.9, B, 16.4, 'steel', { to: U - 0.24, thick: 0.14, open: [pane(14.2, 4, 'mesh', 0.05, 2.7)] }), wx(16.4, L0, 17.9, 'steel', { to: U - 0.24, thick: 0.14, open: [pane(7, 5, 'mesh', 0.05, 2.7), { at: 11.6, width: 1.8, from: 0, to: 1.35, fill: 'leaf' }, pane(15.2, 4, 'mesh', 0.05, 2.7)] }), dress('strawHeap', 7.4, 14.2, 0.4), dress('strawHeap', 9.4, 13.6, 1.8), dress('smear', 11, 17.6, 0.6),
    // The dining room and the kitchen behind it. 2027-01-02: the doorway from the passage behind the desk opens beside the kitchen's own wall (`wx(16, R0, 50`), which ended in the middle of it and left a gap to either side that he does not go through.
    wx(23.4, R0, R1, 'panel', { to: U - 0.24, open: [door(50, 1.7, 'open', 2.3), pane(58, 5, 'open', 1.15, 2.3), door(66, 1.5, 'shut', 2.3)] }), ...[[49.4, 27], [54.6, 31], [60, 26.6], [65, 30.8]].map(([x, z], i) => prop(i % 2 === 0 ? 'table' : 'tableOver', x!, z!, x!)), prop('table', 60.6, 31), prop('tableOver', 50, 31.8, 0.4), box(52, 25, 56, 26, 1.15, 'counter'), box(49, 16.6, 55, 18, 1.15, 'steel'), box(58, 16.6, 64, 18, 1.15, 'steel'), prop('rack', 47, 20, PI / 2), prop('rack', 67.2, 15, -PI / 2), prop('stove', 56.4, 13, 0), prop('rack', 66, 22.6, PI), dress('shards', 50, 33), dress('smear', 56, 20, 1.4), dress('drip', 60, 20.6), wx(16, R0, 50, 'tile', { to: U - 0.24, open: [door(48, 1.6, 'open', 2.3)] }),
    // Before it: the pool under its tarpaulin, loungers, palms, the sun shades blown over. 488, 494 (playtest far-10, 2026-12-27: "a kiosk whose walls stand in the air"): they hung at a man's waist with nothing under them; they lie.
    box(22, 47, 50, 59, 0.6, 'pool'), prop('palm', 9, 44), prop('palm', 63, 45), prop('palm', 12, 64), prop('palm', 58, 66), ...[[20, 45.4, 0.2], [24.4, 44.8, -0.1], [47, 44.6, 0.3], [52, 48, 1.4], [52.4, 53, 1.7], [19.4, 52, -1.5], [26, 61.4, 3], [40, 61.6, 3.3]].map(([x, z, a]) => prop('lounger', x!, z!, a!)), dress('awning', 16, 58, 1, -0.1, 0.5), dress('awning', 54.6, 60.6, 2.2, -0.1, 0.5),
    box(4, 48, 6.2, 56, 1.2, 'planter'), box(4.2, 48.2, 6, 55.8, 2.5, 'thicket', { from: 0.85 }), box(66, 52, 68.2, 62, 1.2, 'planter'), box(66.2, 52.2, 68, 61.8, 2.5, 'thicket', { from: 0.85 }), box(28, 64, 34, 65.4, 1.2, 'planter'), box(40, 64, 46, 65.4, 1.2, 'planter'), box(11, 38.6, 15, 40.2, 1.3, 'cases'), prop('tableOver', 32, 42, 0.8), prop('table', 44, 41.4), prop('urn', 24, 66), prop('urn', 50, 66), prop('lampPost', 36, 44.4), prop('lampPost', 60, 60),
    // Behind it, where the trucks came.
    box(6, 2, 13, 4.4, 2.6, 'container'), box(24, 5, 30, 7.4, 2.6, 'container'), box(46, 2.4, 49, 4.6, 1.3, 'skip'), box(54, 6, 60, 8.4, 2, 'crates'), prop('cart', 36, 8.6, 0.5), prop('barrier', 40, 4, 0.2), box(64, 1.6, 66.4, 8, 2.6, 'container'), prop('bin', 33.6, 11), prop('bin', 34.6, 11.1),
    dress('leaves', 14, 52), dress('leaves', 60, 50), dress('paper', 44, 63), dress('shards', 60, 36), dress('smear', 38, 41, 0.2), dress('poster', 45.8, 25, -PI / 2, 0.8),
    // 555 (playtest day-6, 2026-12-27: "a wide open doorway from the kitchen into the dining hall that lets nobody through"): the kitchen's hatch is a counter from both sides, and got over (HEIGHTS.sill).
    box(55.5, 23.1, 60.5, 23.7, 1.15, 'counter'), dress('crockery', 58, 23.4, 0, 1.15),
  ],
  // Over the lobby's door, under the letters of the hotel.
  board: { at: { x: 36, z: 38.3 }, y: 5.4, width: 7.4, height: 1.2 },
  movers: [
    { what: 'lift', at: { x: 28.5, z: 21 }, turn: PI / 2, beat: { every: 9, lit: 3.6 } },
    { what: 'belt', at: { x: 0, z: 0 }, turn: 0, base: 0.42, line: [{ x: 9.2, z: 37.4 }, { x: 9.2, z: 28.9 }, { x: 9.2, z: 17.7 }, { x: 20.7, z: 17.7 }, { x: 20.7, z: 28.9 }, { x: 9.2, z: 28.9 }], count: 7 },
  ],
  lamps: [
    // What the lift lights when its doors are apart: the cab itself, the lobby before it, and the corridor over it by its shaft.
    { at: { x: 27.4, z: 21 }, y: 2.5, kind: 'glow', reach: 3, on: true }, { at: { x: 31.6, z: 21.4 }, y: 1.9, kind: 'lit', reach: 5.5, on: true, beat: { every: 9, lit: 3.6 } }, { at: { x: 36.6, z: 24.6 }, y: 1.7, kind: 'lit', reach: 4.5, on: true, beat: { every: 9, lit: 3.6 } },
    { at: { x: 35.4, z: 28.4 }, y: 0.9, kind: 'ember', reach: 2.6, on: true }, tube(13.6, 23.4, 2.9), { ...tube(57, 14, 2.9), beat: { every: 8, lit: 4.4, at: 3 } }, bulb(56, 29, 2.8), bulb(36, 39.4, 3), tube(9, 23, U + 2.9, false), { ...tube(59.5, 23, U + 2.85), beat: { every: 12, lit: 5, at: 2 } }, tube(48, 23, U + 2.85, false), lantern(60, 60, 4.2, false), lantern(36, 44.4), bulb(20, 11, 3), redLamp(68.3, 22, U + 2.6), redLamp(5, 23.8, 2.6),
  ],
}

/**
 * The keepers' lanterns of the landing's own hotel, by the two doors at the back that lead to their hatch and over its half door (far-5, 441 to 494: he knelt
 * outside the wall it lies behind). A resort is the same house and has no hatch, and none of these. 2027-01-01: nor has the landing's any more, since the doors of its hall stand in his tunnels or a yard (2026-12-29), and its lanterns had led nowhere.
 */
const hotelHatch: Plan = {
  day: 'the keepers\' lanterns in the hotel that comes with the landing',
  parts: [],
  lamps: [],
}

/** The strip: paving as wide as a street of houses, and the plane that brought the first guests, its tail down. In its own frame x runs along it. */
const strip: Plan = {
  day: 'the runway the island begins with',
  parts: [
    ground(0, 0, 336, 48, 'tarmac'),
    // The lines and the numbers a pilot reads.
    ...Array.from({ length: 13 }, (_, i) => ground(14 + i * 25, 23.5, 24 + i * 25, 24.5, 'tiles')), ...[4, 9, 14, 19, 28, 33, 38, 43].flatMap((z) => [ground(4, z, 12, z + 1.8, 'tiles'), ground(324, z, 332, z + 1.8, 'tiles')]),
    // What was on it that night: the baggage train between the plane and the hotel, crates set down and never opened, and one that was, from inside.
    prop('cart', 196, 41, 0.1), box(199, 39.8, 202, 42, 1.4, 'cases'), box(204, 39.6, 207, 41.8, 1.4, 'cases'), box(209.4, 40.4, 212.4, 42.6, 1.4, 'cases'), box(178, 30, 183, 33, 2.6, 'crates'), box(170, 36, 174, 39, 2.6, 'crates'), box(236, 34, 241, 37, 2.6, 'crates'), box(244, 30, 247, 34, 2.6, 'crates'), prop('cage', 233, 31.6, 0.3), prop('cage', 230.6, 33, -0.2), dress('planks', 238, 32.6, 0.4), dress('planks', 241.6, 38.6, 1.2), dress('claws', 238.5, 33.9, PI, 0.5),
    ...([[20, 38], [48, 9], [76, 36], [104, 12], [132, 38], [152, 10], [262, 10], [286, 38], [312, 12]] as const).flatMap(([x, z], i): Part[] => (i % 3 === 0 ? [box(x, z, x + 6, z + 2.4, 2.6, 'container'), box(x + 8, z - 1, x + 10.4, z + 1.4, 1.3, 'crates')] : i % 3 === 1 ? [box(x, z, x + 2.4, z + 5, 1.4, 'cases'), prop('cart', x + 5, z + 2, 0.4), prop('barrier', x - 2, z - 1, 0.5), prop('barrier', x - 4.4, z - 0.4, 0.2)] : [prop('wheels', x, z, 0.3), prop('wheels', x + 1.6, z + 0.7, 1), box(x + 4, z, x + 6.4, z + 3.4, 1.3, 'crates')])),
    ...Array.from({ length: 13 }, (_, i) => [dress('runwayLight', 12 + i * 26, 2.4), dress('runwayLight', 12 + i * 26, 45.6)]).flat(),
    // Long grass that has come up along both edges: one goes through it on hands and knees.
    ...([[30, 44.6, 56, 47.4], [66, 0.6, 98, 3.4], [112, 44.6, 140, 47.4], [150, 0.6, 176, 3.4], [248, 0.6, 280, 3.4], [258, 44.6, 296, 47.4], [186, 0.6, 210, 3.2]] as const).map(([a, b, c, d]) => box(a, b, c, d, 1.25, 'thicket', { move: false })), dress('windsock', 300, 42, 0.6), post(300, 42, 0, 7, 0.14),
    dress('leaves', 90, 30), dress('leaves', 160, 20), dress('paper', 212, 34), dress('smear', 236, 30, 0.4), dress('smear', 230, 27, 0.7), dress('smear', 224, 25.4, 1.2),
  ],
  lamps: [...[12, 90, 168, 246, 324].map((x) => redLamp(x, 2.4, 0.5)), ...[38, 116, 194, 272].map((x) => redLamp(x, 45.6, 0.5))],
}

/** The plane: a cabin one walks through from its ramp to its nose, 26 m long, its wing over its back. In its own frame it lies along x, its nose to +x, its origin under its middle. */
const plane: Plan = {
  day: 'the plane that stands on the strip',
  parts: [
    // The cabin's floor, its sides with their round windows, its roof; the ramp under its tail let down.
    deck(-9, -2, 11, 2, 1.5, 'grate'), stair(-13.4, -1.6, -9, 1.6, 'e', 1.5), post(-6, 0, 0, 1.26, 0.3), post(6, -1.2, 0, 1.26, 0.36), post(6, 1.2, 0, 1.26, 0.36), post(-6, -1.2, 0, 1.26, 0.2),
    wx(-2, -9, 11, 'hull', { from: 1.5, to: 3.9, thick: 0.16, open: [...[-6, -3, 0, 3].map((x) => pane(x, 0.8, x === -3 ? 'broken' : 'glass', 1.15, 1.9)), door(8, 1.3, 'open', 2.1)] }), wx(2, -9, 11, 'hull', { from: 1.5, to: 3.9, thick: 0.16, open: [-7, -4, -1, 2, 5, 8].map((x) => pane(x, 0.8, x === 2 ? 'broken' : 'glass', 1.15, 1.9)) }), wz(11, -2, 2, 'hull', { from: 1.5, to: 3.9, thick: 0.2, open: [pane(0, 3, 'broken', 1.15, 2.1)] }),
    { k: 'slab', min: { x: -9, z: -2.1 }, max: { x: 11, z: 2.1 }, top: 4.05, thick: 0.2, skin: 'roof', walk: false },
    stair(7.2, -5, 8.8, -2.1, 's', 1.5),
    // Its wing across its back, its two engines, its tail.
    box(-1.4, -14, 2, 14, 4.35, 'wing', { from: 4.05 }), box(-0.6, -7, 3, -5, 4.05, 'wing', { from: 2.7 }), box(-0.6, 5, 3, 7, 4.05, 'wing', { from: 2.7 }), dress('propeller', 3.1, -6, PI / 2, 3.4), dress('propeller', 3.1, 6, PI / 2, 3.4), dress('planeTail', -11, 0, 0, 3.2), dress('planeNose', 11, 0, 0, 1.5),
    // Its seats in rows, a curtain before the nose, the freight behind.
    ...[-5.4, -3.2, -1, 1.2, 3.4].flatMap((x, i) => (i === 3 ? [prop('seats', x, 1.36, 0, 1.5)] : [prop('seats', x, 1.36, 0, 1.5), prop('seats', x, -1.4, 0, 1.5)])), cloth(5.4, -1.9, 5.6, 0.5, 3.6, 1.6), box(-8.7, 0.9, -6.9, 1.9, 2.8, 'cases', { from: 1.5 }), prop('seats', 9.9, 1.3, 0, 1.5), dress('paper', 0, 0, 0, 1.5), dress('smear', 7.4, 0, 0.2, 1.5), dress('cables', 4.4, 0, 0.6, 3.8), dress('claws', 9, 1.9, PI, 2.4), dress('planks', -14.6, 0.4, 0.5),
  ],
  lamps: [{ at: { x: -4, z: 0 }, y: 3.6, kind: 'tube', reach: 3, on: false }, { ...glow(10.4, -0.4, 2.7), beat: { every: 5, lit: 4 } }, redLamp(-12.6, 0, 7.4)],
}

export const LANDING_PLANS = { hotel, strip, plane, hotelHatch }

const [N, S, E, W] = [0, PI, -PI / 2, PI / 2]
const stop = (x: number, z: number, wait: number, looks: readonly number[] = [], y = 0): GivenStop => ({ at: { x, z, y }, wait, looks })

const hotelNight: PieceNight = {
  houses: [{ key: 'house', plan: 'hotel', at: { x: 0, z: 0 }, turn: 0 }],
  doors: [{ at: { x: 36, z: 72 }, out: { x: 0, z: 1 } }, { at: { x: 20, z: 0 }, out: { x: 0, z: -1 } }, { at: { x: 0, z: 20 }, out: { x: -1, z: 0 } }, { at: { x: 72, z: 42 }, out: { x: 1, z: 0 } }],
  mast: { x: 60, z: 69 },
  cartridges: [{ at: { x: 39.6, z: 18 }, rounds: 3 }],
  rounds: [
    /** The corridor: up the great stair, to its east end, back past every door to its west, down by the back stair and round through the lobby. */
    { fit: 'small', stops: [stop(37, 25, 3, [W, S, E]), stop(44.2, 32.4, 0), stop(44, 22, 0, [], U), stop(50, 23, 2.5, [E, S], U), stop(63, 23, 3.5, [W], U), stop(47.4, 23, 0, [], U), stop(28.2, 23, 2.5, [W, E], U), stop(11.4, 23, 3, [W, E], U), stop(5.6, 23.4, 0, [], U), stop(6, 32.6, 0), stop(17, 26.4, 2, [N, E]), stop(24.4, 29.4, 2, [E, N]), stop(33, 31.6, 0)] },
    /** The pool and the dining room. */
    { fit: 'small', stops: [stop(16, 44, 3, [S, E]), stop(36, 42.6, 0), stop(57, 37, 2, [N, S]), stop(57, 29, 3, [W, E, N]), stop(57, 39, 0), stop(56, 57, 3, [W, S]), stop(38, 61.4, 0), stop(17, 60, 3, [N, E]), stop(14, 50, 0)] },
    /** Behind the house. */
    { fit: 'big', stops: [stop(18, 8, 4, [S, W]), stop(34, 9, 0), stop(50, 8.6, 4, [S, E]), stop(61, 9.6, 2, [S]), stop(42, 6, 0)] },
  ],
  /** The hotel's: a resort is laid without (breach/houses.ts). */
  stalls: [{ key: 'crates', box: { min: { x: 4.2, z: 12.2 }, max: { x: 17.8, z: 16.3 } }, gate: { x: 11.6, z: 16.4 }, out: { x: 0, z: 1 }, hatch: { x: 15.2, z: 14.25 }, faces: { x: -1, z: 0 }, bed: { x: 7.6, z: 14 }, who: 'sleepers' }],
}

export const LANDING_NIGHTS: Readonly<Record<string, PieceNight>> = {
  hotel: { ...hotelNight, houses: [...hotelNight.houses, { key: 'hatch', plan: 'hotelHatch', at: { x: 0, z: 0 }, turn: 0 }] },
  resort: hotelNight,
  strip: {
    houses: [{ key: 'ground', plan: 'strip', at: { x: 0, z: 0 }, turn: 0 }, { key: 'plane', plan: 'plane', at: { x: 214, z: 22 }, turn: 0 }],
    doors: [{ at: { x: 226, z: 48 }, out: { x: 0, z: 1 } }, { at: { x: 60, z: 48 }, out: { x: 0, z: 1 } }, { at: { x: 320, z: 48 }, out: { x: 0, z: 1 } }],
    rounds: [
      /** Round the plane and up through its cabin. */
      { fit: 'small', stops: [stop(196, 23, 4, [E, N, W]), stop(208, 22, 0, [], 1.5), stop(219.4, 21.4, 3, [E, N], 1.5), stop(222, 14, 3, [N, W]), stop(232, 20, 3, [S, E]), stop(222, 34, 3, [S, W]), stop(204, 34, 0)] },
      { fit: 'big', stops: [stop(170, 26, 5, [E, W]), stop(188, 36, 0), stop(216, 42.6, 3, [S, N]), stop(248, 40, 4, [N, E]), stop(252, 18, 3, [W, S]), stop(214, 6, 0), stop(186, 10, 3, [E, S])] },
    ],
  },
}
