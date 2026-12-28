// The gondola's pieces (R288). Two hands drew it; what is kept is the design model's towers, wheel and canopy, whose
// outlines tell low from high and the ride from the zoo's houses at any distance, over the builder's deck and stairs, with
// the builder's cabins, in which one sees who waves.
import { Cut, cream, gold, ink, instance, paper, PI, sea, type Press } from '../ink.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import { flat } from '../terrain.ts'
import { themeCrest } from './themed.ts'
import { GONDOLA, type CabinLook, type GondolaHand, type LineInks } from './seam.ts'

const steel = '#5f7880', boards = '#df9c56', plank = '#f5c682', pane = '#a9e6e1'
/** The canopy's twelve corners, and the middle it stands over: the deck's, not the footprint's, whose front is stairs. */
const EAVE = { x: 18.4, z: 15.6, y: 14.2, over: -3 }

/** Steps of a station's stairs. */
const STEPS = 14
/** `clear`: whether something may stand at a place of the deck, from so high to so high: no post and no rail where a cabin comes in or goes out (R405). */
function station(m: Cut, c: LineInks, clear: (x: number, z: number, low: number, top: number) => boolean = () => true): void {
  const { deckM } = GONDOLA.station
  flat(m, '#e7cd98', 0, 0.05, 0, 46, 46)
  // Legs with room between them, a deck, its edge in the towers' colour.
  for (const x of [-15, 15]) for (const z of [-15, 9]) { m.box(ink, x, 0.6, z, 3, 1.2, 3); m.box(sea, x, 3, z, 1.8, 5, 1.8) }
  m.box(c.towers, 0, deckM - 0.55, -3, 37, 1.1, 31)
  for (let i = 0; i < 10; i++) flat(m, i % 2 ? plank : boards, 0, deckM + 0.02, -16.6 + i * 3, 36, 2.8)
  // Stairs down to the path before it, and rails that stop where the cabins and the stairs are.
  // Each a step a foot takes (R444): they were nine of two thirds of a metre, which only a giant goes up by.
  for (let i = 0; i < STEPS; i++) m.box(i % 2 ? cream : gold, 0, deckM - (i + 1) * (deckM / (STEPS + 1)) - 0.25, 12.5 + (i + 0.5) * (10.4 / STEPS), 11, 0.5, 0.86)
  for (const s of [-1, 1]) {
    // Its rail from the deck down, or from under the cabins' floors where they go out over the stairs.
    const from = [12.6, 14, 16, 18].find((z) => clear(s * 5.8, z, deckM - 1, deckM + 2.2) && clear(s * 5.8, z + 1, deckM - 1, deckM + 2.2)) ?? 18, down = (z: number): number => deckM + 1.6 - ((z - 12.6) * deckM) / 10.4
    m.beam(sea, [s * 5.8, down(from), from], [s * 5.8, 1.6, 23], 0.5)
    m.box(sea, s * 5.8, 1, 22.6, 0.7, 2, 0.7)
    for (const z of [-17.5, -8, 11.4]) if (clear(s * 17.6, z, deckM, deckM + 1.8)) m.box(ink, s * 17.6, deckM + 0.9, z, 0.5, 1.8, 0.5)
    for (const x of [7, 17.6]) if (clear(s * x, 11.6, deckM, deckM + 1.8)) m.box(ink, s * x, deckM + 0.9, 11.6, 0.5, 1.8, 0.5)
    if ([7, 9, 11, 13, 15, 17].every((x) => clear(s * x, 11.6, deckM + 1.4, deckM + 2))) m.beam(paper, [s * 7, deckM + 1.7, 11.6], [s * 17.6, deckM + 1.7, 11.6], 0.36)
  }
  for (const x of [-12, 12]) for (const z of [-13, 7]) if (clear(x, z, deckM, 14)) m.box(paper, x, 10.3, z, 1, 8.6, 1)
  // The canopy: a ride's roof, ringed in the cabins' cloth, a lamp at each corner of its eave.
  const ring = (y: number, share: number): [number, number, number, number, number] => [y, EAVE.x * share, EAVE.z * share, 0, EAVE.over]
  m.lathe((_, row) => [c.towers, c.cabins, paper, c.cabins][row] ?? c.cabins, [ring(EAVE.y, 1), ring(EAVE.y + 0.6, 1), ring(EAVE.y + 1.6, 0.88), ring(EAVE.y + 4.4, 0.57), ring(EAVE.y + 6, 0.03)], 12)
  m.post(c.towers, 0, EAVE.y + 6.9, EAVE.over, 0.32, 2, 0.14)
  m.post(c.lamps, 0, EAVE.y + 8.2, EAVE.over, 0.9, 1, 0.9)
  for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; m.box(c.lamps, EAVE.x * 0.985 * Math.sin(a), EAVE.y - 0.3, EAVE.over + EAVE.z * 0.985 * Math.cos(a), 1.1, 1, 1.1) }
  m.shadowShape((p) => { p.box(ink, 0, 3, -3, 36, 6, 30); p.box(ink, 0, 15.6, EAVE.over, 31, 2.4, 26) })
}

function wheel(m: Cut, c: LineInks): void {
  m.lathe((_, j) => (j % 2 ? c.towers : ink), [[9.55, 2.62, 2.62], [9.78, 3.2, 3.2], [10.22, 3.2, 3.2], [10.46, 2.62, 2.62]], 16)
  m.disc(c.cabins, 0, 10.5, 0, 2.48, 2.48, 16)
  m.disc(c.lamps, 0, 10.58, 0, 0.48, 0.48, 12)
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 4, x = Math.sin(a) * 2.45, z = Math.cos(a) * 2.45; m.beam(ink, [-x, 10.57, -z], [x, 10.57, z], 0.16, 0.14) }
  m.post(c.towers, 0, 12.4, 0, 0.42, 3.8)
}

function tower(m: Cut, high: boolean, c: LineInks, gauge: number = GONDOLA.gaugeM): void {
  const h = GONDOLA.headM[high ? 'high' : 'low']
  m.box(steel, 0, 0.55, 0, 5.2, 1.1, 5.2)
  if (!high) {
    // A broad gantry one can see through, drawn in to a slim neck before a cabin's floor is reached: it had gone through both legs on its way past (R405).
    const neck = h - 7.5
    for (const x of [-1, 1]) { m.beam(c.towers, [x * 2.45, 1, 0], [x * 0.62, neck, 0], 0.9, 0.9); m.box(c.towers, x * 0.5, (neck + h) / 2, 0, 0.55, h - neck, 0.8); m.beam(paper, [x * 2.45, 1.15, -1.8], [x * 0.7, neck, -0.5], 0.3) }
    m.box(paper, 0, neck - 0.1, 0, 3, 0.4, 1.65)
    for (const s of [-1, 1]) m.beam(c.towers, [s * 2.2, 2.4, 0], [-s * 0.95, neck - 0.6, 0], 0.27)
  } else {
    // A mast that tapers, stayed at its four corners, with a light on its head.
    m.lathe((_, j) => (j % 2 ? c.towers : paper), [[1.2, 2.45, 2.45], [3.1, 2.1, 2.1], [16.8, 1.05, 1.05], [18.6, 0.58, 0.58], [27, 0.48, 0.48]], 8)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.beam(c.towers, [sx * 2.45, 1.2, sz * 2.35], [sx * 0.72, h - 9.6, sz * 0.72], 0.28)
    m.box(c.lamps, 0, h + 0.95, 0, 0.9, 0.75, 0.9)
    m.post(c.lamps, 0, h + 1.7, 0, 0.22, 0.9, 0.12)
  }
  // Its arms over the cables: a cabin on its way up from here went through them with its roof (R405).
  m.box(c.towers, 0, h + 0.35, 0, gauge * 2 + 2.7, 0.7, 1.35)
  for (const s of [-1, 1]) {
    m.box(ink, s * gauge, h + 0.3, 0, 0.6, 0.6, 2.8)
    for (const z of [-0.8, 0.8]) m.box(ink, s * gauge, h + 0.45, z, 0.9, 0.9, 0.9)
    m.box(c.lamps, s * (gauge + 0.95), h + 0.35, 0, 0.85, 0.75, 1.5)
  }
  // Its ladder, up the middle to under the cabins.
  const till = high ? h - 9.8 : h - 8.2
  for (const x of [-0.5, 0.5]) m.beam(c.towers, [x, 1.1, 2.35], [x, till, 2.35 - (high ? 1 : 1.4)], 0.17)
  for (let y = 2; y < till; y += 1.45) m.box(c.lamps, 0, y, 2.35 - ((high ? 1 : 1.4) * (y - 1.1)) / (till - 1.1), 1.05, 0.16, 0.16)
  m.shadowShape((p) => {
    if (high) p.box(ink, 0, h / 2, 0, 2.8, h, 2.8)
    else p.box(ink, 0, h / 2, 0, 5.3, h, 1.5)
    p.box(ink, 0, h - 0.6, 0, 9, 1.3, 1.5)
  })
}

const SIDES = 8
function cabin(press: Press, look: CabinLook, c: LineInks, crest?: SpeciesId) {
  const m = new Cut(press)
  m.box(ink, 0, 0, 0, 0.8, 0.5, 1.6)
  m.box(ink, 0, -0.55, 0, 0.35, 1, 0.35)
  if (look === 'chair') {
    m.box(ink, 0, -1.1, 0, 4, 0.25, 0.3)
    for (const s of [-1, 1]) m.box(ink, s * 1.9, -2.3, -0.2, 0.25, 2.6, 0.25)
    m.box(c.cabins, 0, -3.5, 0.1, 4, 0.4, 1.7)
    m.box(c.cabins, 0, -2.8, -0.75, 4, 1.4, 0.3)
    m.box(c.lamps, 0, -2.75, 1, 4, 0.2, 0.2)
  } else {
    const glass = look === 'glass', wall = glass ? pane : c.cabins
    // A tub with its corners off, seen inside and out; a pale belt at the waist; posts; a small round roof one sees in under.
    const tub: [number, number, number][] = [[-4.25, 1.35, 2], [-3.85, 2.05, 2.85], [-2.75, 2.05, 2.85], [-2.45, 2.05, 2.85]]
    m.lathe((_, row) => (row === 2 ? paper : row === 0 ? c.cabins : wall), tub, SIDES, false)
    m.lathe(wall, [[-2.45, 1.85, 2.62], [-3.95, 1.85, 2.62]], SIDES, false)
    m.disc(glass ? '#c9f1ee' : plank, 0, -3.93, 0, 1.9, 2.7, SIDES)
    for (const x of [-1.55, 1.55]) for (const z of [-1.95, 1.95]) m.box(paper, x, -1.95, z, 0.22, 1.1, 0.22)
    m.lathe((_, row) => (row === 0 ? paper : c.cabins), [[-1.45, 2.05, 2.8], [-1.2, 2.05, 2.8], [-0.95, 1.15, 1.7]], SIDES)
    m.box(c.lamps, 0, -3.2, 2.78, 0.75, 0.5, 0.2)
  }
  if (crest) themeCrest(m, crest, look === 'chair')
  return instance(m.finish())
}

/**
 * Where people stand in a cabin with a roof: at the sill on the side the plan is seen from, or the roof would hide them. Angles from
 * that side, how near the wall, the wall's own half width and length, and metres over the floor: head and shoulders over the sill.
 */
const SILL = { angles: [-0.42, 0.42, -1.1, 1.1], share: 0.8, half: [1.85, 2.62], up: 0.45 } as const
/** Side by side on a chair, their feet hanging. */
const CHAIR = { x: [-1.2, 0, 1.2], y: -4.1, z: 0.3 } as const
const seat: GondolaHand['seat'] = (look, k, facing, scale) => {
  const sin = Math.sin(facing), cos = Math.cos(facing)
  if (look === 'chair') {
    const x = CHAIR.x[k % CHAIR.x.length]!
    return { x: (cos * x + sin * CHAIR.z) * scale, y: CHAIR.y * scale, z: (cos * CHAIR.z - sin * x) * scale, facing }
  }
  const a = PI / 4 + SILL.angles[k % SILL.angles.length]!, x = Math.sin(a), z = Math.cos(a)
  const r = (SILL.share * scale) / Math.hypot((cos * x - sin * z) / SILL.half[0], (sin * x + cos * z) / SILL.half[1])
  return { x: x * r, y: (SILL.up - GONDOLA.hangM) * scale, z: z * r, facing: a }
}

export const gondola: GondolaHand = {
  station, wheel, tower, cabin,
  seat,
  cable: { ink: '#2b4650', wide: 0.45 },
}
