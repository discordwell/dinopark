// What the areas' hearts are built of by day (data/areas.ts HEART): each fills its cells at 24 m a cell, front to +Z,
// standing at the middle of its footprint. Loaded with the areas' screen and nowhere else, as island/ is.
import type { AssetInstance } from '../../../../contract/assets.ts'
import { lookStock } from '../press.ts'
import { Cut, blue, cream, glass, gold, green, ink, instance, lime, paper, PI, red, sea, type Press } from '../ink.ts'
import { CRATE_WOODS } from '../../../../core/data/theMove.ts'
import { CRATE_INKS } from '../crate-look.ts'
import { flat } from '../terrain.ts'
import { crate, flag, plane, resort, roof, strip } from '../island/arrival.ts'
import { stalls, taxi } from '../island/facilities.ts'
import { nightCrag, nightGorge, nightLookout, nightMast } from './cliffs/night.ts'
import { incubator, nestHouse, nursery, silo } from './hatchery.ts'
import { lampHouse } from './lampHouse.ts'
import { nameBoard, type NameBoard } from './nameBoard.ts'
import { openJeep } from './openJeep.ts'

const timber = '#a4552d', plank = '#c98a4f', straw = '#edb635', dirt = '#d9a765', stone = '#8d97a5', dark = '#5b3a2a'

export type AreaPiece = 'strip' | 'hotel' | 'resort' | 'barn' | 'treats' | 'rideYard' | 'lodge' | 'jeepYard' | 'gunRoom' | 'halt' | 'plane' | 'jeep' | 'openJeep' | 'rideGate' | 'jeepGate' | 'crate' | 'nestHouse' | 'incubator' | 'nursery' | 'silo' | 'lampHouse'
  // The cliffs' as the night stands them (R275); by day they are drawn together, by game/areas/cliffs.ts.
  | 'gorge' | 'crag' | 'mast' | 'lookout'

/** A post and rail fence from a to b, a post every `gap` metres. */
export function rail(m: Cut, a: readonly [number, number], b: readonly [number, number], color: string = paper, gap = 8, high = 3) {
  const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.max(1, Math.round(Math.hypot(dx, dz) / gap))
  for (let i = 0; i <= n; i++) m.box(color, a[0] + (dx * i) / n, high / 2, a[1] + (dz * i) / n, 0.8, high, 0.8)
  for (const y of [high * 0.45, high * 0.88]) m.beam(color, [a[0], y, a[1]], [b[0], y, b[1]], 0.55)
}

// A round table of hay, a stack under it.
function hay(m: Cut, x: number, z: number, s = 1) {
  m.at([x, 0, z], x, () => {
    m.box(straw, 0, 2.2, 0, 6, 4.4, 4)
    m.box('#f7cf63', 0, 5.6, 0, 5, 2.4, 3.6)
    m.box('#c98f26', 0, 2.2, 0, 6.2, 0.6, 4.2)
  }, s)
}

function rideYard(m: Cut) {
  flat(m, '#cf9c5b', 0, 0.02, 0, 144, 72)
  flat(m, dirt, 0, 0.04, 0, 138, 66)
  for (let i = 0; i < 9; i++) m.disc(i % 2 ? '#e2b777' : '#cc985a', (i * 37) % 120 - 58, 0.06, ((i * 23) % 50) - 24, 9 + (i % 3) * 4, 4 + (i % 2) * 2, 9, 0.2)
  // Open to the south at its two gates (the riders' out and home), a rail everywhere else.
  rail(m, [-70, -34], [-70, 34]); rail(m, [70, -34], [70, 34])
  rail(m, [-70, 34], [-46, 34]); rail(m, [-26, 34], [26, 34]); rail(m, [46, 34], [70, 34])
  // A trough and mounting steps.
  m.box(sea, 0, 1.4, -4, 26, 2.8, 5); m.box('#45cfe0', 0, 2.9, -4, 24, 0.3, 3.4)
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) m.box(plank, s * 34, 0.8 + j * 1.4, 14 - j * 2.6, 9, 1.6 + j * 2.8, 2.6)
  hay(m, -56, -22); hay(m, 55, -24, 1.1); hay(m, 58, -14, 0.8)
  for (const s of [-1, 1]) flag(m, s * 24, 0, 34, s > 0 ? blue : red)
  m.shadowShape((p) => { for (const z of [34, -4]) p.box(ink, 0, 2, z, z > 0 ? 50 : 26, 3, 2) })
}

function treats(m: Cut) {
  flat(m, cream, 0, 0.02, 0, 44, 44)
  m.box(paper, 0, 8, -4, 32, 16, 24)
  m.box(sea, 0, 1.2, -4, 33, 2.4, 25)
  roof(m, '#2ea39a', 0, 16, -4, 38, 30, 9)
  // The counter under its awning, a giant treat over the door.
  m.box('#8f4b28', 0, 4, 9.5, 24, 8, 3); m.box(gold, 0, 8.2, 9.8, 26, 0.9, 5)
  for (let i = -3; i <= 3; i++) m.box(i % 2 ? red : paper, i * 4, 13.6, 12, 4, 1.2, 8)
  m.at([0, 27, 2], 0, () => {
    m.lathe('#b5652f', [[-3, 2, 2], [0, 7, 7], [3, 2, 2]], 8)
    m.box(paper, 0, 0, 5.6, 9, 2.2, 0.8)
  })
  for (const s of [-1, 1]) { m.box(glass, s * 16.2, 8, -4, 0.6, 6, 12); m.post(plank, s * 17, 3, 15, 3.4, 6, 3); m.post(s > 0 ? '#e0703a' : lime, s * 17, 6.4, 15, 3, 1.2, 1.5) }
  m.shadowShape((p) => p.box(ink, 0, 11, -4, 33, 22, 25))
}

function lodge(m: Cut) {
  flat(m, '#d3b27a', 0, 0.02, 0, 70, 70)
  // A stone foot, a timber hall with a steep roof, a gallery along its front and a deck up on the ridge's end.
  m.box(stone, 0, 3, -6, 58, 6, 42)
  m.box(timber, 0, 14, -6, 54, 16, 38)
  for (let j = 0; j < 5; j++) m.box(dark, 0, 8 + j * 3.4, -6, 54.6, 0.6, 38.6)
  roof(m, '#2f6d57', 0, 22, -6, 66, 50, 17)
  m.box('#214f40', 0, 38.6, -6, 36, 1.4, 2.4)
  for (const s of [-1, 1]) {
    for (const x of [9, 21]) { m.box(glass, s * x, 15, 13.4, 7, 6, 0.8); m.box(cream, s * x, 18.8, 13.6, 8.4, 1, 1) }
    m.box(glass, s * 27.4, 15, -6, 0.8, 6, 16)
    m.post(dark, s * 27, 6, 23, 1.2, 12, 1.1); m.post(dark, s * 9, 6, 23, 1.2, 12, 1.1)
  }
  m.box(plank, 0, 6.4, 19, 58, 1, 11)
  rail(m, [-28, 24.4], [-7, 24.4], dark, 7, 10); rail(m, [7, 24.4], [28, 24.4], dark, 7, 10)
  for (let j = 0; j < 4; j++) m.box(stone, 0, 0.9 + j * 1.5, 30 - j * 2.4, 13, 1.8, 2.6)
  m.box('#6e3420', 0, 12, 13.6, 9, 11, 1)
  // The lantern over the steps, on a beam from post to post: by night it is what one sees of the house from afar.
  for (const s of [-1, 1]) m.box(dark, s * 9, 14.6, 23, 1.7, 7, 1.7)
  m.box(dark, 0, 17.6, 23, 21, 1.1, 1.3); m.box(dark, 0, 16.4, 23, 3.4, 0.7, 3.4); m.box('#ffd98a', 0, 14.7, 23, 2.6, 2.8, 2.6)
  // Horns over the door: what the lodge is for.
  for (const s of [-1, 1]) { m.beam(paper, [s * 2, 25, 15], [s * 8, 31, 17], 1.5); m.beam(paper, [s * 8, 31, 17], [s * 7, 36, 18], 1.1) }
  m.lathe(paper, [[21, 3, 2, 0, 15], [25, 4, 2.6, 0, 15], [28, 2, 1.6, 0, 15]], 7)
  m.box(stone, -20, 26, -16, 8, 40, 8); m.box(ink, -20, 46.6, -16, 6, 1, 6)
  flag(m, 26, 36, -6, gold)
  m.shadowShape((p) => { p.box(ink, 0, 11, -6, 56, 22, 40); p.box(ink, 0, 28, -6, 40, 12, 14) })
}

/** Where the three stand in their yard, metres from its middle, and how each is turned. */
export const YARD_JEEPS = [[-27, -4, 0.06], [0, 6, -0.05], [26, -2, 0.1]] as const
function jeepYard(m: Cut, empty: boolean) {
  flat(m, '#b98a57', 0, 0.02, 0, 96, 72)
  flat(m, '#c99c66', 0, 0.04, 0, 90, 66)
  for (const x of [-26, 0, 26]) for (const s of [-1, 1]) flat(m, '#a9794a', x + s * 4, 0.06, 6, 2.4, 60)
  // A long shed along the back, three jeeps out of it, the pump.
  m.box(ink, 0, 7, -25, 82, 14, 14); m.box(cream, 0, 1, -18, 82, 2, 1)
  roof(m, gold, 0, 14, -24, 90, 24, 6)
  for (const x of [-40, -14, 14, 40]) m.box(paper, x, 7, -17.6, 2, 14, 2)
  if (!empty) for (const [x, z, a] of YARD_JEEPS) m.at([x, 0.1, z], a, () => taxi(m), 0.82)
  m.post(red, 40, 4.5, 16, 2.6, 9); m.box(paper, 40, 6, 18, 3.4, 3, 1); m.post(gold, 40, 9.6, 16, 2.6, 1)
  rail(m, [-46, 34], [-13, 34], paper, 8, 4); rail(m, [13, 34], [46, 34], paper, 8, 4)
  rail(m, [-46, -34], [-46, 34], paper, 8, 4); rail(m, [46, -34], [46, 34], paper, 8, 4)
  m.shadowShape((p) => { p.box(ink, 0, 8, -25, 84, 16, 15); if (!empty) for (const [x, z] of YARD_JEEPS) p.box(ink, x, 4, z, 11, 8, 19) })
}

function gunRoom(m: Cut) {
  flat(m, '#c8b08a', 0, 0.02, 0, 46, 46)
  m.box(stone, 0, 8, -3, 34, 16, 28); m.box('#6f7a89', 0, 1.6, -3, 35, 3.2, 29)
  for (let i = 0; i < 9; i++) m.box(i % 2 ? '#a4adba' : '#77828f', ((i * 13) % 30) - 15, 4 + ((i * 5) % 10), 11.3, 5, 2, 0.8)
  m.box('#445061', 0, 17, -3, 38, 2.4, 32)
  m.box(ink, 0, 7, 11.6, 13, 13, 1)
  for (let i = -2; i <= 2; i++) m.box(gold, i * 2.7, 7, 12.3, 0.8, 13, 0.7)
  m.box(red, 0, 21, 8, 24, 5, 1.6); m.box(paper, 0, 21, 9, 15, 1.4, 0.6)
  for (const s of [-1, 1]) m.beam(paper, [s * 8, 20, 9.1], [s * -8, 22, 9.1], 0.9)
  m.shadowShape((p) => p.box(ink, 0, 9, -3, 36, 18, 30))
}

/** Where a road ends at an area: a shelter with the area's flag, a turning ring for the jeeps from the beds. */
function halt(m: Cut) {
  flat(m, '#5d7384', 0, 0.02, -8, 46, 30); flat(m, paper, 0, 0.05, 8, 46, 14)
  m.disc('#e8d9a8', 0, 0.06, -9, 9, 6, 14); m.post(green, 0, 2, -9, 5, 4, 3, 8); m.post('#e8583f', 0, 4.6, -9, 3, 1.6, 2, 8)
  m.box(paper, 0, 6, 10, 30, 12, 7); m.box(glass, 0, 7, 13.7, 24, 7, 0.6)
  roof(m, red, 0, 12, 10, 38, 17, 6)
  for (const s of [-1, 1]) { m.box(gold, s * 15, 5, 17, 1.4, 10, 1.4); flag(m, s * 15, 8, 17, s > 0 ? gold : blue) }
  m.shadowShape((p) => p.box(ink, 0, 8, 10, 34, 15, 11))
}

/** The arch over a riders' gate, `home` blue and `out` red; the jeeps' the same, wider and gold. */
function arch(m: Cut, wide: number, color: string) {
  for (const s of [-1, 1]) { m.box(paper, s * wide, 6, 0, 2.2, 12, 2.2); m.box(color, s * wide, 12.6, 0, 3, 1.4, 3) }
  m.box(color, 0, 11, 0, wide * 2 + 4, 3.4, 1.8)
  m.box(paper, 0, 11, 1, wide * 1.2, 1.2, 0.5)
  m.shadowShape((p) => { p.box(ink, 0, 11, 0, wide * 2 + 4, 3.4, 2); for (const s of [-1, 1]) p.box(ink, s * wide, 6, 0, 2.2, 12, 2.2) })
}

export interface AreaVariant { /** The jeeps' yard without its jeeps: beside a man they are as large as jeeps are, and drawn by themselves (game/areas/jeepTour.ts). */ readonly empty?: boolean; readonly far?: boolean; readonly full?: boolean; readonly home?: boolean; readonly name?: string; /** A crate's colour (CRATE_WOODS). */ readonly wood?: number; /** The plane's tail, in the colours of an animal of his: its body's and its back's. */ readonly tail?: readonly [string, string]; /** Over the nursery's door, the breeds he has named (D390). */ readonly board?: NameBoard }

export const areaPiece = (name: AreaPiece, v: AreaVariant = {}): AssetInstance => drawPiece(lookStock('builder'), name, v)

export function drawPiece(press: Press, name: AreaPiece, v: AreaVariant = {}): AssetInstance {
  const m = new Cut(press)
  switch (name) {
    case 'strip':
      m.at([0, 0.02, 0], PI / 2, () => strip(m, true))
      return instance(m.finish(false))
    case 'hotel': case 'resort': resort(m, !!v.full, !!v.far, v.name); break
    case 'barn': m.at([0, 0, -6], 0, () => stalls(m, true), 1.12); break
    case 'treats': treats(m); break
    case 'rideYard': rideYard(m); break
    case 'lodge': lodge(m); break
    case 'jeepYard': jeepYard(m, v.empty === true); break
    case 'gunRoom': gunRoom(m); break
    case 'halt': halt(m); break
    case 'plane': plane(m, false, v.tail); break
    case 'jeep': taxi(m); break
    case 'openJeep': openJeep(m); break
    case 'rideGate': arch(m, 9, v.home ? blue : red); break
    case 'jeepGate': arch(m, 20, gold); break
    case 'nestHouse': nestHouse(m); break
    case 'incubator': incubator(m); if (v.board) nameBoard(m, v.board); break
    case 'nursery': nursery(m); break
    case 'silo': silo(m); break
    case 'lampHouse': lampHouse(m); if (v.board) nameBoard(m, v.board); break
    case 'crate': return crate(m, v.name, CRATE_INKS[CRATE_WOODS[v.wood ?? 0] ?? 'plain'])
    case 'gorge': nightGorge(m); break
    case 'crag': nightCrag(m); break
    case 'mast': nightMast(m); break
    case 'lookout': nightLookout(m); break
  }
  return instance(m.finish())
}
