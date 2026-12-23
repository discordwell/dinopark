/**
 * What the cliffs and the hatchery are furnished with at night (src/core/data/houses/hearts), each prop drawn to the solid the rules give it
 * (PROPS, src/core/data/houses/props.ts). What the day drew of the same things is drawn here again, at a person's size: its rock, its
 * mast, its eggs, the chick on its silo, the head of its pteranodon.
 */
import type { DressName, PropName } from '../../../../contract/houses.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import { ink, random, tile, type Cut, type V } from '../ink.ts'
import { mast } from '../areas/cliffs/lookout.ts'
import { stack } from '../areas/cliffs/rock.ts'
import { badge, egg, shell } from '../areas/hatchery.ts'

const PI = Math.PI
const straw = ['#a98c4a', '#96793d', '#b89a55', '#836a36'] as const
const cream = '#d6cba4'
const shellWhite = '#cfc8b0'
const wood = '#6b5136'
const violet = '#3c3370'
const gold = '#a98d45'
/** A pteranodon's coat as the dark leaves it, and its wing's skin. */
export const FLYER_DARK = '#8f2450'
const membrane = ['#6d2742', '#5a2138', '#7b3049'] as const
const LAID: readonly SpeciesId[] = ['stegosaurus', 'gallimimus', 'triceratops', 'velociraptor', 'dilophosaurus', 'diplodocus']

/** The day's egg, five high as it is drawn, `h` metres high here. */
const eggOf = (m: Cut, x: number, y: number, z: number, h: number, seed: number, lean = 0): void => m.at([x, y, z], seed * 1.7, () => egg(m, LAID[seed % LAID.length]!), h / 5, lean)

/** Loose straws about a ring `r` out, up to `h` high. */
function wisps(m: Cut, r: number, h: number, n: number, seed: number, gap = 0): void {
  const rng = random(seed + 5)
  for (let i = 0; i < n; i++) {
    const a = gap + rng() * (2 * PI - 2 * gap)
    const [s, c] = [Math.sin(a), Math.cos(a)]
    const [q, l, y] = [r + (rng() - 0.5) * 0.7, 0.4 + rng() * 0.5, h * (0.3 + 0.75 * rng())]
    const t = rng() < 0.5 ? 1 : -1
    m.tri(straw[i % 4]!, [s * q, y, c * q], [s * (q + 0.1) + c * l * t, y + 0.12, c * (q + 0.1) - s * l * t], [s * (q + 0.16) + c * l * t, y + 0.02, c * (q + 0.16) - s * l * t])
  }
}

export const PLACE_PROPS: Pick<Readonly<Record<PropName, (m: Cut, seed: number) => void>>, 'nest' | 'nestRock' | 'eggTable' | 'hut' | 'ball' | 'log' | 'bowl' | 'crag' | 'cragMast' | 'hung' | 'spyglass'> = {
  nest(m, seed) {
    m.disc('#5a4a2c', 0, 0.06, 0, 3.6, 3.6, 12)
    for (let i = 1; i < 10; i++) m.at([Math.sin((i * PI) / 5) * 3.72, 0, Math.cos((i * PI) / 5) * 3.72], (i * PI) / 5, () => {
      m.box(straw[(i + seed) % 4]!, 0, 0.34, 0, 2.5, 0.68, 0.96)
      m.box(straw[(i * 3 + seed) % 4]!, 0.06, 0.84, 0.02, 2.46, 0.42, 0.8)
      m.box(straw[(i + seed + 2) % 4]!, -0.05, 1.12, -0.03, 2.36, 0.24, 0.62)
      for (const s of [-1, 1]) m.box('#5b4725', s * 0.7, 0.62, 0, 0.06, 1.2, 1)
    })
    wisps(m, 3.75, 1.2, 70, seed, 0.4)
    wisps(m, 2.6, 0.12, 24, seed + 9)
    eggOf(m, -1.5, 0, -1.1, 1.55, seed)
    eggOf(m, 1.3, 0, -1.7, 1.55, seed + 1, 0.08)
    eggOf(m, 1.7, 0, 0.7, 1.3, seed + 2, -0.1)
  },
  nestRock(m, seed) {
    m.lathe((i) => straw[(i + seed) % 4]!, [[0, 1.5, 1.5], [0.55, 1.62, 1.62], [0.86, 1.3, 1.3], [0.6, 0.86, 0.86]], 11)
    wisps(m, 1.4, 0.8, 30, seed)
    for (const [x, z, h] of [[-0.3, 0.2, 0.62], [0.34, 0.1, 0.56], [0, -0.36, 0.6]] as const) eggOf(m, x, 0.56, z, h, seed, 0.1)
  },
  eggTable(m, seed) {
    m.lathe((_, j) => [violet, cream, violet, gold][j] ?? violet, [[0, 1.5, 1.5], [0.2, 1.46, 1.46], [0.86, 1.3, 1.3], [0.96, 2.16, 2.16], [1.14, 2.2, 2.2]], 14)
    m.disc(straw[1], 0, 1.16, 0, 2.05, 2.05, 14)
    m.lathe((i) => straw[(i + seed) % 4]!, [[1.14, 1.3, 1.3], [1.34, 1.6, 1.6], [1.16, 2, 2]], 14, false)
    wisps(m, 1.8, 0, 0, seed)
    eggOf(m, 0, 1.18, 0, 1.72, seed)
  },
  hut(m) {
    // Half an eggshell set over its straw: ten sides, the one toward +z cut to a crawl.
    const at = (k: number, r: number, y: number): V => [Math.sin(((k - 0.5) * PI) / 5) * r, y, Math.cos(((k - 0.5) * PI) / 5) * r]
    m.disc('#6b5a30', 0, 0.05, 0, 3.2, 3.2, 12)
    for (let i = 0; i < 10; i++) {
      const low = i === 0 ? 1.3 : 0
      m.quad(i % 2 ? '#4a3f86' : '#54489a', at(i, 3.48, low), at(i + 1, 3.48, low), at(i + 1, 3.48, 2.5), at(i, 3.48, 2.5))
      m.quad('#8d8468', at(i + 1, 3.16, low), at(i, 3.16, low), at(i, 3.16, 2.5), at(i + 1, 3.16, 2.5))
      m.quad(gold, at(i, 3.54, 2.34), at(i + 1, 3.54, 2.34), at(i + 1, 3.54, 2.6), at(i, 3.54, 2.6))
      for (const [r0, y0, r1, y1] of [[3.48, 2.5, 2.7, 3.4], [2.7, 3.4, 1.4, 3.96], [1.4, 3.96, 0.02, 4.1]] as const) {
        m.quad(i % 2 ? shellWhite : cream, at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1), at(i, r1, y1))
        m.quad('#6f684f', at(i + 1, r0 - 0.2, y0), at(i, r0 - 0.2, y0), at(i, Math.max(0.01, r1 - 0.2), y1 - 0.12), at(i + 1, Math.max(0.01, r1 - 0.2), y1 - 0.12))
      }
    }
    m.quad('#2a2348', at(1, 3.48, 1.3), at(0, 3.48, 1.3), at(0, 3.16, 1.3), at(1, 3.16, 1.3))
    for (const s of [-1, 1]) m.box(gold, s * 1.05, 0.66, 3.32, 0.16, 1.32, 0.46)
    m.box(gold, 0, 1.4, 3.36, 2.3, 0.2, 0.46)
    m.at([0, 2.02, 3.46], 0, () => badge(m), 0.1)
    wisps(m, 2.4, 0.16, 40, 11)
  },
  ball(m) {
    const stripe = ['#8c3529', cream, '#2d6470', cream, '#8a742f', cream]
    m.lathe((i) => stripe[i % 6]!, [[0.02, 0.2, 0.2], [0.22, 0.66, 0.66], [0.62, 0.98, 0.98], [1.1, 1.08, 1.08], [1.58, 0.98, 0.98], [1.98, 0.66, 0.66], [2.18, 0.2, 0.2]], 12)
  },
  log(m, seed) {
    m.at([0, 0.62, 0], 0, () => {
      m.lathe((i) => ['#5c4a36', '#4b3c2c', '#67543d'][(i + seed) % 3]!, [[-2.4, 0.56, 0.56], [-1, 0.62, 0.62], [1.2, 0.58, 0.58], [2.4, 0.55, 0.55]], 9)
      for (const y of [-2.41, 2.41]) m.lathe('#a5875c', [[y, 0.42, 0.42], [y + 0.01 * Math.sign(y), 0.4, 0.4]], 9)
    }, 1, PI / 2)
    m.at([0.8, 1.1, 0], 0.4, () => m.beam('#4b3c2c', [0, 0, 0], [0.1, 0.36, 0.5], 0.16))
  },
  bowl(m, seed) {
    m.lathe((_, j) => (j === 0 ? ink : ['#7a3a2c', '#2d5a66', '#86702f', '#4c4486'][seed % 4]!), [[0, 0.5, 0.5], [0.1, 0.56, 0.56], [0.62, 0.86, 0.86], [0.7, 0.78, 0.78], [0.24, 0.5, 0.5]], 10)
  },
  crag(m, seed) {
    stack(m, seed + 3, -3.2, -0.8, 4.7, 4.7, 0, 9.5, '#8c9490', 10)
    stack(m, seed + 8, 6.2, 0.4, 3.5, 3.5, 0, 6.4, '#838b88', 8)
    m.lathe((i) => ['#6b7480', '#59626e', '#7a838c'][i % 3]!, [[1.3, 1.5, 1.5, 2.1, -0.4], [1.62, 2.25, 2.25, 2.1, -0.4], [2.6, 2.3, 2.2, 2.1, -0.4], [3.2, 1.2, 1.3, 2.1, -0.4]], 7)
    for (const [x, z, r] of [[-6.6, 3.6, 0.8], [9, 3.4, 0.7], [2.2, 3, 0.5]] as const) m.lathe('#5f6874', [[0, r, r * 0.9, x, z], [r * 0.7, r * 0.55, r * 0.6, x, z]], 6)
  },
  cragMast(m, seed) {
    stack(m, seed + 5, 0, 0, 5.5, 5.5, 0, 7, '#8c9490', 10)
    m.at([0, 7, 0], 0, () => mast(m), 0.57)
  },
  hung(m) {
    // Folded like sacking over a nail: the wings down its sides, their long fingers crossed below, its feet up at the lip.
    m.lathe((i) => (i % 3 === 0 ? membrane[1] : FLYER_DARK), [[0.36, 0.05, 0.05, 0, 0.3], [0.8, 0.3, 0.2, 0, 0.3], [1.5, 0.42, 0.28, 0, 0.3], [2.1, 0.32, 0.22, 0, 0.26], [2.42, 0.12, 0.1, 0, 0.2]], 8)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const [a, b] = [0.2 + k * 0.1, 0.3 + k * 0.1]
        const [p, q]: [V, V] = [[s * a, 2.16 - k * 0.1, 0.5 - k * 0.07], [s * b, 2.06 - k * 0.12, 0.42 - k * 0.09]]
        m.quad(membrane[k % 3]!, p, q, [s * (0.12 + k * 0.05), 0.2 + k * 0.14, 0.42 - k * 0.03], [s * (0.04 + k * 0.05), 0.14 + k * 0.12, 0.5 - k * 0.03])
        m.quad(membrane[(k + 1) % 3]!, q, p, [s * (0.04 + k * 0.05), 0.14 + k * 0.12, 0.5 - k * 0.03], [s * (0.12 + k * 0.05), 0.2 + k * 0.14, 0.42 - k * 0.03])
      }
      m.beam('#4c1c31', [s * 0.24, 2.2, 0.44], [s * 0.5, 1.4, 0.44], 0.07)
      m.beam('#4c1c31', [s * 0.5, 1.4, 0.44], [s * -0.06, 0.06, 0.5], 0.05)
      m.beam('#a5762c', [s * 0.12, 2.4, 0.2], [s * 0.16, 2.64, 0.05], 0.07)
      for (const t of [-0.05, 0.05]) m.beam('#a5762c', [s * 0.16 + t, 2.66, 0.06], [s * 0.16 + t * 2, 2.72, -0.1], 0.03)
    }
  },
  spyglass(m) {
    m.lathe(ink, [[0, 0.24, 0.24], [0.08, 0.24, 0.24]], 8)
    m.box('#2d5a66', 0, 0.55, 0, 0.12, 1.1, 0.12)
    m.at([0, 1.16, 0], 0, () => { m.box('#2d5a66', 0, 0, 0, 0.3, 0.24, 0.5); for (const s of [-1, 1]) m.box(gold, s * 0.08, 0.02, -0.28, 0.11, 0.13, 0.06) }, 1, 0, 0.12)
  },
}

/** The day draws the chick from 24.5 up; on the silo of the night it stands from its dress's own height. */
const CHICK = { foot: 24.5, scale: 0.62 } as const

export const PLACE_DRESS: Pick<Readonly<Record<DressName, (m: Cut, seed: number, size: number) => void>>, 'chick' | 'eggSign' | 'eggShells' | 'wingDead' | 'ropes'> = {
  chick(m, _seed, size) {
    m.at([0, -CHICK.foot * CHICK.scale * size, 0], 0, () => {
      shell(m)
      // What the day sees from above the night sees against the sky: its bill open past the shell's edge, its crest up.
      m.beam('#a8602c', [0, 36.4, 9], [0, 34.6, 21.5], 6, 2.6)
      m.beam('#8a4c22', [0, 33, 9], [0, 29.8, 19.5], 5, 1.8)
      for (const [x, z, h] of [[0, -1, 14], [-2.4, -4.6, 10.6], [2.2, -7.6, 8.4]] as const) m.beam('#9a4a26', [x * 0.4, 42, z], [x, 43 + h, z - 4.4], 2.6, 1.6)
      // Its eyes take the light as a live one's do, from anywhere.
      const was = m.surface
      if (m.night) m.surface = tile.lens
      for (const s of [-1, 1]) m.at([s * 7.23, 37.6, 4.97], s * 0.89, () => m.box('#cdb878', -0.97 * s, 1, 1.8, 0.8, 0.8, 0.16), 1, 0, -0.22)
      m.surface = was
    }, CHICK.scale * size)
  },
  eggSign: (m, _seed, size) => m.at([0, 0, 0.06], 0, () => badge(m), 0.22 * size),
  eggShells(m, seed) {
    // One broken from inside, or from outside: the cup of it on its side, pieces about, what ran out.
    const r = random(seed + 3)
    m.disc('#4a4022', 0.2, 0.024, 0.1, 1.3, 0.8, 11, 0.4)
    m.at([0, 0.34, 0], r() * 6, () => {
      for (let i = 0; i < 9; i++) {
        const p = (k: number, y: number, q: number): V => [Math.sin((k * 2 * PI) / 9) * q, y, Math.cos((k * 2 * PI) / 9) * q]
        const lip = (k: number): number => 0.5 + 0.22 * ((k * 5) % 3)
        m.quad(shellWhite, p(i, 0, 0.2), p(i + 1, 0, 0.2), p(i + 1, lip(i + 1), 0.52), p(i, lip(i), 0.52))
        m.quad('#8f8768', p(i + 1, 0, 0.18), p(i, 0, 0.18), p(i, lip(i), 0.5), p(i + 1, lip(i + 1), 0.5))
      }
    }, 1, 1.2)
    for (let i = 0; i < 13; i++) {
      const [x, z, s, a] = [(r() - 0.5) * 3, (r() - 0.5) * 2.4, 0.1 + r() * 0.2, r() * 6]
      const p = (k: number): V => [x + s * Math.sin(a + k), 0.05 + (k === 0 ? 0.09 : 0), z + s * Math.cos(a + k)]
      m.tri(i % 3 ? shellWhite : '#a39a7c', p(0), p(2.2), p(4.1))
    }
  },
  wingDead(m, seed) {
    // A wing as long as a car, spread where it fell, and not much else.
    m.at([0, 0.05, 0], seed, () => {
      const bones: V[] = [[-0.6, 0.12, 0], [0.7, 0.22, -0.5], [1.7, 0.18, -0.9], [3.6, 0.04, 0.1]]
      const hem: V[] = [[-0.7, 0.02, 1.1], [0.5, 0.05, 1.3], [1.5, 0.03, 1.2], [2.6, 0.02, 0.8]]
      for (let i = 0; i < 3; i++) m.quad(membrane[i]!, hem[i]!, hem[i + 1]!, bones[i + 1]!, bones[i]!)
      m.tri(membrane[1], hem[3]!, bones[3]!, bones[2]!)
      for (let i = 0; i < 3; i++) m.beam(FLYER_DARK, bones[i]!, bones[i + 1]!, 0.16 - i * 0.04)
      for (const k of [0.3, 1.1]) m.tri('#17110f', [k, 0.09, 0.5], [k + 0.5, 0.09, 0.6], [k + 0.2, 0.1, 1])
      for (let k = 0; k < 5; k++) m.beam('#b9ad8c', [-0.9 - k * 0.16, 0.05, -0.5], [-1 - k * 0.16, 0.42, 0], 0.05)
      m.beam('#b9ad8c', [-0.8, 0.16, -0.1], [-1.9, 0.2, -0.14], 0.12)
      m.disc('#3a0f0d', -1.1, -0.01, 0.1, 1.5, 1.1, 11, 0.3)
    })
  },
  ropes(m) {
    // The net's ropes from the mast's head: two made fast, two parted.
    for (const [x, y, z] of [[10, -6.8, 8.6], [-9.6, -6.8, 9.4], [-6.4, 2, -8], [7, 5, -7.4]] as const) m.beam('#8d8468', [0, 16.4, 0], [x, y, z], 0.07)
    for (const [x, y, z] of [[-6.4, 2, -8], [7, 5, -7.4]] as const) m.beam('#8d8468', [x, y, z], [x * 1.02, y - 3.4, z * 1.02], 0.06)
  },
}

/** What is left of the net: a sheet of it in folds over what it fell on, or hanging to the ground, its knots pale and the leaves in it dark. */
export function netBlock(m: Cut, w: number, h: number, d: number, seed: number): void {
  const rng = random(seed + 19)
  const [weed, cord] = [['#1b211b', '#232a20', '#171c18'], '#8f8768'] as const
  if (h < 0.5) {
    const [nx, nz] = [Math.max(2, Math.round(w / 1.5)), Math.max(2, Math.round(d / 1.5))]
    const lift = Array.from({ length: (nx + 1) * (nz + 1) }, () => h * (0.25 + 0.75 * rng()))
    const p = (i: number, j: number, under = 0): V => [-w / 2 + (i * w) / nx, lift[j * (nx + 1) + i]! - under, -d / 2 + (j * d) / nz]
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const c = weed[(i * 2 + j + seed) % 3]!
      m.quad(c, p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j))
      m.quad(c, p(i, j, 0.06), p(i + 1, j, 0.06), p(i + 1, j + 1, 0.06), p(i, j + 1, 0.06))
      m.beam(cord, p(i, j), p(i + 1, j + 1), 0.055)
      m.beam(cord, p(i + 1, j), p(i, j + 1), 0.055)
    }
    return
  }
  // Along its long side: folds from its head to the ground, the mesh over them, a rag here and there.
  const run = Math.max(w, d)
  m.at([0, 0, 0], w >= d ? 0 : PI / 2, () => {
    const n = Math.max(3, Math.round(run / 0.75))
    const at = (i: number): number => ((i * 7 + seed) % 3) * 0.12 - 0.12
    const head = (i: number): number => h * (0.9 + 0.1 * ((i * 5 + seed) % 3) / 2)
    for (let i = 0; i < n; i++) {
      const [a, b] = [-run / 2 + (i * run) / n, -run / 2 + ((i + 1) * run) / n]
      const [q, r] = [at(i), at(i + 1)]
      const c = weed[(i + seed) % 3]!
      m.quad(c, [a, 0, q], [b, 0, r], [b, head(i + 1), r * 0.4], [a, head(i), q * 0.4])
      m.quad(c, [b, 0, r], [a, 0, q], [a, head(i), q * 0.4], [b, head(i + 1), r * 0.4])
      const rows = Math.max(1, Math.round(h / 0.9))
      for (let k = 0; k < rows; k++) for (const z of [-0.05, 0.05]) {
        const [y0, y1] = [(h * 0.9 * k) / rows, (h * 0.9 * (k + 1)) / rows]
        const [f, g] = [1 - (0.6 * y0) / h, 1 - (0.6 * y1) / h]
        m.beam(cord, [a, y0, q * f + z], [b, y1, r * g + z], 0.03)
        m.beam(cord, [b, y0, r * f + z], [a, y1, q * g + z], 0.03)
      }
    }
    m.beam('#a98d5a', [-run / 2, head(0), 0], [run / 2, head(n), 0], 0.09)
  })
}

/** A shelf of the gorge's rock: its face broken off in steps. */
export function ledgeBlock(m: Cut, w: number, h: number, d: number, seed: number): void {
  const rng = random(seed + 61)
  m.box('#39414a', 0, h / 2, 0, w, h, d)
  for (const [long, wide, yaw] of [[w, d, 0], [w, d, PI], [d, w, PI / 2], [d, w, -PI / 2]] as const) m.at([0, 0, 0], yaw, () => {
    const n = Math.max(2, Math.round(long / 1.7))
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
      const [bw, bh] = [long / n, h / 2]
      const out = 0.06 + rng() * 0.16
      m.box(['#4a535d', '#566069', '#414a54', '#626b70'][Math.floor(rng() * 4)]!, -long / 2 + (i + 0.5) * bw, (k + 0.5) * bh, wide / 2 - 0.2, bw - 0.04, bh - 0.04 - 0.1 * rng(), 0.4 + out)
    }
  })
}

/** An eye that takes the light as a live one's does. */
function eye(m: Cut, x: number, y: number, z: number, r: number): void {
  m.box('#0b0b09', x, y, z, r * 1.5, r * 1.9, r * 1.9)
  const was = m.surface
  if (m.night) m.surface = tile.lens
  m.box('#8d7a40', x + Math.sign(x) * r * 0.6, y + r * 0.2, z + r * 0.24, r * 0.6, r * 0.8, r * 0.8)
  m.surface = was
}

/** The head of what hangs asleep, on its neck: a bill as long as an arm, a crest as long behind; its front +Z. */
export function flyerHead(m: Cut): void {
  m.beam(FLYER_DARK, [0, 0.26, -0.14], [0, 0.02, 0.1], 0.14, 0.18)
  m.box(FLYER_DARK, 0, 0.04, 0.2, 0.17, 0.2, 0.32)
  m.box('#b9ad8c', 0, -0.03, 0.2, 0.18, 0.08, 0.28)
  for (const s of [-1, 1]) {
    const [root, brow, tip]: [V, V, V] = [[s * 0.05, -0.02, 0.06], [s * 0.06, 0.15, 0.24], [0, 0.44, -0.46]]
    if (s > 0) m.tri('#a5315f', root, brow, tip)
    else m.tri('#a5315f', brow, root, tip)
    eye(m, s * 0.085, 0.07, 0.25, 0.05)
  }
  m.beam('#a5762c', [0, 0.02, 0.32], [0, -0.1, 0.72], 0.1, 0.09)
  m.beam('#a5762c', [0, -0.1, 0.7], [0, -0.19, 1.04], 0.055, 0.05)
  m.beam('#7c5520', [0, -0.05, 0.32], [0, -0.17, 0.84], 0.07, 0.04)
}

/** What sleeps in the hut: no higher than a knee, most of it head, its eyes too large for it. Its front +Z. */
export function young(m: Cut): void {
  const [skin, pale, belly, plate] = ['#4f7a45', '#6c9257', '#b3a873', '#b8562f'] as const
  m.lathe((i) => (i % 9 < 3 ? belly : skin), [[0.04, 0.12, 0.2, 0, -0.14], [0.18, 0.2, 0.32, 0, -0.14], [0.32, 0.18, 0.28, 0, -0.14], [0.42, 0.08, 0.14, 0, -0.14]], 10)
  m.beam(skin, [0, 0.2, -0.38], [0.12, 0.06, -0.8], 0.12)
  for (const s of [-1, 1]) for (const [z, r] of [[-0.3, 0.075], [0.08, 0.06]] as const) m.lathe(skin, [[0, r, r * 1.3, s * 0.15, z + 0.03], [0.1, r * 0.9, r, s * 0.15, z], [0.22, r * 0.7, r * 0.8, s * 0.13, z]], 6)
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
    const [z, h, x] = [-0.4 + k * 0.105, [0.08, 0.14, 0.19, 0.2, 0.15, 0.1][k]!, 0.03 * (k % 2 ? 1 : -1)]
    const [a, b, t]: [V, V, V] = [[x, 0.38, z - 0.065], [x, 0.38, z + 0.065], [x * 2.2, 0.42 + h, z - 0.03]]
    if (s > 0) m.tri(plate, a, b, t)
    else m.tri(plate, b, a, t)
  }
  m.beam(skin, [0, 0.28, 0.04], [0, 0.44, 0.2], 0.14)
  m.lathe((i, j) => (j > 1 ? pale : skin), [[0.35, 0.06, 0.07, 0, 0.25], [0.41, 0.125, 0.13, 0, 0.25], [0.5, 0.15, 0.15, 0, 0.24], [0.59, 0.12, 0.12, 0, 0.23], [0.65, 0.03, 0.03, 0, 0.21]], 10)
  // Its muzzle, short and blunt: a mouth drawn along it, two nostrils.
  m.lathe(pale, [[0.37, 0.05, 0.05, 0, 0.4], [0.41, 0.08, 0.09, 0, 0.4], [0.47, 0.075, 0.085, 0, 0.39], [0.5, 0.03, 0.03, 0, 0.37]], 9)
  m.box('#2a2f20', 0, 0.408, 0.41, 0.166, 0.008, 0.168)
  for (const s of [-1, 1]) {
    m.box('#1c2016', s * 0.028, 0.47, 0.47, 0.014, 0.014, 0.014)
    m.at([s * 0.098, 0.535, 0.315], s * 0.55, () => {
      m.lathe('#0a0a08', [[-0.052, 0.012, 0.01], [-0.034, 0.042, 0.03], [0, 0.056, 0.04], [0.034, 0.042, 0.03], [0.052, 0.012, 0.01]], 9)
      m.beam(skin, [-0.06, 0.05, 0], [0.06, 0.05, 0], 0.024, 0.06)
      const was = m.surface
      if (m.night) m.surface = tile.lens
      m.box('#e8d9a0', -s * 0.012, 0.016, 0.04, 0.02, 0.022, 0.01)
      m.surface = was
    })
  }
}
