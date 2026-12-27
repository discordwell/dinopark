import { cream, gold, ink, paper, sea, type Cut } from '../ink.ts'
import { flat } from '../terrain.ts'
import { COASTER_ART, type CoasterHand, type CoasterInks } from './seam.ts'

const deck = COASTER_ART.station.deckM
const postsAt = [-18.6, -9, 9, 18.6]
const sides = [-1, 1]
const wood = '#cb8046', boards = '#f4bd78'

// Three hills cut out of the skyline, with the high one over the stairs.
const middle = [
  [-17, 18.7], [-14, 18], [-11, 15], [-9, 14.4],
  [-7, 15.7], [-5, 19.5], [-2.8, 21.8], [0, 22.6],
  [2.8, 21.8], [5, 19.5], [7, 15.7], [9, 14.4], [11, 15], [14, 18], [17, 18.7],
] as const
/** Where its two ends come down. By day it stops short of the deck, cut off high: a train that climbs out of the station goes through nothing (R405). */
const ends = { whole: [[21, 17.3], [23, 14.7]], short: [[19.6, 18]] } as const
const back = -21, front = 1.5

function pennant(m: Cut, x: number, y: number, c: CoasterInks) {
  m.at([x, y, -10], 0.56, () => {
    m.box(ink, 0, 2.9, 0, 0.39, 6.3, 0.39)
    m.box(gold, 0, 6.25, 0, 0.74, 0.74, 0.74)
    m.quad(c.train, [0, 3.04, 0], [3.5, 3.36, 0.38], [3.5, 5.77, 0.38], [0, 5.92, 0])
    m.tri(c.rails, [3.5, 3.36, 0.38], [7, 4.6, -0.34], [3.5, 5.77, 0.38])
  }, x ? 0.88 : 1.18)
}

// A winged star on the brow, the same sparkle as the front car.
function badge(m: Cut, c: CoasterInks) {
  m.at([0, 21.35, front + 0.26], 0, () => {
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const y = 0.56 - j * 1.04, x = s * (7.8 - j * 1.24)
        m.quad(j === 1 ? paper : c.rails, [0, y, 0], [x - s * 0.82, y + 0.71, 0], [x, y + 1.66, 0], [0, y + 0.88, 0])
      }
    }
    m.at([0, 0, 0.22], 0, () => {
      m.disc(ink, 0, 0, 0, 3.65, 3.65, 12)
      m.disc(gold, 0, 0.08, 0, 3.14, 3.14, 12)
    }, 1, 0, Math.PI / 2)
    for (const s of sides) {
      m.tri(paper, [-1.05, 0, 0.36], [1.05, 0, 0.36], [0, s * 2.87, 0.36])
      m.tri(paper, [0, -1.05, 0.4], [0, 1.05, 0.4], [s * 2.87, 0, 0.4])
    }
  })
}

/** The three hills of its roof on their own, over a deck at `COASTER_ART.station.deckM` (night.ts stands them whole over a platform of its own). */
export function awning(m: Cut, c: CoasterInks, till: keyof typeof ends = 'whole', clear: Clear = () => true) {
  const down = ends[till], hills = [...[...down].reverse().map(([x, y]) => [-x, y] as const), ...middle, ...down]
  const [wide, eave] = down.at(-1)!
  const contrast = c.train === paper ? sea : paper
  const cloth = [c.train, contrast, c.train, contrast, c.train]
  const lamp = c.rails === paper ? gold : paper
  for (let i = 1; i < hills.length; i++) {
    const [x, y] = hills[i - 1]!, [u, v] = hills[i]!
    cloth.forEach((color, j) => {
      const a = back + j * 4.5, b = a + 4.5
      m.quad(color, [x, y, b], [u, v, b], [u, v, a], [x, y, a])
    })
    for (const z of [back, front]) {
      m.quad(c.rails, [x, y, z], [u, v, z], [u, v - 1.49, z], [x, y - 1.49, z])
      m.quad(ink, [x, y - 1.49, z], [u, v - 1.49, z], [u, v - 1.8, z], [x, y - 1.8, z])
      m.panel(lamp, (x + u) / 2, (y + v) / 2 - 0.75, z + Math.sign(z) * 0.06, 0.61, 0.61)
    }
    m.quad(cream, [x, y - 1.8, back], [u, v - 1.8, back], [u, v - 1.8, front], [x, y - 1.8, front])
  }
  for (const s of sides) {
    const x = s * wide
    m.quad(c.rails, [x, eave - 1.8, back], [x, eave - 1.8, front], [x, eave, front], [x, eave, back])
    m.at([x + s * 0.04, eave - 0.9, (back + front) / 2], s * Math.PI / 2, () => {
      for (let i = 0; i < 8; i++) m.panel(lamp, (i - 3.5) * 2.8, 0, 0, 0.61, 0.61)
    })
    if (clear(s * 17, -10, 18.6, 25)) pennant(m, s * 17, 18.6, c)
  }
  if (clear(0, -10, 22.5, 31)) pennant(m, 0, 22.5, c)
  badge(m, c)
}

function stairs(m: Cut, c: CoasterInks) {
  const step = deck / 12
  for (let i = 0; i < 12; i++) {
    const z = 12 + i, y = deck - i * step
    m.panel(wood, 0, y - step / 2, z + (i ? 0 : 0.02), 13, step)
    flat(m, i % 2 ? boards : cream, 0, Math.max(0.04, y - step), z + 0.5, 13, 1)
  }
  for (const s of sides) {
    const x = 6.5 * s
    m.tri(wood, [x, 0, 12], [x, deck, 12], [x, 0, 24])
    m.beam(c.posts, [x, deck - 0.13, 12], [x, 0.3, 23.7], 0.62)
    m.beam(c.rails, [x, deck + 1.68, 12], [x, 1.85, 23.7], 0.42)
    for (const t of [0, 0.5, 1]) m.box(ink, x, deck * (1 - t) + 0.93, 12 + 11.7 * t, 0.52, 1.86, 0.52)
  }
}

// The pier piles and canopy uprights are bedded into a beam at each end.
function upright(m: Cut, color: string, x: number, z: number, low: number, high: number, width: number) {
  const r = width / 2
  for (const s of sides) {
    const a = x + s * r, b = z + s * r
    m.quad(color, [a, low, z - r], [a, high, z - r], [a, high, z + r], [a, low, z + r])
    m.quad(color, [x - r, low, b], [x - r, high, b], [x + r, high, b], [x + r, low, b])
  }
}

type Clear = (x: number, z: number, low: number, top: number) => boolean
function platform(m: Cut, c: CoasterInks, clear: Clear) {
  // Two separate platforms with the loading gauge open between them.
  m.box(c.posts, 0, deck - 0.61, 1.6, 44, 1.2, 20.8)
  m.box(c.posts, 0, deck - 0.61, -18.1, 44, 1.2, 5.8)
  for (let i = 0; i < 22; i++) {
    const x = 2 * i - 21
    flat(m, i % 2 ? '#eeac66' : boards, x, deck, 1.6, 2, 20.72)
  }
  flat(m, boards, 0, deck, -18.1, 44, 5.8)
  // Seven painted boarding arrows, one at each car.
  for (let k = -3; k <= 3; k++) {
    const x = k * COASTER_ART.carM
    for (const s of sides) m.quad(paper, [x, deck + 0.04, -4.65], [x + 1.66 * s, deck + 0.04, -3.17],
      [x + 1.66 * s, deck + 0.04, -2.28], [x, deck + 0.04, -3.76])
  }
  for (const s of sides) flat(m, c.train, s * 14.15, deck + 0.03, 10.1, 13.84, 0.68)
  for (const z of [-15.85, -8.15]) {
    flat(m, ink, 0, deck + 0.03, z, 44, 1)
    if (z > -12) for (let x = -20; x <= 20; x += 4) flat(m, gold, x, deck + 0.06, z, 2.45, 1.02)
  }
  // Long stringers pick up the track below the cars.
  for (const s of sides) m.box(ink, 0, 2.63, COASTER_ART.trackZ + s * COASTER_ART.gaugeM, COASTER_ART.station.side, 0.72, 1.05)
  for (const x of postsAt) {
    for (const z of [-19.4, -6.72, 10.6]) upright(m, wood, x, z, 0, 3.56, 1.45)
    m.box(c.posts, x, 1.94, -13.1, 1.2, 0.76, 14)
    const y = Math.abs(x) === 9 ? 12.7 : 16.3
    m.box(c.posts, x, y - 0.24, -9.9, 1, 0.87, 21.4)
    for (const z of [-19.4, -7.39]) {
      // None where a train comes in round a bend.
      if (!clear(x, z, deck, y)) continue
      upright(m, c.posts, x, z, deck, y, 0.95)
      upright(m, c.rails, x, z, deck, deck + 1.4, 1.25)
      flat(m, c.rails, x, deck + 1.4, z, 1.25, 1.25)
      m.beam(c.posts, [x, y - 4, z], [x, y - 0.45, z + (z < -12 ? 4 : 6)], 0.58)
    }
  }
  for (const s of sides) {
    const x = 21.5 * s
    for (const z of [-7, 2.5, 11.8, -20.5]) m.box(ink, x, deck + 0.88, z, 0.52, 1.88, 0.52)
    m.box(paper, x, deck + 1.66, 2.4, 0.4, 0.42, 19.2)
    m.box(paper, s * 14, deck + 1.66, 11.8, 15, 0.42, 0.4)
  }
  m.box(paper, 0, deck + 1.66, -20.5, 43.4, 0.42, 0.4)
}

export const station: CoasterHand['station'] = (m, _style, c, clear = () => true) => {
  platform(m, c, clear)
  stairs(m, c)
  awning(m, c, 'short', clear)
}
