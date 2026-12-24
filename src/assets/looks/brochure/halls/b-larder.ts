import { Cut, PI, tile } from '../ink.ts'
import { K, streak } from '../keeper.ts'
import { LARDER } from '../../../../core/data/halls.ts'
import type { Light } from '../press.ts'
import { bow, glow, slab, some, stand, wet } from './b-lib.ts'

// The open range's: the hunt's larder, white tile and four bare tubes; two rows of what was shot, in muslin, under slots to the yard above.
const [white, grout, muslin, stain] = ['#cfd6d0', '#8f9c98', '#d9d2bd', '#6b2018']

export function larderShell(m: Cut): void {
  slab(m, '#b4beb8', 0, 0, 15, 26, 0)
  for (let x = -7; x <= 7; x++) slab(m, grout, x, 0, 0.03, 26, 0.004)
  for (let z = -12.5; z <= 12.5; z += 1) slab(m, grout, 0, z, 15, 0.03, 0.004)
  // The gutter down the middle, and what has gone down it.
  slab(m, K.soot, 0, 0, 0.36, 24, 0.008)
  for (let i = 0; i < 48; i++) m.box(K.steel, 0, 0.016, -11.7 + i * 0.5, 0.34, 0.012, 0.1)
  wet(m, () => { for (const x of LARDER.xs) for (const [i, z] of LARDER.zs.entries()) { m.disc(stain, x + some(i, -0.2, 0.2), 0.01, z + some(i + 5, -0.2, 0.2), 0.36 + 0.2 * some(i + x), 0.3, 9, 0.25); if (i % 2) m.quad(stain, [x, 0.009, z - 0.07], [x, 0.009, z + 0.07], [0, 0.009, z + 0.12], [0, 0.009, z + 0.02]) } })
  slab(m, '#aab4ae', 0, 0, 15, 26, 5)
  for (const x of LARDER.xs) {
    slab(m, '#05090a', x, -2.4, 1.2, 14.4, 4.99)
    for (const s of [-1, 1]) m.box(K.iron, x + s * 0.64, 4.94, -2.4, 0.1, 0.16, 14.5)
    m.box(K.steel, x, 4.72, -2.4, 0.09, 0.14, 14.2)
    for (let z = -9; z <= 4.4; z += 2.2) m.box(K.iron, x, 4.84, z, 1.2, 0.07, 0.08)
  }
  // The wheel the chains run over.
  m.box(K.iron, 0, 4.7, 6.2, 5.6, 0.16, 0.2)
  for (const x of [-2.5, 0, 2.5]) m.at([x, 4.6, 6.2], 0, () => m.lathe(K.rust, [[-0.05, 0.3, 0.3], [0.05, 0.3, 0.3]], 10), 1, 0, PI / 2)
  bow(m, [-2.5, 4.36, 6.2], [-3.5, 1.5, 12.2], 0.4, K.iron, 0.04, 6)
  // The block, and the last thing done at it.
  m.box('#8a6a3c', 0, 0.5, -11.2, 2, 0.8, 1)
  m.box('#a5834f', 0, 0.93, -11.2, 2.1, 0.12, 1.1)
  wet(m, () => m.disc(stain, 0.2, 0.995, -11.1, 0.7, 0.34, 10, 0.3))
  m.at([-0.5, 1.02, -11.0], 0.5, () => { m.box(K.bright, 0, 0.02, 0, 0.42, 0.015, 0.16); m.box('#4f3a22', 0.32, 0.03, 0.02, 0.24, 0.04, 0.05) })
  m.at([0.72, 1.12, -11.3], 0.9, () => { m.box(K.bright, 0, 0.1, 0, 0.03, 0.24, 0.32); m.box('#4f3a22', 0, 0.12, 0.32, 0.04, 0.05, 0.36) })
  for (let i = 0; i < 4; i++) { const z = -10 + i * 6; m.box(K.steel, 0, 4.9, z, 0.4, 0.1, 2.6); glow(m, () => m.box('#eefcff', 0, 4.82, z, 0.16, 0.08, 2.4)) }
  // The siren's wall: aprons on hooks to one side, a cold room's door shut on the other.
  m.box(K.steel, 5, 1.7, 12.86, 2.7, 3.3, 0.2)
  m.box('#e2e8e2', 5, 1.7, 12.75, 2.3, 2.9, 0.06)
  for (const y of [0.7, 2.7]) m.box(K.iron, 5, y, 12.7, 2.5, 0.14, 0.06)
  m.box(K.bright, 4.05, 1.6, 12.62, 0.12, 0.6, 0.12)
  m.box(K.soot, 5, 3.5, 12.8, 0.7, 0.3, 0.08); glow(m, () => m.box('#a9e8ff', 5, 3.5, 12.75, 0.5, 0.16, 0.02))
  m.box(K.iron, -5.8, 2.1, 12.9, 2.4, 0.08, 0.08)
  for (let i = 0; i < 3; i++) { const x = -6.6 + i * 0.75; m.quad(i === 1 ? '#7a8f94' : '#8c3a30', [x - 0.3, 2.05, 12.8], [x + 0.3, 2.05, 12.8], [x + 0.34, 0.8 + 0.1 * i, 12.72], [x - 0.34, 0.76, 12.72]) }
}
/** The third of them has been failing for a week. */
export const larderLamps = (seconds: number): Light[] => [0, 1, 2, 3].map((i) => [0, 4.55, -10 + i * 6, i === 2 ? (Math.sin(seconds * 21) * Math.sin(seconds * 3.1) > 0.35 ? 0.5 : 2.6) : 3, undefined, 'tube'])

export function larderWall(m: Cut): void {
  m.quad(white, [-2, 0, 0], [2, 0, 0], [2, 3.2, 0], [-2, 3.2, 0])
  m.surface = tile.cladding
  m.quad('#a9b0a4', [-2, 3.2, 0], [2, 3.2, 0], [2, 5, 0], [-2, 5, 0])
  m.surface = tile.enamel
  for (let y = 0.4; y < 3.2; y += 0.4) m.box(grout, 0, y, 0.004, 4, 0.02, 0.004)
  for (let x = -1.8; x < 2; x += 0.4) m.box(grout, x, 1.6, 0.004, 0.02, 3.2, 0.004)
  m.box('#7a2a22', 0, 2.8, 0.012, 4, 0.4, 0.01)
  m.box(K.soot, 0, 0.14, 0.03, 4, 0.28, 0.06)
  m.box(K.steel, 0, 3.24, 0.05, 4, 0.08, 0.1)
  // One that has come away, and what ran under it.
  m.quad(K.concrete, [0.4, 0.8, 0.008], [0.8, 0.8, 0.008], [0.8, 1.2, 0.008], [0.4, 1.2, 0.008])
  streak(m, 0.6, 0.8, 0.01, 0.2, 0.5, '#8a8f80')
  streak(m, -1.1, 3.2, 0.012, 0.16, 1.4, '#9aa79c')
}

export function larderPiece(m: Cut, own: number): void {
  if (own === 0) {
    // The range on a table, a flag for each party that went out on it. One has fallen over.
    m.box('#5f472b', 0, 0.84, 0.5, 3, 0.1, 1)
    for (const x of [-1.36, 1.36]) for (const z of [0.12, 0.88]) m.box('#4c3822', x, 0.4, z, 0.1, 0.8, 0.1)
    m.quad('#cdbf8c', [-1.4, 0.9, 0.06], [1.4, 0.9, 0.06], [1.4, 0.9, 0.94], [-1.4, 0.9, 0.94])
    m.disc('#8fa35a', -0.6, 0.904, 0.4, 0.5, 0.26, 9, 0.3); m.disc('#7fa9b0', 0.7, 0.904, 0.6, 0.4, 0.2, 9, 0.3); m.disc('#a99a5c', 0.3, 0.906, 0.3, 0.44, 0.18, 8, 0.3)
    for (const [i, [x, z]] of ([[-0.9, 0.5], [-0.3, 0.34], [0.2, 0.7], [0.62, 0.34]] as const).entries()) { m.post(K.bone, x, 1.02, z, 0.014, 0.24, 0.014, 5); m.tri(['#a33b2e', '#3f6f72', '#a33b2e', '#c08f36'][i]!, [x, 1.14, z], [x, 1.02, z], [x + 0.17, 1.08, z]) }
    m.beam(K.bone, [1.0, 0.92, 0.76], [1.2, 0.93, 0.66], 0.022); m.tri('#a33b2e', [1.2, 0.925, 0.66], [1.1, 0.925, 0.71], [1.22, 0.925, 0.82])
    m.box('#3a4a4c', -1.16, 1.0, 0.28, 0.3, 0.2, 0.2)
    return
  }
  if (own === 1) {
    // Brass and oil: a bench for cleaning what they shoot with, three in the rack and room for five.
    m.box('#5f472b', 0, 0.86, 0.5, 3, 0.1, 0.9); m.box('#4c3822', 0, 0.42, 0.42, 2.8, 0.76, 0.66)
    for (let i = 0; i < 3; i++) m.box(K.ochre, -0.92 + i * 0.92, 0.5, 0.76, 0.16, 0.05, 0.03)
    m.box('#4c3822', 0, 1.95, 0.06, 2.9, 1.5, 0.08)
    for (const y of [1.4, 2.3]) m.box('#6b5031', 0, y, 0.16, 2.7, 0.1, 0.16)
    for (let i = 0; i < 5; i++) if (i !== 1 && i !== 4) { const x = -1.1 + i * 0.55; m.box('#6b4526', x, 1.42, 0.24, 0.09, 0.5, 0.1); m.box(K.iron, x, 2.05, 0.23, 0.045, 0.9, 0.05); m.box(K.steel, x + 0.05, 1.7, 0.27, 0.06, 0.05, 0.05) }
    m.quad('#8c7f62', [-0.7, 0.915, 0.3], [0.5, 0.915, 0.26], [0.6, 0.915, 0.8], [-0.66, 0.915, 0.86])
    for (let i = 0; i < 7; i++) m.at([-0.4 + i * 0.13, 0.94, 0.5 + 0.05 * some(i)], some(i), () => m.post('#d2a84c', 0, 0, 0, 0.018, 0.1, 0.014, 6), 1, 1.57)
    m.post('#8c3a30', 0.95, 1.0, 0.4, 0.07, 0.18, 0.05, 8)
    return
  }
  if (own === 2) {
    // A trough with the tap still running; gloves to the shoulder over its edge.
    m.box(K.steel, 0, 0.78, 0.42, 2.5, 0.36, 0.74); m.box(K.soot, 0, 0.965, 0.42, 2.34, 0.01, 0.6)
    wet(m, () => m.box('#54706e', 0, 0.94, 0.42, 2.3, 0.06, 0.58))
    for (const x of [-1.1, 1.1]) m.box(K.iron, x, 0.3, 0.42, 0.08, 0.6, 0.6)
    m.post(K.steel, 0.3, 1.36, 0.1, 0.035, 0.8); m.beam(K.steel, [0.3, 1.74, 0.1], [0.3, 1.68, 0.42], 0.05)
    glow(m, () => m.box('#8fb4bb', 0.3, 1.32, 0.43, 0.02, 0.7, 0.02))
    for (const x of [-0.62, -0.36]) { m.quad('#a8623a', [x - 0.08, 1.02, 0.7], [x + 0.08, 1.02, 0.7], [x + 0.1, 0.36, 0.82], [x - 0.09, 0.32, 0.82]); for (let i = 0; i < 3; i++) m.box('#a8623a', x - 0.06 + i * 0.06, 0.3, 0.82, 0.04, 0.12, 0.03) }
    return
  }
  // Horns, each with its ticket; the last peg has a ticket and no horn.
  m.box('#4c3822', 0, 2, 0.05, 3.3, 0.22, 0.1); m.box('#4c3822', 0, 1.1, 0.05, 3.3, 0.16, 0.1)
  for (let i = 0; i < 5; i++) {
    const x = -1.3 + i * 0.65
    m.box(K.bone, x, 1.72, 0.12, 0.2, 0.12, 0.01); m.box(K.soot, x, 1.74, 0.127, 0.14, 0.015, 0.004)
    if (i === 4) { m.beam(K.iron, [x, 2, 0.1], [x, 2.05, 0.28], 0.04); continue }
    const long = 0.5 + 0.12 * i
    m.beam('#d6c8a0', [x, 2.02, 0.12], [x + 0.06, 2.1 + long * 0.4, 0.34], 0.13); m.beam('#c5b48a', [x + 0.06, 2.1 + long * 0.4, 0.34], [x + 0.03, 2.1 + long, 0.4], 0.08); m.beam('#8d7a52', [x + 0.03, 2.1 + long, 0.4], [x - 0.05, 2.1 + long * 1.35, 0.36], 0.04)
  }
}

/** One of what hangs: its chain, its hook, what is in the cloth, and what has come through it. `n`: which, for its shape. */
function hung(m: Cut, x: number, z: number, n: number): void {
  const long = 1.9 + 0.35 * some(n), low = 0.85 + 0.25 * some(n + 3), wide = 0.34 + 0.09 * some(n + 7), top = low + long
  m.box(K.iron, x, (4.7 + top) / 2, z, 0.05, 4.7 - top, 0.05)
  for (let y = top + 0.15; y < 4.6; y += 0.24) m.box(K.steel, x, y, z, 0.09, 0.05, 0.03)
  m.beam(K.bright, [x, top + 0.06, z], [x + 0.12, top - 0.08, z], 0.045)
  const lean = some(n + 11, -0.05, 0.05)
  m.lathe((i, j) => (j === 3 && i % 4 === n % 4 ? '#8f4a3c' : i % 3 ? muslin : '#c4bca4'), [[low, wide * 0.3, wide * 0.24, x + lean, z], [low + 0.3, wide * 0.9, wide * 0.72, x + lean, z], [low + long * 0.45, wide * 1.12, wide * 0.86, x + lean * 0.6, z], [low + long * 0.8, wide * 0.7, wide * 0.6, x, z], [top - 0.1, wide * 0.26, wide * 0.26, x, z]], 8)
  for (const y of [low + long * 0.28, low + long * 0.62]) m.lathe('#8a7f63', [[y - 0.02, wide * 1.08, wide * 0.86, x + lean * 0.7, z], [y + 0.03, wide * 1.08, wide * 0.86, x + lean * 0.7, z]], 8, false)
  // A foot that the cloth was too short for.
  if (n % 3 === 1) { m.beam('#5a4a3a', [x + lean, low + 0.1, z], [x + lean + 0.06, low - 0.34, z + 0.05], 0.12); for (const a of [-0.07, 0, 0.07]) m.beam(K.soot, [x + lean + 0.06, low - 0.34, z + 0.05], [x + lean + 0.06 + a, low - 0.5, z + 0.12], 0.035) }
}
export const HOIST = { x: -3.6, z: 12.3, stagger: 0.75, up: 3.2, high: 5 } as const
export function larderThing(m: Cut): { still: Cut; bar: Cut; rows: Cut[] } {
  stand(m, HOIST.x, HOIST.z, '#8c3a30')
  m.box(K.soot, HOIST.x, 2.3, 12.93, 0.8, 0.9, 0.06); m.box(K.ochre, HOIST.x, 2.3, 12.89, 0.72, 0.82, 0.04)
  // Up: an arrow, and what goes up.
  m.tri(K.soot, [HOIST.x - 0.2, 2.42, 12.86], [HOIST.x + 0.2, 2.42, 12.86], [HOIST.x, 2.66, 12.86]); m.box(K.soot, HOIST.x, 2.3, 12.865, 0.1, 0.26, 0.01); m.beam(K.soot, [HOIST.x, 2.16, 12.86], [HOIST.x + 0.1, 2.02, 12.86], 0.05, 0.01)
  const bar = new Cut(m.press)
  bar.box(K.steel, 0, 0.42, 0, 0.07, 0.9, 0.07); bar.box('#e0c15a', 0, 0.86, 0, 0.44, 0.09, 0.09); bar.post(K.iron, 0, 0, 0, 0.1, 0.12)
  const rows = LARDER.zs.map((z, i) => { const c = new Cut(m.press); LARDER.xs.forEach((x, k) => hung(c, x, z, i * 2 + k)); return c })
  return { still: m, bar, rows }
}
