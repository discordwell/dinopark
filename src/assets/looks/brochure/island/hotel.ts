/** The hotels of the island and the stop on its road, seen from above. A hotel has the same house whichever kind it is, two wings and a tower on 72 by 58 m, for the night builds it by that; its roofs, colours and trimmings are its kind's. */
import { Cut, blue, cream, glass, gold, ink, lemon, mint, orange, paper, PI, red, sea, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { flag, roof, roofSign, roofSignWide, shade } from './arrival.ts'
import { palm } from './land.ts'

/** How many kinds of hotel there are; 0 is the first one, as it came with the island. */
export const HOTELS = 4

/** `full`: its rooms are taken; `far`: drawn for the map; `name`: on its roof; `kind`: 0 to HOTELS - 1. */
export function resort(m: Cut, full: boolean, far: boolean, name?: string, kind = 0) {
  if (name !== undefined) roofSign(m, name)
  flat(m, paper, 0, 0.017, 0, 72, 58)
  if (kind === 1 || kind === 2 || kind === 3) return poolHotel(m, kind, full, far, name)

  m.disc(glass, 0, 0.028, 15, 21, 11, 18)
  m.disc('#0ad2e6', 0, 0.037, 15, 19, 9, 18)
  m.disc('#77f6ef', -5, 0.046, 16, 11, 6, 16)
  for (const s of [-1, 1]) {
    const x = s * 20
    m.box(paper, x, 10, -13, 24, 20, 21)
    for (let i = 0; i < 3; i++) {
      const h = 4 + i * 5.6
      m.box(glass, x, h, -13, 24.4, 3.9, 21.4)
      m.box(paper, x, h - 2.3, -12.5, 26, 1.2, 24)
      if (!far)
        for (let j = -1; j <= 1; j++) {
          m.box(cream, x + j * 6, h, -2, 1, 5, 1.2)
          m.box(cream, x + s * 12.3, h, j * 6 - 13, 1, 5, 1.2)
        }
      if (full) {
        m.box(gold, x, h - 1, -0.8, 24, 1.1, 1.2)
        m.box(gold, x + s * 12.8, h - 1, -13, 1.2, 1.1, 22)
      }
    }
    roof(m, red, x, 20, -13, 29, 26, 7)
    m.box(cream, x, 19.5, -13, 29, 1, 26)
    m.at([s * 29, 0.02, 14], (s * PI) / 2, () => palm(m, far), 0.74)
    if (full) {
      for (let i = 0; i < 3; i++) {
        shade(m, s * (23 - i * 4), 6 + i * 9, i % 2 ? gold : red)
        if (!far) m.box(red, s * (20 - i * 4), 1, 10 + i * 8, 4, 1, 1.6)
      }
    }
  }
  m.box(paper, 0, 16, -10, 20, 32, 23)
  m.box(paper, 0, 33, -10, 16, 5, 18)
  m.box(gold, 0, 36, -10, 12, 2, 14)
  for (let i = 0; i < 4; i++) m.box(glass, 0, 10 + i * 5.5, -10, 11, 3, 23.5)
  for (const s of [-1, 1]) m.box(gold, s * 7, 18, 1.6, 1.6, 29, 1.2)
  m.box(sea, 0, 3, 2, 9, 6, 1.5)
  m.box(red, 0, 6, 3, 14, 1.6, 6)
  // Where its name stands over the roof its flag flies over the door: on the roof the pole stood before a letter of the name, seen from behind ("POPPY'S ULLABY", 2026-12-27).
  if (name === undefined) flag(m, 0, 37, -10)
  else flag(m, 0, 6.8, 5.2)
  if (full) for (const x of [-21, 21]) flag(m, x, 26, -13, gold)
  if (!far) {
    for (const s of [-1, 1]) {
      m.box(gold, s * 10, 17, -9, 1.1, 28, 1.8)
      for (let i = 0; i < 4; i++) m.box(glass, s * 10, 10 + i * 5.5, -15, 1.1, 3, 6)
    }
    for (const x of [-7, 4, 10]) flat(m, paper, x, 0.12, 16 + Math.sin(x) * 4, 5, 0.62)
    for (let i = 0; i < (full ? 6 : 2); i++) {
      const x = (i % 2 ? 1 : -1) * (12 + Math.floor(i / 2) * 5)
      m.box(ink, x, 1, 2, 1, 2, 1)
      m.post([gold, red, blue][i % 3]!, x, 3, 2, 1.3, 2)
      m.post(cream, x, 4.5, 2, 1, 1)
    }
  }
  m.shadowShape((p) => {
    p.box(ink, 0, 10, -13, 64, 20, 23)
    p.box(ink, 0, 18, -10, 19, 36, 20)
    for (const s of [-1, 1]) p.disc(ink, s * 29, 14, 14, 7, 7, 6)
  })
}

const iris = '#6953ce', lilac = '#9983f4', coral = '#e36359'
type PoolHotel = 1 | 2 | 3

/** Both wings use the same local coordinates, with the outer end towards +X. */
function poolHotel(m: Cut, kind: PoolHotel, full: boolean, far: boolean, name?: string) {
  const canvas = kind === 1 ? orange : kind === 2 ? blue : gold
  swimmingPool(m, kind, far)
  for (const s of [-1, 1]) {
    m.at([s * 20, 0, -13], s === 1 ? 0 : PI, () => {
      if (kind === 1) liner(m, full, far)
      else if (kind === 2) folds(m, full, far)
      else pavilion(m, full, far)
    })
    m.at([s * 29, 0.02, 15], s > 0 ? PI : 0, () => palm(m, far), 0.62)
    if (!far) for (const z of [7, 22]) {
      m.box(full ? canvas : cream, s * 30, 0.65, z, 3, 1, 6)
      m.box(paper, s * 30, 1.3, z - 2, 3, 0.5, 1.5)
    }
    if (full) {
      for (const z of [7, 22]) shade(m, s * 25, z, canvas)
      m.box(ink, s * 31, 26, -8, 0.6, 16, 0.6)
      m.tri(canvas, [s * 31, 34, -8], [s * 32, 31, 1], [s * 31, 28, -8])
    }
  }
  tower(m, kind, far)
  m.box(sea, 0, 3, 2, 9, 6, 1.5)
  m.box(paper, 0, 6.4, 3.5, 14, 1, 6)
  for (const x of [-6, -2, 2, 6]) flat(m, canvas, x, 6.95, 3.5, 2, 6)
  if (!far) {
    m.box(paper, 0, 3, 2.8, 0.5, 6, 0.4)
    for (const s of [-1, 1]) m.box(canvas, s * 6, 3, 6, 0.8, 6, 0.8)
  }
  // Continue the outer legs of the board down to the lower eaves.
  if (name !== undefined) {
    const x = roofSignWide(name) / 2 - 4
    if (x >= 9) for (const s of [-1, 1]) m.box(ink, s * x, 21.5, -3, 0.9, 7, 0.9)
  }
  m.shadowShape((p) => {
    p.box(ink, 0, 10, -13, 64, 20, 23)
    p.box(ink, 0, 18, -10, 19, 36, 20)
  })
}

function swimmingPool(m: Cut, kind: PoolHotel, far: boolean) {
  const water = '#0ad2e6', shallow = '#77f6ef'
  if (kind === 1) {
    flat(m, glass, 0, 0.04, 16, 42, 19)
    flat(m, water, 0, 0.06, 16, 38, 16)
    flat(m, shallow, -11, 0.08, 16, 16, 16)
    if (!far) for (const i of [0, 1, 2]) flat(m, paper, -16 + 2 * i, 0.12, 16, 0.7, 11 - 2 * i)
  } else if (kind === 2) {
    for (const i of [0, 1]) m.disc(i ? water : glass, 0, 0.04 + 0.02 * i, 16, 23 - i * 2, 12 - i * 2, 6)
    m.disc(shallow, -5, 0.08, 16, 13, 7, 6)
    if (!far) {
      m.box(orange, 0, 1, 26, 3, 2, 2)
      m.box(paper, 0, 2.3, 23, 3, 0.6, 8)
    }
  } else {
    for (const i of [0, 1]) {
      const c = i ? water : glass, y = 0.04 + i * 0.02
      m.disc(c, -8, y, 16, 13 - i * 1.5, 11 - i * 1.5, 14)
      m.disc(c, 9, y + 0.006, 16, 11 - i * 1.5, 9 - i * 1.5, 12)
    }
    m.disc(shallow, 10, 0.09, 16, 6, 5, 10)
  }
  if (!far) for (const x of [-8, 3, 10]) flat(m, paper, x, 0.13, 16 + 3 * Math.sin(x), 4, 0.6)
}

/** A stack of continuous decks with rounded corners, like a passenger liner. */
function liner(m: Cut, full: boolean, far: boolean) {
  const steps = far ? 1 : 3
  function deck(c: string, x: number, y: number, w: number, d: number, h: number, r: number) {
    const rim: V[] = []
    for (let corner = 0; corner < 4; corner++) {
      const cx = x + (corner < 2 ? 1 : -1) * (w - r)
      const cz = (corner === 0 || corner === 3 ? 1 : -1) * (d - r)
      for (let j = 0; j <= steps; j++) {
        const a = (corner + j / steps) * PI / 2
        rim.push([cx + r * Math.sin(a), y, cz + r * Math.cos(a)])
      }
    }
    rim.forEach((p, i) => {
      const q = rim[(i + 1) % rim.length]!
      m.quad(c, [p[0], y - h, p[2]], [q[0], y - h, q[2]], q, p)
      m.tri(c, [x, y, 0], p, q)
    })
  }
  deck(sea, 0, 19, 12, 10.5, 19, 4)
  for (let i = 0; i < 3; i++) {
    const y = 2 + 6 * i
    deck(i ? paper : mint, 0, y, 14, 12.5, 1.8, 6)
    if (!far) {
      deck(blue, 0, y + 0.4, 13.6, 12.1, 0.45, 5.6)
      for (const s of [-1, 1]) for (const x of [-6, -2, 2, 6]) m.panel(mint, x, y + 2.2, s * 10.6, 0.54, 4.4)
    }
    if (full) for (const s of [-1, 1]) awning(m, orange, 0, y + 3.9, s * 10.5, 16, s)
  }
  deck(paper, 0, 20, 14.5, 13, 1.7, 6)
  deck(blue, 0, 21, 14, 12.5, 1, 5.5)
  // Raised glazed sun lounge and the orange fin on the end of each wing.
  deck(glass, -2, 24, 9, 6, 3, 4)
  deck(mint, -2, 25, 10, 7, 1, 5)
  m.box(orange, 12, 11, 0, 4.8, 22, 6)
  for (const y of [5, 11, 17]) porthole(m, 14.5, y, 0, PI / 2, far)
}

function porthole(m: Cut, x: number, y: number, z: number, turn: number, far: boolean) {
  m.at([x, y, z], turn, () => {
    if (!far) m.disc(paper, 0, 0, 0, 1.9, 1.9, 10)
    m.disc(sea, 0, 0.1, 0, 1.35, 1.35, far ? 6 : 10)
  }, 1, 0, PI / 2)
}

function awning(m: Cut, c: string, x: number, y: number, z: number, w: number, s: number) {
  const a = x - w / 2, b = x + w / 2, end = z + s * 3
  m.quad(c, [a, y, z], [b, y, z], [b, y - 1, end], [a, y - 1, end])
  m.panel(c, x, y - 1.4, end, w, 0.8)
}

/** A folded plate roof. Each pair of pleats shades a pair of balcony bays. */
function folds(m: Cut, full: boolean, far: boolean) {
  m.box(cream, 0, 9.5, 0, 24, 19, 21)
  for (let i = 0; i < 3; i++) {
    const y = 3.8 + i * 6
    m.box(glass, 0, y, 0, 24.3, 4.4, 21.3)
    m.box(gold, 0, y - 2.4, 0, 26, 1.3, 23)
    for (const s of [-1, 1]) {
      if (!far) {
        m.box(paper, s * 6, y - 1.6, 0, 9.8, 1.25, 25.5)
        for (const x of [3, 9]) m.box(cream, s * x, y, 0, 0.62, 4.5, 22)
      }
      if (full) {
        for (const x of [-6, 6]) awning(m, blue, x, y + 2.2, s * 10.7, 10, s)
        m.at([12.2, y + 2.2, s * 5.4], PI / 2, () => awning(m, blue, 0, 0, 0, 8, 1))
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const x of [-11.7, 0, 11.7]) {
      m.at([x, 0, 11 * s], s > 0 ? 0 : PI, () => {
        m.quad(orange, [-0.6, 0, 1.9], [0.6, 0, 1.9], [1.7, 19, 1.9], [-1.7, 19, 1.9])
        for (const k of [-1, 1]) m.quad(gold, [k * 0.6, 0, -1], [k * 0.6, 0, 1.9], [k * 1.7, 19, 1.9], [k * 1.7, 19, -1])
      })
    }
    if (!far) for (const z of [0, 5.5, -5.5]) m.box(cream, s * 12.2, 9.5, z, 0.6, 19, 1)
  }
  m.box(paper, 0, 19, 0, 28, 1, 27)
  for (const x of [-7, 7]) for (const s of [-1, 1]) {
    const edge = x + 7 * s
    m.quad(x > 0 ? gold : lemon, [edge, 20, -14], [edge, 20, 14], [x, 27, 14], [x, 27, -14])
    m.quad(cream, [x + s, 26.05, -14], [x + s, 26.05, 14], [x, 27.05, 14], [x, 27.05, -14])
    for (const k of [-1, 1]) {
      m.tri(glass, [edge, 19.5, k * 13.2], [x, 19.5, k * 13.2], [x, 26.5, k * 13.2])
      m.quad(paper, [edge, 19, k * 14], [edge, 20, k * 14], [x, 27, k * 14], [x, 26, k * 14])
    }
  }
  for (const x of [-7, 7]) m.box(cream, x, 22.75, 0, 0.9, 6.5, 26.8)
  for (const s of [-1, 1]) m.box(paper, s * 14, 19.5, 0, 0.6, 1, 28)
}

/** A violet pavilion over three tiers of arched windows. */
function pavilion(m: Cut, full: boolean, far: boolean) {
  m.box(cream, 0, 10, 0, 24, 20, 21)
  for (let i = 0; i < 3; i++) {
    const y = i * 6
    m.box(coral, 0, y + 1, 0, 25, 1.6, 22)
    for (const turn of [0, PI, PI / 2]) {
      m.at([0, y, 0], turn, () => {
        const z = turn === PI / 2 ? 12.1 : 10.6
        for (const x of [-7, 0, 7]) {
          arch(m, x, 1.8, z, 5, 4.2, far)
          if (!far) {
            flat(m, paper, x, 1.9, z + 0.85, 5.5, 2)
            m.panel(paper, x, 2.3, z + 1.85, 5.5, 0.9)
            m.panel(gold, x, 2.9, z + 1.85, 5.5, 0.4)
          }
          if (full) awning(m, gold, x, 5.6, z, 5.5, 1)
        }
      })
    }
  }
  m.box(paper, 0, 19.5, 0, 26, 1.5, 23)
  m.lathe((i, j) => j === 0 ? gold : i % 2 ? iris : lilac, [
    [20, 15, 13], [21.5, 15, 13], [27.5, 11, 9.5], [30, 4, 3.5],
  ], far ? 8 : 12)
  m.post(gold, 0, 31.5, 0, 4, 3, 1.5, far ? 5 : 8)
}

function arch(m: Cut, x: number, y: number, z: number, w: number, h: number, far: boolean) {
  const r = w / 2, spring = y + h - r * 0.75
  m.panel(sea, x, (spring + y) / 2, z, w, spring - y)
  const n = far ? 2 : 6
  const edge = (i: number): V => [x + r * Math.cos(i * PI / n), spring + r * 0.75 * Math.sin(i * PI / n), z]
  for (let i = 0; i < n; i++) m.tri(glass, [x, spring, z], edge(i), edge(i + 1))
}

function tower(m: Cut, kind: PoolHotel, far: boolean) {
  if (kind === 1) {
    m.box(mint, 0, 16, -10, 20, 32, 23)
    m.box(orange, 0, 16, -10, 6, 32, 25)
    for (const y of [10, 15.5, 21, 26.5]) {
      m.box(glass, 0, y, -10, 20.4, 3, 23.4)
      porthole(m, 0, y, 2.6, 0, far)
      porthole(m, 0, y, -22.6, PI, far)
    }
    m.box(paper, 0, 33, -10, 22, 2, 25)
    m.box(blue, 0, 35, -10, 18, 2, 20)
  } else if (kind === 2) {
    m.box(gold, 0, 16, -10, 20, 32, 23)
    m.box(sea, 0, 17.5, -10, 13, 29, 23.5)
    for (const y of [8, 13.5, 19, 24.5]) m.box(cream, 0, y, -10, 14, 1.5, 24.5)
    for (const s of [-1, 1]) {
      m.box(orange, s * 8.3, 17.5, -10, 2.8, 35, 26)
      if (!far) {
        m.box(lemon, s * 3, 16, -10, 0.8, 32, 24)
        for (const z of [-16, -10, -4]) m.box(glass, s * 10, 27, z, 0.6, 6, 3.4)
      }
    }
    m.box(paper, 0, 32, -10, 17, 1.6, 25)
    m.box(lemon, 0, 34, -10, 13, 2.4, 20)
  } else {
    m.box(coral, 0, 16, -10, 20, 32, 23)
    arch(m, 0, 0, -21.6, 7, 7, far)
    if (!far) {
      m.box(gold, 0, 0.5, -23, 10, 1, 3)
      m.box(cream, 0, 3, -21.7, 0.6, 6, 0.5)
    }
    for (const s of [-1, 1]) {
      m.at([0, 0, s > 0 ? 1.6 : -21.6], s > 0 ? 0 : PI, () => {
        for (const x of [-5.8, 0, 5.8]) {
          arch(m, x, 9, 0, 4, 11, far)
          arch(m, x, 23, 0, 4, 7, far)
        }
      })
      if (!far) for (const z of [-17, -10, -3]) m.at([s * 10.1, 0, z], s * PI / 2, () => arch(m, 0, 23, 0, 4, 7, far))
    }
    m.box(cream, 0, 21, -10, 21, 1.6, 24)
    m.box(gold, 0, 32, -10, 22, 2, 25)
    m.box(iris, 0, 34.4, -10, 18, 2.9, 20)
    // A tiled flower between the domes.
    for (let i = 0; i < 8; i++) m.at([0, 35.92, -10], i * PI / 4, () => {
      m.quad(i % 2 ? lilac : paper, [0, 0, 1], [-1.2, 0, 3.2], [0, 0, i % 2 ? 5.8 : 7], [1.2, 0, 3.2])
    })
    m.disc(gold, 0, 36, -10, 2, 2, 8)
  }
}

/** The road is on the -Z side. The opening between the two windbreaks leads straight into the park. */
export function halt(m: Cut) {
  // A forecourt of paving and no road of its own: where another zone lies before it none comes to it, and a piece of asphalt lay by itself in the grass.
  flat(m, '#d9cba0', 0, 0.02, -13, 46, 20)
  flat(m, paper, 0, 0.05, 6, 46, 18)
  flat(m, gold, 0, 0.08, -2.3, 46, 1.4)
  flat(m, cream, 0, 0.08, 7, 8, 16)
  for (let x = -9; x <= 18; x += 9) flat(m, paper, x, 0.07, -16, 5, 0.8)
  for (let i = 0; i < 6; i++) flat(m, paper, -18.5, 0.08, -5 - 3.1 * i, 6.5, 1.6)
  flat(m, gold, 2, 0.07, -12, 29, 0.8)
  for (const x of [-12.1, 16.1]) flat(m, gold, x, 0.07, -10.5, 0.8, 3)

  for (const s of [-1, 1]) {
    const x = s * 10
    // Tall panes with a strip of sky reflected in each one.
    m.quad(glass, [s * 4, 0, 11], [s * 16, 0, 11], [s * 16, 13, 11], [s * 4, 11.8, 11])
    for (const side of [-1, 1]) {
      const z = 11 + side * 0.1
      m.panel(blue, x, 7, z, 12, 7.5)
      m.quad(mint, [x - 5, 3.25, z + side * 0.08], [x - 3, 3.25, z + side * 0.08],
        [x + 2, 10.75, z + side * 0.08], [x, 10.75, z + side * 0.08])
      m.panel(paper, x, 7, z + side * 0.16, 0.7, 8)
      m.panel(paper, x, 3, z + side * 0.16, 12, 0.6)
    }
    m.box(gold, s * 4, 5.85, 11, 1, 11.7, 1, false)
    m.box(gold, s * 16, 6.45, 11, 1, 12.9, 1, false)
    m.box(sea, 16 * s, 7.1, 2.5, 1, 14.2, 1, false)

    // Slatted bench with a high back, set just inside the canopy.
    flat(m, gold, x, 2.4, 5.5, 10, 3.4)
    m.panel(orange, x, 2, 3.8, 10, 0.8)
    for (const y of [3.3, 4.8]) m.panel(orange, x, y, 7, 10, 1.3)
    for (const u of [x - 3.5, x + 3.5]) {
      m.quad(sea, [u, 0, 4], [u, 0, 7], [u, 2.4, 7], [u, 2.4, 4])
      m.panel(sea, u, 3.8, 7.1, 0.6, 3.2)
    }

    // A swept red canopy with a cream fascia and a pair of cream racing stripes.
    const a = s * 19
    m.quad(red, [0, 13, 0], [a, 15, 0], [a, 13, 14], [0, 11, 14])
    for (const z of [0, 14]) {
      const h = 13 - z / 7
      m.quad(paper, [0, h, z], [a, h + 2, z], [a, h + 1, z], [0, h - 1, z])
    }
    m.quad(gold, [a, 15, 0], [a, 14, 0], [a, 12, 14], [a, 13, 14])
    m.quad(paper, [12 * s, 14.32, 0], [15 * s, 14.64, 0], [15 * s, 12.64, 14], [12 * s, 12.32, 14])
  }

  // The roundel faces along the road, visible from either approach.
  m.box(sea, -21, 8, 3.5, 1, 16, 1, false)
  m.at([-21, 19, 3.5], PI / 2, () => {
    m.at([0, 0, 0], 0, () => m.disc(sea, 0, 0, 0, 5.4, 5.4, 16), 1, 0, PI / 2)
    for (const s of [-1, 1]) {
      m.panel(gold, 0, 0.4, s * 0.2, 6.2, 6)
      m.panel(sea, 0, 0.8, s * 0.3, 5, 2.6)
      m.panel(paper, 0, 2.75, s * 0.3, 3.6, 0.6)
      for (const x of [-1.9, 1.9]) {
        m.panel(paper, x, -1.5, s * 0.3, 1.1, 1)
        m.panel(gold, x, -3, s * 0.2, 1.3, 1.2)
      }
    }
  }, [1.15, 1, 1])
  m.shadowShape((p) => p.box(ink, 0, 6.5, 7, 36, 13, 12))
}
