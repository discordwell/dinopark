// The gondola by the builder's own hand: plain, sound pieces in the brochure's inks.
import { Cut, cream, gold, ink, instance, paper, sea, type Press, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { GONDOLA, type CabinLook, type GondolaHand, type LineInks } from './seam.ts'

const boards = '#df9c56', plank = '#f5c682', steel = '#5d7f8c', pale = '#d9e4e2'

function station(m: Cut, c: LineInks): void {
  const { deckM } = GONDOLA.station
  flat(m, '#e7cd98', 0, 0.05, 0, 46, 46)
  // Legs with room between them, a deck, its edge in the line's colour.
  for (const x of [-15, 15]) for (const z of [-15, 9]) { m.box(ink, x, 0.6, z, 3, 1.2, 3); m.box(sea, x, 3, z, 1.8, 5, 1.8) }
  m.box(c.towers, 0, deckM - 0.55, -3, 37, 1.1, 31)
  for (let i = 0; i < 10; i++) flat(m, i % 2 ? plank : boards, 0, deckM + 0.02, -16.6 + i * 3, 36, 2.8)
  // Stairs down to the path before it.
  for (let i = 0; i < 9; i++) { const y = deckM - (i + 1) * (deckM / 10), z = 13.4 + i * 1.05; m.box(cream, 0, y - 0.1, z, 11, 0.5, 1.2) }
  for (const s of [-1, 1]) { m.beam(sea, [s * 5.8, deckM + 1.6, 12.6], [s * 5.8, 1.6, 23], 0.5); m.box(sea, s * 5.8, 1, 22.6, 0.7, 2, 0.7) }
  // The rail stops where the cabins and the stairs are.
  for (const s of [-1, 1]) for (const z of [-17.5, -8, 11.4]) m.box(ink, s * 17.6, deckM + 0.9, z, 0.5, 1.8, 0.5)
  // Four posts and a hipped roof in two colours over the wheel.
  for (const x of [-13, 13]) for (const z of [-14, 8]) m.box(paper, x, 10.2, z, 1.1, 8.4, 1.1)
  const eave = 14, top = 20
  const corner = (x: number, z: number, y = eave): V => [x * 17, y, z * 15 - 3]
  const ridge = (x: number): V => [x * 7, top, -3]
  m.quad(c.cabins, corner(-1, 1), corner(1, 1), ridge(1), ridge(-1))
  m.quad(c.cabins, corner(1, -1), corner(-1, -1), ridge(-1), ridge(1))
  m.tri(paper, corner(1, 1), corner(1, -1), ridge(1))
  m.tri(paper, corner(-1, -1), corner(-1, 1), ridge(-1))
  m.box(ink, 0, eave - 0.3, -3, 34.4, 0.7, 30.4)
  for (const s of [-1, 1]) m.box(c.lamps, s * 7, top + 0.8, -3, 1.6, 1.6, 1.6)
  for (const x of [-15, -5, 5, 15]) m.box(c.lamps, x, eave - 1.2, 12, 1.2, 1.2, 1.2)
  m.shadowShape((p) => { p.box(ink, 0, 3, -3, 36, 6, 30); p.box(ink, 0, 15, -3, 34, 3, 30) })
}

function wheel(m: Cut, c: LineInks): void {
  m.lathe((_, j) => [ink, c.towers, ink][j] ?? ink, [[9.6, 2.6, 2.6], [9.8, 3.2, 3.2], [10.2, 3.2, 3.2], [10.4, 2.6, 2.6]], 14)
  m.post(ink, 0, 12, 0, 0.9, 4)
  for (const s of [-1, 1]) m.beam(steel, [s * 3.2, 10.6, 1], [s * 3.2, 10.6, 17], 0.7)
}

function tower(m: Cut, high: boolean, c: LineInks): void {
  const h = GONDOLA.headM[high ? 'high' : 'low']
  m.box('#9fb0ae', 0, 0.7, 0, 5.4, 1.4, 5.4)
  // A tapering mast in bands, its arm across the line and the sheaves on it.
  m.lathe((_, j) => (j % 2 ? c.towers : pale), Array.from({ length: high ? 6 : 4 }, (_, i): [number, number, number] => { const n = high ? 5 : 3, k = i / n; return [1.4 + k * (h - 2), 1.7 - 0.8 * k, 1.7 - 0.8 * k] }), 8)
  m.box(c.towers, 0, h - 0.9, 0, 9.4, 1.1, 1.6)
  for (const s of [-1, 1]) {
    m.box(ink, s * GONDOLA.gaugeM, h - 0.25, 0, 0.9, 0.7, 3.6)
    m.box(c.lamps, s * 5.2, h - 0.6, 0, 1, 1, 1)
    m.beam(sea, [s * 3.6, h - 1.4, 0], [0, h - 4.4, 0], 0.5)
  }
  for (const z of [1.5, 2.3]) m.box(ink, z === 1.5 ? -0.6 : 0.6, h / 2, 2, 0.24, h - 3, 0.24)
  for (let y = 2; y < h - 2; y += 1.6) m.box(ink, 0, y, 2, 1.2, 0.2, 0.2)
  m.shadowShape((p) => { p.box(ink, 0, h / 2, 0, 2, h, 2); p.box(ink, 0, h - 0.8, 0, 9.4, 1, 1.6) })
}

function cabin(press: Press, look: CabinLook, c: LineInks) {
  const m = new Cut(press)
  m.box(ink, 0, 0, 0, 0.8, 0.5, 1.6)
  m.box(ink, 0, -0.55, 0, 0.35, 1, 0.35)
  if (look === 'chair') {
    m.box(ink, 0, -1.1, 0, 4, 0.25, 0.3)
    for (const s of [-1, 1]) m.box(ink, s * 1.9, -2.3, -0.2, 0.25, 2.6, 0.25)
    m.box(c.cabins, 0, -3.5, 0.1, 4, 0.4, 1.7)
    m.box(c.cabins, 0, -2.8, -0.75, 4, 1.4, 0.3)
    m.box(gold, 0, -2.75, 1, 4, 0.2, 0.2)
  } else {
    m.box(look === 'glass' ? '#9fe3e6' : c.cabins, 0, -3.95, 0, 3.6, 0.3, 5)
    // Its sides to the waist, thin posts, and a roof small enough to see in under.
    for (const s of [-1, 1]) { m.box(c.cabins, s * 1.72, -3.2, 0, 0.22, 1.4, 5); m.box(c.cabins, 0, -3.2, s * 2.42, 3.6, 1.4, 0.22) }
    for (const x of [-1.7, 1.7]) for (const z of [-2.4, 2.4]) m.box(paper, x, -2.1, z, 0.25, 1.4, 0.25)
    m.box(paper, 0, -1.32, 0, 3.9, 0.22, 5.3)
    m.box(c.cabins, 0, -1.12, 0, 2.6, 0.28, 3.8)
    m.box(c.lamps, 0, -3.1, 2.6, 0.7, 0.5, 0.2)
  }
  return instance(m.finish())
}

export const handB: GondolaHand = {
  station, wheel, tower, cabin,
  seats: {
    closed: [{ x: -1.1, z: 1.4, facing: 0.5 }, { x: 1.1, z: 1.2, facing: -0.6 }, { x: -1, z: -1.2, facing: 2.4 }, { x: 1, z: -1.4, facing: -2.6 }],
    glass: [{ x: -1.1, z: 1.4, facing: 0.5 }, { x: 1.1, z: 1.2, facing: -0.6 }, { x: 0, z: -1.4, facing: 3 }],
    chair: [{ x: -1.2, z: 0.3, facing: 0 }, { x: 0, z: 0.3, facing: 0 }, { x: 1.2, z: 0.3, facing: 0 }],
  },
  chairM: -4.1,
  cable: { ink: '#2b4650', wide: 0.5 },
}
