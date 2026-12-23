// A bright 1960s gondola for the builder's hand.  The pieces are deliberately
// graphic at a distance, with open frames that keep the park visible through them.
import { Cut, cream, gold, ink, instance, loft, mint, paper, PI, type Press, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { GONDOLA, type CabinLook, type GondolaHand, type LineInks } from './seam.ts'

const steel = '#5f7880'
const paleGlass = '#a9e6e1'

function roofPanel(m: Cut, c: LineInks) {
  // A four-sided tent roof reads as a ride canopy from the whole park.  Its
  // raised ridge gives it a silhouette unlike the zoo's square buildings.
  const e = 17.2, z = 14.2, y = 14.5
  const ridge: V[] = [[-8.2, 19.4, 0], [8.2, 19.4, 0]]
  m.quad(c.cabins, [-e, y, -z], [e, y, -z], ridge[1]!, ridge[0]!)
  m.quad(c.cabins, [e, y, z], [-e, y, z], ridge[0]!, ridge[1]!)
  m.quad(c.cabins, [e, y, -z], [e, y, z], ridge[1]!, [8.2, 19.4, 0])
  m.quad(c.cabins, [-e, y, z], [-e, y, -z], [-8.2, 19.4, 0], ridge[0]!)
  // A cream stripe catches the brochure light on the two long slopes.
  m.quad(paper, [-e + 1.2, y + 0.03, -z + 0.7], [e - 1.2, y + 0.03, -z + 0.7], [7.3, 19.1, 0], [-7.3, 19.1, 0])
  m.quad(paper, [e - 1.2, y + 0.03, z - 0.7], [-e + 1.2, y + 0.03, z - 0.7], [-7.3, 19.1, 0], [7.3, 19.1, 0])
  m.box(c.towers, 0, 19.45, 0, 17.4, 0.55, 0.75)
  for (const s of [-1, 1]) {
    m.box(c.towers, s * 17.1, 14.35, 0, 0.7, 0.9, 28.2)
    m.box(c.towers, 0, 14.35, s * 14.05, 33.6, 0.9, 0.7)
  }
}

function station(m: Cut, c: LineInks): void {
  const { deckM } = GONDOLA.station
  // The paving is only a quiet footprint.  The raised deck and its four open
  // legs leave enough daylight for guests to stand underneath.
  flat(m, '#c8b47c', 0, 0.03, 0, 46, 46)
  for (const x of [-15, 15]) for (const z of [-12, 12]) {
    m.box(c.towers, x, 2.75, z, 2.1, 5.5, 2.1)
    m.box(ink, x, 5.48, z, 2.35, 0.34, 2.35)
  }
  m.box(c.towers, 0, deckM - 0.35, 0, 36, 0.7, 30)
  for (let i = 0; i < 9; i++) {
    const z = 12.8 + i * 1.28
    m.box(i % 2 ? cream : gold, 0, 0.58 + i * 0.59, z, 10.8 - i * 0.42, 0.34, 1.18)
  }
  // Handrails stop short of the cabin band, leaving every side open from y 6 to 13.
  for (const s of [-1, 1]) {
    for (const z of [-13.8, 9.8]) m.box(c.towers, s * 17.3, 7.15, z, 0.5, 2.25, 0.5)
    m.beam(c.towers, [s * 17.3, 7.95, -13.8], [s * 17.3, 7.95, 9.8], 0.42)
  }
  for (const z of [-13.8, 9.8]) m.beam(c.towers, [-17.3, 7.95, z], [17.3, 7.95, z], 0.42)
  // Four thin uprights carry the canopy while keeping its middle transparent.
  for (const x of [-15.5, 15.5]) for (const z of [-12.5, 12.5]) {
    m.box(c.towers, x, 10.45, z, 0.72, 8.1, 0.72)
    m.box(c.lamps, x, 14.25, z, 1.05, 0.5, 1.05)
  }
  roofPanel(m, c)
  for (const x of [-12, -4, 4, 12]) {
    m.box(c.lamps, x, 14.75, 12.9, 0.9, 0.9, 0.9)
    m.box(c.lamps, x, 14.75, -12.9, 0.9, 0.9, 0.9)
  }
  m.shadowShape((p) => {
    p.box(ink, 0, 3, 0, 34, 6, 28)
    p.box(ink, 0, 15.5, 0, 34, 1.2, 28)
  })
}

function wheel(m: Cut, c: LineInks): void {
  // The bull wheel is a shallow, coloured disc with a dark tire and eight spokes.
  m.lathe((_, j) => j % 2 ? c.towers : ink, [[9.55, 2.62, 2.62], [9.78, 3.2, 3.2], [10.22, 3.2, 3.2], [10.46, 2.62, 2.62]], 16)
  m.disc(c.cabins, 0, 10.5, 0, 2.48, 2.48, 16)
  m.disc(c.lamps, 0, 10.58, 0, 0.48, 0.48, 12)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    m.beam(ink, [0, 10.57, 0], [Math.sin(a) * 2.45, 10.57, Math.cos(a) * 2.45], 0.16, 0.14)
  }
  m.post(c.towers, 0, 12.05, 0, 0.42, 3.1, 0.42, 8)
  // A short guide makes the +Z cable leave the wheel legibly at close range.
  m.beam(ink, [0, 10.1, 2.7], [0, 10.1, 5.2], 0.18)
}

function sheave(m: Cut, x: number, y: number, c: LineInks) {
  m.at([x, y, 0], 0, () => {
    m.lathe(ink, [[-0.22, 0.72, 0.72], [-0.08, 0.95, 0.95], [0.08, 0.95, 0.95], [0.22, 0.72, 0.72]], 10)
    m.disc(c.lamps, 0, 0, 0, 0.44, 0.44, 10)
  }, 1, 0, PI / 2)
}

function ladder(m: Cut, h: number, c: LineInks, z = 2.35) {
  const x = -2.25
  m.beam(c.towers, [x - 0.48, 1.1, z], [x - 0.48, h - 1.35, z], 0.17, 0.17)
  m.beam(c.towers, [x + 0.48, 1.1, z], [x + 0.48, h - 1.35, z], 0.17, 0.17)
  for (let y = 2; y < h - 1.5; y += 1.45) m.box(c.lamps, x, y, z, 1.05, 0.16, 0.16)
}

function tower(m: Cut, high: boolean, c: LineInks): void {
  const h = GONDOLA.headM[high ? 'high' : 'low']
  m.box(steel, 0, 0.55, 0, 5.2, 1.1, 5.2)
  if (!high) {
    // Low posts are a broad, cheerful gantry with a clear rectangular opening.
    for (const x of [-2.25, 2.25]) {
      m.box(c.towers, x, h / 2 - 0.1, 0, 1.0, h - 1.4, 1.0)
      m.beam(paper, [x, 1.15, -1.8], [x * 0.7, h - 1.5, -0.7], 0.3)
    }
    m.box(c.towers, 0, h - 0.55, 0, 9.0, 1.1, 1.35)
    m.box(paper, 0, h - 1.45, 0, 7.15, 0.35, 1.65)
    m.beam(c.towers, [-2.25, 3.1, 0], [2.25, h - 1.45, 0], 0.27)
    m.beam(c.towers, [2.25, 3.1, 0], [-2.25, h - 1.45, 0], 0.27)
  } else {
    // High posts are a slender four-sided lattice, with an unmistakable crown.
    m.lathe((_, j) => j % 2 ? c.towers : paper, [[1.2, 2.45, 2.45], [3.1, 2.1, 2.1], [23.8, 0.88, 0.88], [25.7, 0.7, 0.7]], 8)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      m.beam(c.towers, [sx * 2.45, 1.2, sz * 2.35], [sx * 0.72, h - 1.3, sz * 0.72], 0.28)
      m.beam(paper, [sx * 2.1, 7.5, sz * 2.05], [sx * 0.95, 18.3, sz * 0.95], 0.18)
    }
    m.box(c.towers, 0, h - 0.55, 0, 9.2, 1.05, 1.3)
    m.box(c.lamps, 0, h + 0.3, 0, 0.9, 0.75, 0.9)
    m.post(c.lamps, 0, h + 1.05, 0, 0.22, 0.9, 0.12, 8)
  }
  for (const s of [-1, 1]) {
    m.box(ink, s * GONDOLA.gaugeM, h - 0.1, 0, 0.48, 0.54, 2.4)
    sheave(m, s * GONDOLA.gaugeM, h + 0.02, c)
    m.box(c.lamps, s * 4.15, h - 0.47, 0, 0.72, 0.72, 0.72)
  }
  ladder(m, h, c)
  m.shadowShape((p) => {
    if (high) p.box(ink, 0, h / 2, 0, 2.8, h, 2.8)
    else { p.box(ink, 0, h / 2, 0, 5.3, h, 1.5); p.box(ink, 0, h - 0.6, 0, 9, 1.3, 1.5) }
  })
}

function grip(m: Cut) {
  m.box(ink, 0, -0.2, 0, 0.72, 0.45, 0.9)
  m.post(steel, 0, -0.65, 0, 0.19, 0.72, 0.19, 8)
  m.beam(steel, [-0.68, -0.92, 0], [0.68, -0.92, 0], 0.16, 0.16)
}

function shell(m: Cut, c: LineInks, glassy: boolean) {
  const body = glassy ? paleGlass : c.cabins
  loft(
    m,
    [
      [-2.42, -3.42, 0.68, 0.48],
      [-2.05, -3.12, 1.62, 0.92],
      [2.05, -3.12, 1.62, 0.92],
      [2.42, -3.42, 0.68, 0.48],
    ],
    (row) => row === 1 ? body : c.cabins,
    10,
  )
  // The upper half is mostly air.  Thin uprights and a small cap frame heads and arms.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 1.45, z = sz * 2.05
    m.beam(c.cabins, [x, -2.35, z], [sx * 1.02, -1.05, sz * 1.72], 0.16, 0.16)
    m.box(paper, x, -2.05, z, 0.22, 0.22, 0.22)
  }
  m.box(c.cabins, 0, -1.18, 0, 2.15, 0.25, 2.65)
  m.box(c.lamps, 0, -3.03, 2.47, 0.62, 0.42, 0.14)
  if (glassy) {
    for (const sz of [-1, 1]) m.box(mint, 0, -2.95, sz * 2.19, 2.62, 0.82, 0.12)
    for (const sx of [-1, 1]) m.box(mint, sx * 1.57, -2.95, 0, 0.12, 0.82, 4.15)
  }
}

function cabin(press: Press, look: CabinLook, c: LineInks) {
  const m = new Cut(press)
  grip(m)
  if (look === 'chair') {
    // A three-place open bench, with a bright safety bar in front and feet free below.
    m.box(c.cabins, 0, -2.72, 0.05, 3.55, 0.42, 1.12)
    m.box(c.towers, 0, -2.98, -0.42, 3.45, 0.18, 0.16)
    for (const x of [-1.48, 1.48]) {
      m.beam(c.cabins, [x, -1.0, 0], [x, -2.52, 0], 0.18, 0.18)
      m.beam(c.cabins, [x, -2.82, 0], [x, -4.02, 0], 0.18, 0.18)
    }
    m.box(c.lamps, 0, -2.08, 0.82, 3.35, 0.2, 0.2)
    m.box(paper, 0, -1.2, -0.4, 2.75, 0.18, 0.18)
  } else {
    shell(m, c, look === 'glass')
  }
  return instance(m.finish())
}

export const handA: GondolaHand = {
  station,
  wheel,
  tower,
  cabin,
  seats: {
    closed: [
      { x: -1.05, z: 1.2, facing: 0.45 },
      { x: 1.05, z: 1.2, facing: -0.45 },
      { x: -1.05, z: -1.25, facing: 2.65 },
      { x: 1.05, z: -1.25, facing: -2.65 },
    ],
    glass: [
      { x: -1.05, z: 1.2, facing: 0.45 },
      { x: 1.05, z: 1.2, facing: -0.45 },
      { x: 0, z: -1.25, facing: 3.0 },
    ],
    chair: [
      { x: -1.15, z: 0.05, facing: 0 },
      { x: 0, z: 0.05, facing: 0 },
      { x: 1.15, z: 0.05, facing: 0 },
    ],
  },
  chairM: -4.15,
  cable: { ink: '#294b54', wide: 0.38 },
}
