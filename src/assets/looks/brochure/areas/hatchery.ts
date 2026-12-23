// The hatchery's pieces (data/areas.ts HEART.hatchery), front to +Z as hearts.ts draws, its eggs, and its young. The
// design model's drawing, chosen over the session's in the game (docs/design/round-13/heart-hatchery.md).
import { Group, type Object3D } from 'three'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import {
  Cut, arc, blue, brick, cream, glass, gold, green, ink, instance, lemon, lime, loft, mint,
  orange, paper, PI, red, sea, tau, tile, type Press, type V,
} from '../ink.ts'
import { natural } from '../island/portraits.ts'
import { clamp, ease, sides, step } from '../motion.ts'
import { fillTrunk, girthOf } from '../bodies/build.ts'
import { little } from '../bodies/crowns/index.ts'
import { dress, plain } from '../bodies/markings.ts'
import { flat } from '../terrain.ts'

/** Where the eggs lie in the incubator hall, in its own metres, the front row first, and how high the straw stands. */
export const EGG_TABLES: readonly (readonly [number, number])[] = [[-17, 11], [0, 11], [17, 11], [-17, -9], [0, -9], [17, -9]]
export const TABLE_HIGH = 7
/** The same in a nursery's one lamp room. */
export const LAMP_TABLES: readonly (readonly [number, number])[] = [[-15, 0], [15, 0]]

const iris = '#6953ce', violet = '#40347f', lilac = '#9983f4'
const straw = '#edb635', honey = '#ca7930', plank = '#c98a4f', timber = '#a4552d', dark = '#231e37'

function oval(m: Cut, c: string, x: number, y: number, z: number, w: number, h: number, n = 10) {
  m.at([x, y, z], 0, () => m.disc(c, 0, 0, 0, w, h, n), 1, 0, PI / 2)
}

function badge(m: Cut) {
  oval(m, gold, 0, 0, 0, 5.6, 5.6, 16)
  oval(m, violet, 0, 0, .12, 4.9, 4.9, 16)
  for (let i = 0; i < 12; i++) {
    const edge = (j: number): V => {
      const [s, c] = arc(j, 12)
      return [s * (2.55 - .55 * c), .38 + c * 3.48, .24]
    }
    m.tri(paper, [0, 0, .24], edge(i + 1), edge(i))
  }
  oval(m, gold, -.78, 1.75, .33, .59, .8, 7)
  oval(m, gold, .9, .34, .33, .43, .44, 6)
  m.quad(orange, [-3.6, -1.7, .4], [3.6, -1.7, .4], [2, -3.5, .4], [-2, -3.5, .4])
  m.panel(gold, 0, -1.65, .5, 7.4, .62)
}

function lamp(m: Cut, x: number, y: number, z: number) {
  m.at([x, y, z], 0, () => {
    m.box(ink, 0, 3.95, 0, .68, 2.3, .68)
    m.lathe((_, j) => [lemon, gold, orange, gold, honey][j]!, [
      [0, 1.28, 1.28], [1.26, 1.91, 1.91], [1.55, 3.1, 3.1], [2.1, 3.1, 3.1],
      [3.1, 1.42, 1.42], [3.5, .93, .93],
    ], 8)
  })
}

function table(m: Cut, x: number, z: number) {
  m.at([x, 0, z], 0, () => {
    m.disc('#754535', 0, .26, 0, 6.9, 6.9, 12)
    m.lathe((_, j) => [violet, paper, iris, violet, honey][j]!, [
      [.27, 4, 4], [1.4, 2.88, 2.88], [4.25, 2.5, 2.5], [5.4, 6, 6],
      [6.3, 6.45, 6.45], [7, 6, 6],
    ], 12, false)
    m.disc(straw, 0, 7, 0, 6, 6, 12)
    m.lathe(i => i % 3 ? cream : lemon, [[7, 4.85, 4.85], [7.37, 5.55, 5.55], [7, 6, 6]], 12, false)
    for (let i = 0; i < 12; i++) m.at([0, 7, 0], i * PI / 6, () => {
      m.tri(i % 2 ? honey : gold, [-2.4, .16, 4.95], [-.7, .46, 5.68], [1.6, .25, 4.1])
      m.tri(cream, [.8, .18, 4.46], [2.3, .29, 3.5], [1.86, .5, 5.6])
    })
  })
}

const corners = [[24, 33], [33, 24], [33, -24], [24, -33], [-24, -33], [-33, -24], [-33, 24], [-24, 33]] as const

function panes(m: Cut, i: number) {
  const [x, z] = corners[i]!, [a, b] = corners[(i + 1) % 8]!
  const n = i % 2 ? 4 : 1
  // Drop the near eaves below the sightline to the front trays.
  const rise = (j: number) => (x + z < 0 ? 1 - j / n : 0) + (a + b < 0 ? j / n : 0)
  const edge = (j: number, y: number, inset = 0): V => {
    const u = x + (a - x) * j / n, v = z + (b - z) * j / n
    const h = 8.6 + 9 * rise(j)
    return [u * (1 - inset / 33), y < 0 ? h + y + 1 : y, v * (1 - inset / 33)]
  }
  const strip = (c: string, y: number, d: number, t: number, k = d) =>
    m.quad(c, edge(0, y, d), edge(n, y, d), edge(n, t, k), edge(0, t, k))
  strip(violet, .04, 0, 1.2)
  strip(cream, 1.2, 0, 3.5)
  strip(glass, 3.5, 0, 5.6)
  strip(glass, -1.85, 0, -1)
  strip(blue, 5.6, 0, -1.85)
  strip(gold, -1.82, 0, -1, -2)
  strip(iris, -1, -2, -1, 0)
  const top = (j: number): V => {
    const p = edge(j, -1, 4.6 + 1.4 * rise(j))
    p[1] += 2.15 + 3.55 * rise(j)
    return p
  }
  m.beam(lilac, top(0), top(n), 1.26)
  for (let j = 0; j < n; j++) {
    m.quad(iris, edge(j, -1), edge(j + 1, -1), top(j + 1), top(j))
    m.beam(paper, edge(j, .1), edge(j, -1), 1.23)
    m.beam(j ? lilac : paper, edge(j, -1), top(j), j ? .64 : 1.14)
    for (const d of [-.08, .08]) m.quad(mint, edge(j + .12, 5.63, d), edge(j + .34, 5.63, d),
      edge(j + .76, -2.1, d), edge(j + .54, -2.1, d))
  }
}

export function incubator(m: Cut): void {
  flat(m, cream, 0, .04, 0, 72, 72)
  flat(m, plank, 0, .1, 0, 64, 64)
  for (const z of [-9, 11]) {
    flat(m, honey, 0, .15, z, 53, 17.6)
    flat(m, timber, 0, .2, z, 51, 16)
    for (const x of [-17, 0, 17]) table(m, x, z)
  }
  corners.forEach((_, i) => panes(m, i))
  m.at([0, 0, 33.24], 0, () => doors(m))
  m.at([0, 12.5, 33.8], 0, () => badge(m), .68)
  m.at([-9, 13.45, -32.2], 0, () => badge(m), .93)
  m.box(paper, 14, 8.2, -29, 12, 1, 6)
  flat(m, sea, 14, 8.76, -29, 10, 4)
  flat(m, blue, 14, 8.83, -28.88, 8.5, 3.2)
  m.box(gold, 14, 10.2, -31.26, .66, 3.2, .66)
  m.box(gold, 14, 11.7, -30, .66, .7, 3)
  for (const s of sides) {
    m.box(iris, 14 * s, 3.7, -29, 19, 7.4, 6)
    m.box(paper, 14 * s, 7.4, -29, 19.6, .9, 6.5)
    for (let j = -1; j <= 1; j++) for (const y of [2.15, 5.24]) {
      const x = 14 * s + j * 6
      m.panel(lilac, x, y, -25.9, 5.46, 2.64)
      m.panel(gold, x, y, -25.76, 2.28, .62)
    }
  }
  // Lean each pendant into the space between the two rows in the view.
  for (const x of [-17, 0, 17]) {
    const a = x - 4.6
    m.box(violet, a, 24.1, -6.6, .82, .72, 42)
    m.beam(gold, [a, 16, -32.7], [a, 23.8, -24], .9)
    for (const z of [-9, 11]) lamp(m, a, 19, z + 2.8)
  }
  m.shadowShape(p => {
    p.box(ink, 0, 5, 0, 62, 10, 62)
    p.box(ink, -29, 14, 0, 6, 13, 52)
    p.box(ink, 0, 14, -29, 52, 13, 6)
  })
}

function clutch(m: Cut) {
  m.disc('#87482e', 0, 4.08, 0, 10, 10, 12)
  m.lathe((i, j) => j === 0 ? honey : j === 1 ? (i % 3 ? straw : cream) : plank,
    [[4.1, 7, 7], [7.1, 9.7, 9.7], [8.3, 7.1, 7.1], [6.8, 5.8, 5.8]], 12)
  for (let i = 0; i < 16; i++) {
    const [a, b] = arc(i, 16)
    m.at([8.1 * a, 7.75, 8.1 * b], i * tau / 16, () => {
      m.tri(i % 3 ? lemon : cream, [-3, -.3, .6], [0, .42, -1.2], [4, .7 + i % 2, .74])
      m.tri(honey, [-1, .08, -.8], [2, -.63, 1.7], [4.8, .4, .74])
    })
  }
  for (const s of sides) m.at([s * 2.36, 6.52, s * .95], -.24, () => {
    m.lathe((i, j) => (j === 2 && i % 3 === 1) || (j === 1 && i === 2) ? straw : paper,
      [[0, 1.5, 1.5], [1.6, 2.56, 2.56], [3.9, 2.45, 2.45], [5.9, 1.54, 1.54], [6.6, .64, .64]], 8)
  }, s > 0 ? .87 : 1, -s * .23)
}

function doors(m: Cut) {
  m.box(violet, 0, 5, 0, 13, 10, .8)
  for (const s of sides) {
    m.panel(glass, s * 2.9, 4.9, .46, 5.5, 9.1)
    oval(m, paper, s * 2.9, 6.55, .51, 1.69, 1.8)
    oval(m, blue, s * 2.9, 6.55, .56, 1.24, 1.34)
    m.box(gold, s * .9, 3.8, .7, .52, 2.4, .4)
  }
  m.box(gold, 0, 10, .25, 15, 1, 2)
  m.box(cream, 0, .37, .98, 14, .74, 2.6)
}

function hood(m: Cut) {
  const edge = (x: number, i: number, r = 0): V => {
    const a = i * PI / 8
    return [x, 11 + (11 + r) * Math.sin(a), (23.8 + r) * Math.cos(a)]
  }
  for (let i = 0; i < 8; i++) {
    m.quad(i === 0 || i === 7 ? violet : iris, edge(55, i), edge(72, i), edge(72, i + 1), edge(55, i + 1))
    for (const x of [55, 69]) m.quad(x === 55 ? gold : lilac, edge(x, i, .14), edge(x + 2, i, .14),
      edge(x + 2, i + 1, .14), edge(x, i + 1, .14))
    for (const x of [55, 70]) m.tri(x === 55 ? violet : iris, [x, 11, 0], edge(x, i), edge(x, i + 1))
  }
  m.at([70, 0, 0], PI / 2, () => {
    m.box(cream, 0, 5.5, -.8, 42, 11, 1.6)
    m.box(violet, 0, 1.24, -.64, 42.5, 2.48, 2.2)
    m.box(paper, 0, 10.9, 0, 44, 1.3, 1.6)
    m.at([0, 12, 1], 0, () => badge(m), 1.48)
    for (const s of sides) {
      m.panel(glass, 14.6 * s, 6.4, .14, 8.5, 5.6)
      m.panel(blue, 14.6 * s, 7.6, .22, 8.5, 3.2)
      m.box(paper, 14.6 * s, 6.4, .38, .76, 6, .8)
      m.box(gold, 14.6 * s, 3.4, .35, 10, .7, 1)
    }
  })
}

export function nestHouse(m: Cut): void {
  flat(m, plank, 0, .02, 0, 144, 48)
  m.box(timber, 0, 2, 0, 138, 4, 42)
  for (let i = -10; i <= 10; i++) flat(m, plank, i * 5, 4.04, 0, 4.62, 35)
  for (const s of sides) m.at([0, 0, 0], s > 0 ? 0 : PI, () => {
    hood(m)
    m.box(cream, 0, 5.5, 20.5, 139, 11, 2)
    m.box(violet, 0, 1.15, 21, 139, 2.3, 2)
    m.box(paper, 0, 10.8, 21.4, 141, 1.4, 3.8)
    m.box(violet, 0, 12.28, 19.42, 110, 1.99, 1.28)
    m.box(gold, 0, 11.3, 22.95, 110, .9, .9)
    for (const x of [-60, -40, -20, 0, 20, 40, 60]) {
      if (s > 0 && Math.abs(x) === 40) {
        m.at([x, 0, 21.6], 0, () => doors(m))
        continue
      }
      m.panel(paper, x, 6.4, 21.57, 16, 6.6)
      m.panel(glass, x, 6.4, 21.66, 14.6, 5.3)
      m.panel(blue, x, 7.55, 21.74, 14.6, 3)
      for (const a of [-4, 4]) m.panel(paper, x + a, 6.4, 21.82, .72, 6)
      m.panel(gold, x, 3.34, 22.48, 16.5, .64)
      flat(m, gold, x, 3.66, 22, 16.5, .96)
    }
    for (const x of [-50, -30, -10, 10, 30, 50]) {
      m.panel(paper, x, 7.6, 19.42, 1.45, 7.2)
      m.panel(paper, x, 6, 21.6, 1.54, 9)
      m.quad(violet, [x - .5, 11.72, 23.34], [x + .5, 11.72, 23.34], [x + .5, 15.6, 16], [x - .5, 15.6, 16])
    }
    m.quad(iris, [-55, 11.7, 23.3], [55, 11.7, 23.3], [55, 15.5, 16], [-55, 15.5, 16])
    m.box(lilac, 0, 15.38, 16, 110, 1.25, 1.64)
    if (s > 0) m.at([0, 12, 23.45], 0, () => badge(m), 1.05)
  })
  m.box(violet, 0, 21, -6, 111, 1.15, 1.45)
  for (let i = -2; i <= 2; i++) {
    const x = 20 * i
    m.at([x, 0, 0], -.4 + .3 * Math.sin(i * 2), () => clutch(m))
    m.box(gold, x, 21, -3.3, 1.3, 1, 6.4)
    lamp(m, x, 16, -.7)
  }
  m.shadowShape(p => {
    p.box(ink, 0, 6.6, 0, 140, 13.2, 43)
    for (const x of [-63, 63]) p.box(ink, x, 15, 0, 16, 10, 32)
  })
}

function hut(m: Cut) {
  const e = (i: number, z: number, r = 0): V =>
    [(11.4 + r) * Math.cos(i * PI / 10), 2.6 + (10.8 + r) * Math.sin(i * PI / 10), z]
  for (let j = 0; j < 10; j++) {
    m.quad(iris, e(j, 8), e(j, -8), e(j + 1, -8), e(j + 1, 8))
    for (const s of sides) {
      m.tri(cream, [0, 2.6, s * 7.5], e(j, s * 7.5), e(j + 1, s * 7.5))
      m.quad(gold, e(j, s * 7, .18), e(j, s * 8, .18), e(j + 1, s * 8, .18), e(j + 1, s * 7, .18))
      m.quad(violet, e(j, s * 8, .18), e(j, s * 8, -.86), e(j + 1, s * 8, -.86), e(j + 1, s * 8, .18))
    }
  }
  m.box(cream, 0, 1.35, 0, 21, 2.7, 15)
  for (const s of sides) m.box(iris, 11 * s, 1.4, 0, 1.2, 2.8, 16)
  oval(m, honey, 0, 4.91, 7.57, 5.65, 4.88, 16)
  oval(m, dark, 0, 4.66, 7.68, 5, 4.4, 16)
  m.disc(straw, 0, .32, 8.4, 6.4, 3.3, 11, .21)
  for (let j = 0; j < 13; j++) {
    const x = (j - 6) * .72
    m.tri(j % 3 ? lemon : cream, [x - .92, .38, 10], [x + 1, .38, 9.72], [x + .35, 1.24 + j % 3 * .38, 7.74])
  }
  oval(m, violet, 0, 11, 7.64, 1.5, 1.5)
  oval(m, cream, .56, 11.4, 7.73, 1.2, 1.2)
}

function pond(m: Cut) {
  for (const [i, c] of [cream, mint, blue, '#0ba9c4'].entries())
    m.disc(c, -9 - .52 * i, .21 + .04 * i, .5 * i, 16 - 1.64 * i, 12 - 1.53 * i, 22, .14)
  for (const [x, z, w] of [[-15, 4, 5], [-11, 5, 2.7], [-7, -2, 5], [-2, 2, 2]] as const) {
    m.at([x, .38, z], PI / 4, () => flat(m, mint, 0, 0, 0, w, .57))
  }
  for (const [x, z] of [[-20, -6], [-19, -8], [-16, -9], [4, 7], [6, 5]] as const) {
    m.lathe('#9baa85', [[.1, 2, 1.6, x, z], [1.55, 1.13, 1, x + .3, z]], 5)
    for (const s of sides) m.tri(green, [x - 1, .35, z], [x + 1, .35, z], [x + s * 2, 4 + s, z - 1])
  }
  for (const [x, z, r] of [[-18, 2, 1.86], [-16, -.5, 1.36], [-6, -5, 1.45]] as const) {
    m.disc(lime, x, .42, z, r, r, 8)
    m.lathe(paper, [[.45, .42, .42, x, z], [1.26, .84, .84, x, z]], 6)
    m.disc(gold, x, 1.32, z, .51, .51, 6)
  }
}

function bunting(m: Cut) {
  for (const x of [-22, 12, 46]) {
    m.box(violet, x, 7.75, -40, .76, 15.5, .76)
    m.post(gold, x, 15.7, -40, 1.08, 1.54, .68, 6)
  }
  for (const x of [-22, 12]) {
    const p = (i: number): V => [x + i * 5.67, 15 - Math.sin(PI * i / 6) * 3, -40]
    for (let i = 0; i < 6; i++) {
      m.beam(ink, p(i), p(i + 1), .24)
      const [u, y] = p(i + .5)
      m.tri([red, paper, iris, gold, blue, orange][i]!, p(i + .06), p(i + .94), [u + .75, y - 5.3, -38.6])
    }
  }
}

function yardRail(m: Cut, d: number, w: number) {
  m.box(cream, 0, .35, d - 2, 2 * w, .7, 4)
  m.box(plank, 0, .27, d - 4, 2 * w - 7, .54, 1.36)
  for (const y of [1.34, 2.46]) m.box(paper, 0, y, d - 4, 2 * w - 8, .49, .58)
  const n = (w - 4) / 4
  for (let i = 0; i < n; i++) {
    const x = i * 8 - w + 4
    m.box(paper, x, 1.42, d - 4, .94, 2.84, .94)
    m.box(i % 2 ? gold : iris, x, 2.8, d - 4, 1.24, .4, 1.24)
  }
}

export function nursery(m: Cut): void {
  flat(m, '#89c950', 0, .04, 0, 120, 96)
  for (let i = 0; i < 12; i++) {
    const [a, b] = arc(i, 12)
    m.disc(i % 2 ? lime : '#b6de60', a * 44, i % 2 ? .056 : .076, b * 31, 11, 9, 12, .14)
  }
  m.disc('#efbd6f', 0, .09, 0, 48, 36, 40, .056)
  m.disc('#ffe09a', 0, .12, 0, 46, 34, 40, .036)
  m.disc(lime, 0, .14, 0, 30, 18, 34, .09)
  m.disc('#83cc58', 0, .17, 0, 27.5, 16.5, 34, .1)
  for (const i of [0, 1, 2, 8, 9, 15, 16, 22, 23, 24, 25, 35]) {
    const [s, c] = arc(i, 40), k = i % 2 ? 1.4 : -1.4
    m.at([s * (38 + k), .14, c * (26 + k)], PI / 2 + tau * i / 40, () => {
      for (const j of [-1, 0, 1]) m.tri('#e9b971', [-.86, 0, -.86], [.86, 0, -.86], [j * 1.8, 0, 2.42 - j * j])
    })
  }
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], -i * PI / 2, () => yardRail(m, i % 2 ? 60 : 48, i % 2 ? 48 : 60))
  pond(m)
  m.at([-41.8, 0, -31.2], .68, () => hut(m), .9)
  bunting(m)
  m.disc('#6bb94c', 14.8, .22, 2, 7.4, 5.26, 12)
  m.at([15, 6.48, 3], .22, () => {
    m.lathe((i, j) => j === 0 || j === 5 ? gold : [red, paper, blue, paper, gold, paper][Math.floor(i / 2) % 6]!,
      [[-6.3, 1, 1], [-5.8, 2.55, 2.55], [-3.4, 5.34, 5.34], [0, 6.36, 6.36],
        [3.4, 5.34, 5.34], [5.8, 2.55, 2.55], [6.3, 1, 1]], 12)
  }, 1, .44, .57)
  for (const [x, z] of [[-49, -19], [-28, -35], [-48, 17], [-21, 37], [22, 39], [45, 28], [32, -31], [-2, -39]] as const) {
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 1.67, v = z + Math.sin(x * i) * 1.46
      m.tri(green, [u - 1, .08, v], [u + 1, .08, v], [u + i, 2.64 - .29 * i * i, v - .78])
      if (i % 2) {
        m.disc(paper, u, 1.35, v, 1.22, 1.22, 8, .31)
        m.disc(gold, u, 1.39, v, .55, .56, 5)
      }
    }
  }
  for (const s of sides) m.at([s * 37, 2.35, 30], s * .48, () => {
    m.at([0, 0, 0], 0, () => {
      m.post(timber, 0, 0, 0, 2.28, 16, 2.28)
      for (const end of sides) {
        m.disc(cream, 0, end * 8.06, 0, 1.83, 1.83, 8)
        m.disc(plank, 0, end * 8.12, 0, .97, .97, 8)
      }
    }, 1, PI / 2)
    m.beam(timber, [-2, 1, 0], [-2.9, 3.4, .82], 1.72)
  })
  for (const [i, c] of [iris, red, glass, iris].entries()) {
    const z = i * 8 - 12
    m.lathe((_, j) => j ? paper : c, [[.08, 2, 2, 50.8, z], [2.4, 3.42, 3.42, 50.8, z], [2.61, 2.85, 2.85, 50.8, z]], 9)
    m.disc(i % 2 ? straw : blue, 50.8, 2.66, z, 2.74, 2.74, 9)
  }
  m.shadowShape(p => {
    p.post(ink, -41.8, 5.1, -31.2, 10, 10, 7)
    p.post(ink, 15, 6, 3, 5.9, 9, 5)
    for (const s of sides) {
      p.box(ink, 0, 1.36, s * 44, 112, 2.72, .62)
      p.box(ink, s * 56, 1.36, 0, .62, 2.72, 88)
      p.box(ink, s * 37, 2, 30, 15, 4, 4)
    }
  })
}

/**
 * A nursery for any area (R291), three squares by three: the lamp room along the back with its front open, two tables of eggs
 * under their lamps, and before it a yard with a low rail, a hut and a bowl.
 */
export function lampHouse(m: Cut): void {
  flat(m, '#89c950', 0, .03, 0, 72, 72)
  m.disc('#efbd6f', 0, .08, 12, 31, 20, 32, .05)
  m.disc('#ffe09a', 0, .11, 12, 29, 18.5, 32, .03)
  m.disc(lime, 0, .14, 12, 17, 9, 26, .08)
  // The lamp room: a floor, a back wall and two ends, a roof on posts that lets the light out in front.
  m.at([0, 0, -24], 0, () => {
    m.box(cream, 0, .5, 0, 58, 1, 22)
    m.box(iris, 0, 6.5, -10.2, 58, 12, 1.6)
    for (const s of sides) m.box(iris, s * 28.2, 6.5, -3, 1.6, 12, 14)
    for (let i = -2; i <= 2; i++) m.box(glass, i * 11, 7.6, -9.2, 7.4, 6, .5)
    for (const x of [-28, -9.4, 9.4, 28]) m.box(paper, x, 6.5, 10.2, 1.5, 12, 1.5)
    m.box(gold, 0, 13, 0, 61, 1.5, 24)
    m.box(violet, 0, 15, -4, 58, 2.6, 15); m.box(lilac, 0, 17, -4.6, 52, 1.6, 10)
    for (const [x, z] of LAMP_TABLES) { table(m, x, z); lamp(m, x, 11.4, z) }
    m.at([0, 19.6, 6.2], 0, () => badge(m), .9)
  })
  for (const s of sides) m.at([s * 34, 0, 11], s * PI / 2, () => rails(m, 24))
  for (const s of sides) m.at([s * 21.4, 0, 34], 0, () => rails(m, 12.6))
  m.at([-23, 0, 1.6], .5, () => hut(m), .62)
  m.disc('#6bb94c', 21, .2, 3, 6, 4.4, 12)
  m.at([21, 4.6, 3], .22, () => m.lathe((i, j) => j === 0 || j === 5 ? gold : [red, paper, blue, paper, gold, paper][Math.floor(i / 2) % 6]!,
    [[-4.4, .7, .7], [-4, 1.8, 1.8], [-2.4, 3.7, 3.7], [0, 4.4, 4.4], [2.4, 3.7, 3.7], [4, 1.8, 1.8], [4.4, .7, .7]], 12), 1, .44, .57)
  for (const [i, c] of [iris, red, glass].entries()) {
    const x = -24 + i * 6.4
    m.lathe((_, j) => j ? paper : c, [[.08, 1.7, 1.7, x, 28], [2, 2.7, 2.7, x, 28], [2.2, 2.2, 2.2, x, 28]], 9)
    m.disc(i % 2 ? straw : blue, x, 2.24, 28, 2.2, 2.2, 9)
  }
  m.shadowShape(p => {
    p.box(ink, 0, 8, -24, 60, 16, 24)
    p.post(ink, -23, 4, 1.6, 6.5, 7, 5)
    for (const s of sides) p.box(ink, s * 34, 1.36, 11, .62, 2.72, 48)
  })
}
/** A run of the yard's rail, `half` metres to each side, facing +Z. */
function rails(m: Cut, half: number) {
  for (const y of [1.34, 2.46]) m.box(paper, 0, y, 0, 2 * half, .49, .58)
  const n = Math.max(1, Math.round(half / 4))
  for (let i = 0; i <= n; i++) {
    const x = -half + (2 * half * i) / n
    m.box(paper, x, 1.42, 0, .94, 2.84, .94)
    m.box(i % 2 ? gold : iris, x, 2.8, 0, 1.24, .4, 1.24)
  }
}

function grain(m: Cut) {
  oval(m, gold, 0, 0, 0, 6.4, 6.4, 16)
  oval(m, violet, 0, 0, .15, 5.74, 5.74, 16)
  m.panel(cream, 0, -1, .28, .46, 7.72)
  for (const s of sides) for (let j = 0; j < 3; j++) {
    const y = 2 * j - 3.6
    m.quad(j === 2 ? lemon : gold, [0, y, .35], [s * 2.36, y + .53, .35],
      [s * 3, y + 2.24, .35], [s * .81, y + 1.7, .35])
  }
  oval(m, lemon, 0, 3.59, .36, .96, 1.52, 6)
}

function shell(m: Cut) {
  for (let i = 0; i < 20; i++) {
    const lip = (j: number, r: number, y: number): V => {
      const [x, z] = arc(j, 20)
      return [x * r, y, z * r]
    }
    const rim = (j: number, r: number) => lip(j, r, j % 2 ? 33.3 : 28.4)
    const k = i + 1
    m.quad(paper, lip(i, 13, 24.5), lip(k, 13, 24.5), rim(k, 14.8), rim(i, 14.8))
    m.quad(cream, rim(i, 14.8), rim(k, 14.8), rim(k, 13.4), rim(i, 13.4))
    m.quad(plank, rim(i, 13.4), rim(k, 13.4), lip(k, 11, 25), lip(i, 11, 25))
  }
  m.lathe(gold, [[24.5, 9, 9], [31, 9.4, 9.3], [36, 10.72, 9.6, 0, -1],
    [41, 9.24, 8.6, 0, -1.4], [44.2, 5.5, 5.3, 0, -1.7], [44.8, 2.5, 2.3, 0, -2]], 14)
  for (let j = 0; j < 3; j++) m.lathe(j === 1 ? red : orange, [
    [40 - j, 2.5, 3, 0, -1 - j * 3], [45 - j, 1.84, 2.1, 0, -3 - j * 3],
    [47.6 - j * 1.4, .4, .46, 0, -6 - j * 3.1],
  ], 7)
  m.lathe(cream, [[31.6, 4.2, 3.9, 0, 9.4], [33, 6.8, 5.3, 0, 9.4],
    [36.2, 6.16, 4.8, 0, 9.4], [37.3, 4, 3.28, 0, 9]], 10)
  m.lathe(timber, [[32.6, 5.82, 5, 0, 9.58], [33.12, 6.8, 5.38, 0, 9.64]], 10)
  for (const s of sides) {
    m.at([s * 7.23, 37.6, 4.97], s * .89, () => {
      loft(m, [[-1.7, 0, 2.83, 3.19], [.46, 0, 3.36, 3.49], [1.18, 0, 2.69, 2.96, -.4 * s],
        [1.65, 0, 2.17, 2.42, -.42 * s]], j => j < 2 ? paper : dark, 12)
      oval(m, paper, -.97 * s, 1, 1.72, .93, .93, 8)
      oval(m, orange, 2.32 * s, -3.47, .8, 1.67, .85)
    }, 1, 0, -.22)
    m.lathe(timber, [[36.02, .89, .72, s * 2.95, 12.68], [36.86, .68, .46, s * 2.95, 12.68]], 8)
    m.at([s * 10.42, 30.64, 9.2], s * .85, () => {
      m.lathe(orange, [[-.4, 3.5, 3.6, 0, -2], [2.5, 3.76, 4, 0, -3], [4.3, 2.5, 2, 0, -2]], 7)
      for (let j = -1; j <= 1; j++) m.lathe(gold, [
        [-1.64 + j * j, .7, 1, j * 2.2, 1.6], [.89, 1.32, 1.8, j * 2.2, 1.56],
        [3.3 - j * j * .66, 1.05, 1.68, j * 2.1, .04],
      ], 6)
    })
  }
}

export function silo(m: Cut): void {
  flat(m, cream, 0, .04, 0, 48, 48)
  m.post(plank, 0, .56, 0, 20, 1.12, 19.6, 12)
  for (let i = 0; i < 6; i++) m.at([0, 0, 0], i * PI / 3 + PI / 6, () => {
    m.box(violet, 0, 5.5, 11, 2.2, 10, 2.2)
    m.box(gold, 0, 1.8, 11, 3.6, 1.52, 3.6)
    m.beam(iris, [0, 3, 11], [5.8, 10, 8.28], 1.2)
  })
  m.post(ink, 0, 3, 0, 3.6, 3.6)
  m.lathe((_, j) => [honey, orange, gold, violet, iris, violet, gold][j]!, [
    [3, 3.5, 3.5], [5, 5.9, 5.9], [10, 13, 13], [11.3, 13.6, 13.6],
    [12, 13, 13], [23.1, 13, 13], [24, 13.65, 13.65], [25.6, 13.65, 13.65],
  ], 16)
  for (const y of [13, 22]) m.post(lilac, 0, y, 0, 13.16, .5, 13.16, 16)
  m.at([0, 0, 0], PI / 2, () => {
    shell(m)
    m.at([0, 17.68, 13.62], 0, () => grain(m), 1.15)
  })
  m.at([0, 0, 0], PI - .33, () => {
    for (const s of sides) {
      m.box(ink, 2.17 * s, 14.65, 15.3, .62, 28.6, .78)
      for (const y of [8, 17, 26]) m.box(gold, 2.17 * s, y, 13.28, .66, .83, 4.44)
    }
    for (let i = 0; i < 13; i++) m.box(paper, 0, 2 + 2.04 * i, 15.32, 4.42, .48, .66)
  })
  m.box(violet, 0, 5, 10, 7.6, 8, 2.3)
  m.panel(glass, 0, 4.84, 11.2, 6, 6.8)
  m.box(gold, 1.8, 4.7, 11.5, .8, 1.8, .64)
  m.at([0, 0, 0], .73, () => {
    m.box(violet, 0, 16.4, 13, 7, 8, 2)
    m.box(ink, 0, 15.7, 14.2, 5.54, 6, 1)
    m.beam(gold, [0, 15, 13.6], [0, 7, 21], 5.44, 1.22)
    for (const s of sides) m.beam(orange, [2.72 * s, 16, 13.6], [2.72 * s, 8, 21], .78, 2.2)
    m.lathe((_, j) => j ? cream : sea, [[.05, 4, 2.4, 0, 20], [4.8, 5.36, 3.6, 0, 20], [5.4, 5, 3, 0, 20]], 10)
    m.post(straw, 0, 5.87, 20, 2.96, 1.2, 1.34, 9)
  })
  for (const [z, size] of [[-7.2, .83], [-2.3, 1]] as const) m.at([15, 1.08, z], .6, () => {
    m.lathe((_, j) => j === 1 ? gold : j === 3 ? timber : cream, [
      [0, 2.4, 2.3], [1.58, 3, 2.7], [3.1, 2.9, 2.55],
      [5.2, 1.19, 1.3], [5.67, 1, 1.1], [6.5, 1.87, 1.54],
    ], 7)
  }, size)
  m.shadowShape(p => p.lathe(ink, [[1, 11, 11], [13, 13, 13], [31, 14, 14], [44, 8, 8]], 10))
}

const fleck: Record<SpeciesId, string> = {
  gallimimus: paper, velociraptor: mint, triceratops: '#17575c', tyrannosaurus: '#512338',
  dilophosaurus: brick, stegosaurus: gold, diplodocus: cream,
}

export function egg(m: Cut, species: SpeciesId): void {
  const skin = natural[species], spot = fleck[species]
  const profile = [[0, .82], [.48, 1.46], [1.55, 1.8], [2.74, 1.71], [3.82, 1.34], [4.64, .84], [5, .33]] as const
  const edge = (i: number, j: number): V => {
    const [y, r] = profile[j]!, [x, z] = arc(i, 16)
    return [r * x, y, r * z]
  }
  for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) {
    const k = i % 4
    let a = false, b = false, flip = false
    switch (species) {
      case 'gallimimus':
        a = j === 1 || j >= 3 && (i - j + 4) % 4 === 0
        b = j === 1 || j >= 3 && (i - j + 5) % 4 === 0
        break
      case 'velociraptor':
        flip = i % 2 === 1
        a = j === 4 || j === 3
        b = j === 3 || j === 2
        break
      case 'triceratops': a = b = j === 4 ? k < 2 : j === 2 && i % 8 >= 5; break
      case 'tyrannosaurus': a = k === 0 && j >= 2; b = k === 0 && j >= 1 || k === 1 && j >= 4; break
      case 'dilophosaurus': a = b = j === 2 || j >= 4 && i % 8 < 4; break
      case 'stegosaurus':
        flip = j === 3 ? k === 0 : k === 1
        a = j === 4 && k < 2
        b = j === 3 && k < 2
        break
      case 'diplodocus': a = b = j === 1 || j === 4 || j === 3 && i % 8 < 2; break
    }
    const l = edge(i, j), r = edge(i + 1, j), u = edge(i + 1, j + 1), v = edge(i, j + 1)
    m.tri(a ? spot : skin, l, r, flip ? v : u)
    m.tri(b ? spot : skin, flip ? r : l, u, v)
  }
  m.disc(skin, 0, 5, 0, .33, .33)
  m.disc(skin, 0, 0, 0, .82, .82)
  m.shadowShape(p => p.lathe(ink, [[0, 1, 1], [2, 1.8, 1.8], [4.8, .7, .7]], 6))
}

function crown(m: Cut, species: SpeciesId) {
  m.surface = tile.hide
  switch (species) {
    case 'triceratops': {
      const rim = (i: number, r: number, z: number): V => {
        const [s, c] = arc(i, 16)
        return [s * r * .325, .084 + c * r * .265, z - .142 * r * c - .04 * Math.abs(s)]
      }
      for (let i = 0; i < 16; i++) {
        const a = rim(i, .73, -.044), b = rim(i + 1, .73, -.044)
        const l = rim(i, i % 2 ? 1 : .9, -.098), r = rim(i + 1, i % 2 ? .9 : 1, -.098)
        m.tri(fleck.triceratops, [0, .04, .034], b, a)
        m.quad(i % 4 === 1 ? gold : orange, a, b, r, l)
        m.tri(i % 2 ? fleck.triceratops : natural.triceratops, [0, .08, -.195], l, r)
      }
      m.surface = tile.tooth
      for (const s of sides) m.lathe((_, j) => j ? paper : cream, [
        [.115, .057, .055, s * .103, .054], [.197, .042, .052, s * .127, .105],
        [.265, .012, .013, s * .151, .185],
      ], 6)
      m.lathe(paper, [[-.011, .044, .05, 0, .247], [.111, .011, .012, 0, .262]], 6)
      break
    }
    case 'dilophosaurus':
      for (const s of sides) {
        m.lathe((_, j) => [brick, red, gold][j]!, [
          [.123, .058, .135, s * .063, .046], [.204, .054, .148, s * .087, .047],
          [.277, .041, .115, s * .115, .029 + .025 * s], [.309, .026, .062, s * .12, .019 + .03 * s],
        ], 7)
        for (let i = 0; i < 5; i++) {
          const lobe = (j: number): V => [s * (.193 + .116 * Math.sin(j * PI / 5)), .137 - j * .061, -.09 - j * .01]
          m.tri(i % 2 ? red : gold, [s * .083, 0, -.02], lobe(i), lobe(i + 1))
        }
      }
      break
    case 'velociraptor':
    case 'gallimimus': {
      const quills = species === 'velociraptor'
      for (const s of [-1, 0, 1]) {
        const h = (quills ? .32 : .226) - .066 * s * s
        loft(m, [[-.27 + s * s * .065, h, .012, .011, s * .135],
          [-.109, h * .78, .061, .055, s * .081], [.039, .126, .046, .034, s * .042]],
        j => quills ? (j ? mint : s ? ink : gold) : j ? dark : paper, 5)
      }
      break
    }
    case 'tyrannosaurus':
      for (const s of sides) m.lathe((_, j) => j ? red : gold, [
        [.108, .074, .086, .113 * s, .041], [.192, .064, .07, .119 * s, .026],
        [.246, .038, .044, .132 * s, -.039],
      ], 6)
      break
    case 'diplodocus':
      for (const s of sides) m.lathe(gold, [[.132, .041, .042, s * .059, -.027], [.19, .022, .025, s * .069, -.046]], 5)
      break
  }
}

function face(m: Cut, chin: Cut, species: SpeciesId) {
  const skin = natural[species], rex = species === 'tyrannosaurus'
  const bill = species === 'gallimimus', beak = species === 'triceratops' || species === 'stegosaurus'
  const w = rex ? .178 : bill ? .093 : beak ? .096 : .123, h = rex ? .119 : bill ? .053 : .078
  const nose = beak ? ink : bill ? dark : species === 'diplodocus' ? mint : skin
  m.surface = tile.hide
  loft(m, [
    [-.143, .026, .088, .091], [-.041, .027, .19, .165], [.072, .021, .201, .172],
    [.159, -.01, .163, .134], [.24, h - .103, w, h], [.296, h - .111, w, h * .94],
    [.336, h - .119, w * .76, h * .65],
  ], (j, i) => {
    const lip = i === 3 || i === 4
    m.surface = (j === 3 || j === 4) && lip || j >= 4 && (bill || beak) ? tile.tooth : tile.hide
    if ((j === 3 || j === 4) && lip) return dark
    if (j >= 4) return nose
    if (lip || j < 3 && (i === 2 || i === 5)) return cream
    if (j === 1 && bill) return dark
    return skin
  })
  m.shadowShape(p => p.lathe(ink, [[-.13, .13, .16, 0, .109], [.028, .2, .224, 0, .092], [.182, .105, .108]], 6))
  chin.surface = tile.tooth
  loft(chin, [[-.035, -.006, .119, .049], [.059, -.02, w * 1.05, .046],
    [.155, -.012, w * .92, .038], [.192, .004, w * .66, .021]],
    (_, i) => i === 0 || i === 5 ? dark : paper, 6)
  chin.lathe('#eb5b6c', [[.006, w * .66, .061, 0, .115], [.028, w * .53, .048, 0, .117]], 6)
  m.surface = tile.tooth
  for (const s of sides) {
    m.at([s * .147, .056, .127], s * .816, () => {
      loft(m, [[-.05, 0, .075, .078], [.01, 0, .084, .091], [.033, 0, .07, .077, -s * .009],
        [.042, -.002, .057, .063, -s * .011]], j => j < 2 ? paper : dark)
      oval(m, paper, -.03 * s, .022, .043, .023, .025, 8)
      oval(m, gold, .013 * s, -.032, .043, .011, .009, 5)
    }, 1, 0, -.31)
    if (!bill && !beak) m.lathe(dark, [[1.5 * h - .122, .019, .023, s * w * .54, .277],
      [1.79 * h - .101, .015, .019, s * w * .54, .277]], 4)
    if (rex) for (const z of [.205, .281])
      m.lathe(paper, [[-.149, .005, .004, s * .139, z], [-.055, .025, .029, s * .143, z]], 4)
  }
  crown(m, species)
}

function plate(m: Cut, z: number, y: number, s: number, h: number) {
  m.at([s * .046, y, z], 0, () => {
    const edge: V[] = [[0, 0, -.18], [0, .58, -.36], [0, 1, -.08], [0, .87, .22], [0, .52, .32], [0, 0, .16]]
    for (const t of sides) for (let i = 0; i < 6; i++)
      m.tri(i === 2 ? lemon : i === 1 || i === 3 ? gold : '#ff5872', [t * .17, .46, 0], edge[i]!, edge[(i + 1) % 6]!)
  }, h, -s * .42, -.14)
}

function toes(m: Cut, x: number, z: number, four: boolean, species: SpeciesId) {
  const w = four ? .087 : .115
  m.surface = tile.hide
  m.lathe((_, j) => j === 0 ? cream : natural[species], [
    [0, w, w * 1.16, x, z + .038], [.058, w * 1.1, w * 1.31, x, z + .038],
    [.181, w * 1.1, w * 1.21, x, z + .009],
    [four ? .32 : .37, w * .8, w * .9, x, z],
  ], 6)
  m.surface = tile.tooth
  for (let j = -1; j <= 1; j++) {
    const u = x + j * w * .49
    const v = z + .038 + w * (1.29 - .33 * j * j)
    const tip: V = [u, .012, v + (four ? .014 : .038)], ridge: V = [u, .066, v + .004]
    for (const s of sides) m.tri(paper, [u + s * .036, .027, v - .04], ridge, tip)
    m.tri(cream, [u - .036, .027, v - .04], [u + .036, .027, v - .04], ridge)
  }
}

export function hatchling(press: Press, species: SpeciesId): AssetInstance {
  const long = species === 'diplodocus', bird = species === 'gallimimus', rex = species === 'tyrannosaurus'
  const plates = species === 'stegosaurus', horns = species === 'triceratops', four = plates || horns || long
  const skin = natural[species], quills = species === 'velociraptor'
  const height = four ? .274 : bird ? .387 : .348
  const poll = long ? .45 : bird ? .274 : plates ? .092 : horns ? .179 : rex ? .218 : .186
  const reach = long || plates ? .246 : bird ? .208 : .183
  const m = new Cut(press), skull = new Cut(press), jaw = new Cut(press), brush = new Cut(press)
  m.surface = brush.surface = tile.hide
  loft(m, [
    [-.316, .026, .093, .096], [-.218, .044, .179, .175], [-.083, .028, .222, plates ? .242 : .201],
    [.044, .005, .202, .196], [.139, .024, .155, .158], [.187, .058, .107, .098],
  ], (j, i) => {
    if (i === 3 || i === 4) return cream
    if (i === 0 || i === 7) return bird ? dark : quills ? mint : j % 2 ? skin : plain(press, 'tail', fleck[species], skin)
    return skin
  })
  if (!plates) m.lathe((i, j) => i === 0 || i === 5 ? cream : (long || bird) && j === 2 ? (bird ? dark : mint) : skin, [
    [-.02, .163, .14, 0, .077], [poll * .38, .121, .13, 0, .143],
    [poll * .64, long || bird ? .082 : .131, .111, 0, reach - .066],
    [poll * .81, .104, .102, 0, reach - .058], [poll, .096, .11, 0, reach],
  ], 6)
  m.shadowShape(p => p.lathe(ink, [[-.154, .16, .204, 0, -.067], [.044, .22, .291, 0, -.076], [.2, .11, .195, 0, -.091]], 6))
  if (plates) {
    for (const [i, h] of [.155, .23, .288, .248, .172].entries())
      plate(m, -.285 + i * .096, [.123, .183, .222, .2, .159][i]!, i % 2 ? -1 : 1, h)
  }
  if (!four) for (const s of sides) {
    m.lathe(rex ? gold : skin, [[-.086, .044, .046, s * .215, .08], [.039, .061, .06, s * .162, .081]], 6)
    loft(m, [[.046, -.075, .042, .047, s * .21], [rex ? .142 : .194, -.06, .037, .033, s * .21],
      [rex ? .174 : .228, -.108, .019, .021, s * .208]], j => j ? paper : rex ? gold : skin, 5)
    if (bird || quills) for (let j = 0; j < 3; j++)
      m.tri(j === 1 ? paper : quills ? mint : dark, [s * .216, .062 - j * .039, .085],
        [s * .245, -.002 - j * .037, .118], [s * .286, -.037 - j * .069, -.081 + j * .022])
  }
  loft(brush, [
    [-.319, .142, .021, .018, .035], [-.274, .098, .049, .048, .025],
    [-.195, .041, .061, .068], [-.105, .005, .093, .094], [.036, 0, .139, .131],
  ], (j, i) => j === 0 ? (quills ? gold : plain(press, 'tail', fleck[species], skin)) : j === 1 ? plain(press, 'tail', long ? mint : paper, skin)
    : i === 2 || i === 3 ? cream : skin, 6)
  if (plates) {
    brush.surface = tile.tooth
    for (const s of sides) brush.lathe(paper, [[.079, .034, .032, .016, -.214],
      [.161, .009, .01, s * .134, -.28]], 5)
  }
  face(skull, jaw, species)
  const { traits } = press, girth = girthOf(traits)
  if (traits) {
    const cuts = [skull, m, brush], first = cuts.map(c => c.vertexCount)
    little(traits, species, { head: skull, trunk: m, tail: brush }, poll, reach, !plates)
    cuts.forEach((c, i) => { c.crowned = [first[i]!, c.vertexCount] })
    if (traits.throat) {
      // What will be a mother's red throat is a red bib.
      m.surface = tile.tooth
      const w = .05 + .022 * traits.throat
      if (plates) loft(m, [[.1, -.13, w * .7, .02], [.17, -.09, w, .03], [.24, -.05, w * .6, .02]], '#e8352c', 6)
      else m.lathe('#e8352c', [[-.03, w * .7, .035, 0, .19], [poll * .3, w, .05, 0, .24], [poll * .62, w * .72, .035, 0, reach + .05]], 6)
      m.surface = tile.hide
    }
    fillTrunk(m, girth, 0, .06, .2)
  }

  const root = new Group(), body = m.finish(), head = skull.finish(), chin = jaw.finish(false), tail = brush.finish(false)
  if (traits) dress({ ...traits, throat: 0 }, { unit: body.geometry.userData.half as number, rump: -.226, withers: .1, eyes: reach + .127 }, [
    { mesh: body, where: 'trunk', from: 0 }, { mesh: tail, where: 'tail', from: -.226 }, { mesh: head, where: 'head', from: reach },
  ])
  body.name = 'body'; head.name = 'head'; tail.name = 'tail'
  root.add(body)
  body.add(head, tail)
  head.add(chin)
  head.position.set(0, poll, reach)
  chin.position.set(0, -.107, .127)
  tail.position.set(0, .024, -.226)
  const feet = sides.map(s => {
    const pair = new Cut(press)
    toes(pair, s * .133, four ? -.18 : -.06, four, species)
    if (four) toes(pair, -s * .128, .099, true, species)
    const foot = pair.finish(false)
    root.add(foot)
    return foot
  })

  const lengths = { idle: 3.6, walk: four ? .72 : .61, call: .92 }
  const baby = instance(root, lengths, (clip, t) => {
    const walk = clip === 'walk', call = clip === 'call'
    const cycle = call ? clamp(t / lengths.call) : t / (walk ? lengths.walk : lengths.idle)
    const u = cycle - Math.floor(cycle), phase = cycle * tau, wave = Math.sin(phase)
    const look = walk || call ? 0 : ease((u - .1) * 9) - 1.72 * ease((u - .44) * 9) + .72 * ease((u - .82) * 8)
    const shout = call ? ease((cycle - .17) * 5) * ease((.91 - cycle) * 4) : 0
    const flight = clamp((cycle - .22) / .47), hop = call ? 4 * flight * (1 - flight) : 0
    const squat = call ? (four ? .043 : .06) * (Math.sin(PI * clamp(cycle / .22)) ** 2 + Math.sin(PI * clamp((cycle - .69) / .31)) ** 2) : 0
    const rock = wave * (walk ? .095 : .024)
    const bounce = walk ? .043 * wave * wave : call ? -squat : .011 * Math.sin(2 * phase)
    body.position.set(-rock * .34, height + bounce + hop * .174, 0)
    body.rotation.set(-shout * .114 + bounce * .48, -rock, rock)
    head.rotation.set(-.56 * shout - .17 * Math.abs(look) - .074 * Math.sin(2 * phase),
      .62 * look + rock * .65, -.16 * look - rock * .7)
    chin.rotation.x = shout * .85 + .028 * (1 - Math.cos(phase * 3))
    tail.rotation.set(-.32 * shout + .12 * Math.sin(phase * 2), (walk ? .47 : .24) * Math.sin(phase * (walk ? 1 : 3)), 0)
    feet.forEach((foot, i) => {
      const gait = step(u + i * .5, .56)
      const lift = walk ? .089 * gait.lift : 0
      foot.position.set(0, hop * .174 + lift, walk ? gait.forward * .084 : 0)
      foot.scale.y = 1 + (bounce - lift) * .7 / height
    })
  })
  baby.setPose('idle', 0)
  return baby
}

/** Curled as it lies in its shell (src/game/areas/portrait.ts): chin on its chest, tail round under it, feet drawn up. */
export function curl(baby: AssetInstance): AssetInstance {
  baby.setPose('idle', 0)
  const [body, head, tail] = ['body', 'head', 'tail'].map(n => baby.root.getObjectByName(n)!) as [Object3D, Object3D, Object3D]
  body.rotation.x = -.5
  head.rotation.set(1.05, 0, 0)
  head.position.z -= .03
  tail.rotation.x = -1.95
  tail.scale.set(1.25, 1.25, 1.9)
  for (const foot of baby.root.children) if (foot !== body) { foot.position.set(0, .13, .1); foot.scale.setScalar(.8) }
  return baby
}
