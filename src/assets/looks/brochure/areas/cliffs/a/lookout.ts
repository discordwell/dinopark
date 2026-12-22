import { type Cut, type V, gold, cream, red, paper, sea, ink, glass, PI } from '../../../ink.ts'
import { flat } from '../../../terrain.ts'

// A navy socket, four stays and a brightly marked head at the rope line.
export function mast(m: Cut) {
  m.lathe((_, j) => [ink, sea, gold, paper, paper, sea, gold, ink, gold][j]!, [
    [0, 3.2, 3.2], [1, 3.2, 3.2], [3, 2, 2], [5, 2, 2], [5, 1.4, 1.4],
    [22.5, 1, 1], [24, 1.55, 1.55], [25.2, 1.55, 1.55], [25.2, .97, .97], [27.5, .97, .97],
  ], 8)
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2 + .06, () => {
    m.box(ink, 0, .43, 5.68, 1.8, .86, 1.65)
    m.beam(ink, [0, 4.48, 4.96], [0, 23.8, 1.3], .28)
    m.beam(gold, [0, .62, 5.67], [0, 4.6, 4.93], .62)
  })
  m.post(ink, 0, 27.55, 0, 2.45, 1, 2.45)
  m.post(gold, 0, 28.65, 0, 1.9, 1.25, 1.9)
  m.post(red, 0, 29.6, 0, 2.6, .8, 2.3)
  m.at([0, 0, 0], .43, () => {
    m.quad(red, [0, 29, 0], [4.83, 28.4, .97], [4.83, 23.7, .97], [0, 24, 0])
    m.quad(paper, [4.83, 28.4, .97], [6, 28.2, .73], [6, 23.93, .73], [4.83, 23.7, .97])
    m.tri(red, [6, 28.2, .73], [12.45, 25, -.44], [6, 23.93, .73])
  })
  m.shadowShape(p => p.box(ink, 0, 15, 0, 2.5, 30, 2.5))
}

function pennant(m: Cut, x: number, y: number, z: number) {
  m.at([x, y, z], 1.12, () => {
    m.box(ink, 0, 4.25, 0, .48, 8.5, .48)
    m.at([0, 2, 0], 0, () => {
      m.panel(red, 1.25, 4.5, 0, 2.5, 3.8)
      m.panel(paper, 2.9, 4.5, 0, .8, 3.8)
      m.quad(red, [3.3, 2.6, 0], [6, 2.85, 1], [6, 6.05, 1], [3.3, 6.4, 0])
      m.tri(red, [6, 2.85, 1], [10, 4.27, .55], [6, 6.05, 1])
    })
  })
}

function fence(m: Cut, a: V, b: V, n: number) {
  for (let i = 0; i <= n; i++) {
    const k = i / n
    m.box(ink, a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1]) + 1.12, a[2] + k * (b[2] - a[2]), .4, 2.24, .4)
  }
  for (const y of [.9, 2.23]) m.beam(y > 1 ? gold : paper, [a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], .36)
}

export function lookout(m: Cut) {
  const boards = '#df9c56'
  flat(m, '#c6b48c', 0, .035, 0, 41, 41)
  flat(m, '#e7cd98', 0, .052, 0, 39, 39)
  for (const x of [-16, 0, 16]) for (const z of [-6, 17]) {
    m.box(sea, x, 7, z, 1.85, 14, 1.85)
    m.box(ink, x, 1.05, z, 3, 2.1, 3)
    m.box(cream, x, 2.46, z, 2.1, .74, 2.1)
  }
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      m.beam(glass, [s * 16, 3, side * 11.5 + 5.5], [s * 16, 13, 5.5 - side * 11.5], .9)
      m.beam(glass, [s * (8 + 8 * side), 3, 17], [s * (8 - 8 * side), 13, 17], .9)
    }
  }
  m.box(ink, 0, 13.4, 5.5, 40, 1.2, 31)
  m.box(boards, 0, 14.48, 5.5, 41, .96, 32)
  for (let i = 0; i < 16; i++) flat(m, i % 3 ? '#f5c682' : '#f4bb71', 0, 15, 20.45 - 2 * i, 40, 1.89)
  fence(m, [-20, 15, 21], [20, 15, 21], 6)
  for (const x of [-20, 20]) fence(m, [x, 15, -10], [x, 15, 21], 5)
  fence(m, [-20, 15, -10], [10, 15, -10], 4)
  // Steps and stringers rising along the back, turning onto the deck on the right.
  m.box(sea, 15, 14, -15, 10, 1.9, 10)
  for (let i = 0; i < 20; i++) {
    const x = -19.25 + i * 1.5, y = (i + 1) * .75
    flat(m, cream, x, y, -15, 1.5, 9)
    m.quad(boards, [x - .75, y, -19.5], [x - .75, y, -10.5], [x - .75, y - .75, -10.5], [x - .75, y - .75, -19.5])
  }
  for (const z of [-19.5, -10.5]) {
    m.beam(sea, [-20, .45, z], [10, 15, z], 1, 1.4)
    fence(m, [-20, .47, z], [10, 15.47, z], 4)
  }
  fence(m, [10, 15, -19.5], [20, 15, -19.5], 2)
  fence(m, [20, 15, -19.5], [20, 15, -10], 2)
  for (const x of [-5, 16]) m.box(sea, x, x < 0 ? 3.55 : 7, -17, 1.5, x < 0 ? 7.1 : 14, 1.5)
  // A canvas shade folded like the wings, looking out over the open front.
  for (const x of [-17, -6, 6, 17]) {
    const height = 7.4 + Math.abs(x) * .194
    m.box(paper, x, 15 + height / 2, -5, 1.16, height, 1.16)
    m.beam(sea, [x, 19, -5], [x, 22.9 + Math.abs(x) * .194, 2], .68)
  }
  for (const s of [-1, 1]) {
    const eave = (x: number, z: number): V => [x * s, 23 + x * .194 + z * .09, z]
    for (const [a, b, c] of [[0, 14, glass], [14, 16.5, paper], [16.5, 21.5, gold]] as const)
      m.quad(c, eave(a, -12), eave(b, -12), eave(b, 3), eave(a, 3))
    for (const z of [-12, 3]) m.beam(ink, eave(0, z), eave(21.5, z), .81)
    // White silhouette on the canopy, seen as a bird from either approach.
    const mark = (x: number, z: number): V => {
      const p = eave(x, z)
      p[1] += .09
      return p
    }
    m.quad(paper, mark(0, -1), mark(5, -4.7), mark(5, -7.4), mark(0, -5.6))
    m.tri(paper, mark(5, -4.7), mark(5, -7.4), mark(11, -5.3))
    m.tri(paper, mark(0, -1), mark(0, 1.53), mark(1.21, -1.92))
    m.tri(paper, mark(0, -9), mark(0, -5.6), mark(1, -6))
    // Coin-operated scopes mounted just inside the handrail.
    m.box(sea, 16.7 * s, 16.51, 18, .72, 3.05, .72)
    m.beam(ink, [16 * s, 17.81, 16.5], [17.4 * s, 18.3, 19.5], 1.43)
    m.beam(gold, [17 * s, 18.19, 18.72], [17.3 * s, 18.28, 19.31], 1.58)
    m.beam(sea, [s * 6, 18, -5], [s * 16, 25.09, -5], .75)
  }
  pennant(m, 18.4, 25.62, -8)
  m.shadowShape(p => {
    p.box(ink, 0, 14, 5, 40, 2, 31)
    p.box(ink, 0, 24, -4, 42, 1, 15)
    p.beam(ink, [-20, 0, -15], [10, 15, -15], 1, 9)
  })
}
