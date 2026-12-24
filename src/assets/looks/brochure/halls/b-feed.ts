import { Cut, PI, tile } from '../ink.ts'
import { K, pipe, stencil } from '../keeper.ts'
import { TREES } from '../../../../core/data/halls.ts'
import type { Light } from '../press.ts'
import { bow, glow, shade, slab, some, stand } from './b-lib.ts'

// The stables': a long timbered hall under the barns, two feed mains down it, a saddle for each of the riding animals on its tree down the middle, and a tree with none.
const [plank, dark, pale] = ['#6b5031', '#4c3822', '#8a6a3c']
const [hay, chaff] = ['#b99a4c', '#d2b768']
const cloths = ['#a33b2e', '#3f6f72', '#c08f36', '#5a4a8a'] as const
const LAMPS: readonly (readonly [number, number])[] = [[-3, -12.6], [3, -8], [-3, -3], [3, 2], [-3, 7], [2.6, 12.4]]

function saddle(m: Cut, z: number, n: number): void {
  m.at([0, 0, z], 0, () => {
    for (const s of [-1, 1]) { m.beam(dark, [-0.42, 0, s * 0.8], [-0.06, 1.12, s * 0.62], 0.09); m.beam(dark, [0.42, 0, s * 0.8], [0.06, 1.12, s * 0.62], 0.09) }
    m.box(plank, 0, 1.14, 0, 0.18, 0.16, 1.9)
    m.box(dark, 0, 0.3, 0, 0.08, 0.08, 1.5)
    // The name of whoever wears it, on its end.
    m.box(K.ochre, 0, 1.0, -0.98, 0.52, 0.22, 0.03)
    m.box(K.soot, 0, 1.0, -0.995, 0.4, 0.05, 0.01)
    if (n >= cloths.length) {
      // One is gone, and its girth lies where it was cut.
      bow(m, [0.05, 1.2, 0.3], [0.62, 0.05, 0.75], 0.1, '#5b3a22', 0.05)
      m.beam('#5b3a22', [0.62, 0.04, 0.75], [0.3, 0.04, 1.3], 0.07, 0.02)
      m.box(K.steel, 0.3, 0.05, 1.34, 0.12, 0.03, 0.09)
      return
    }
    const cloth = cloths[n]!
    for (const s of [-1, 1]) {
      m.quad(cloth, [0, 1.27, -0.72], [0, 1.27, 0.72], [s * 0.42, 0.72, 0.78], [s * 0.42, 0.72, -0.78])
      m.quad(chaff, [s * 0.4, 0.75, -0.78], [s * 0.4, 0.75, 0.78], [s * 0.43, 0.68, 0.78], [s * 0.43, 0.68, -0.78])
      m.quad('#6b4526', [0, 1.36, -0.46], [0, 1.36, 0.5], [s * 0.34, 0.94, 0.42], [s * 0.34, 0.94, -0.36])
      m.beam('#4a2f1a', [s * 0.34, 0.98, 0.1], [s * 0.4, 0.46, 0.14], 0.06, 0.02)
      m.box(K.steel, s * 0.405, 0.4, 0.14, 0.03, 0.12, 0.16)
    }
    m.box('#7c5230', 0, 1.42, 0.46, 0.44, 0.22, 0.1)
    m.box('#7c5230', 0, 1.47, -0.42, 0.24, 0.3, 0.1)
    m.post(K.bone, 0, 1.66, -0.42, 0.05, 0.1)
  })
}

export function feedShell(m: Cut): void {
  slab(m, '#4b4234', 0, 0, 14, 32, 0)
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) slab(m, some(i * 3 + s) > 0.5 ? '#55493a' : '#443b2f', s * 3.5, -15 + i * 2, 6.7, 1.94, 0.004)
  slab(m, '#6b5a3c', 0, 0, 1.6, 30, 0.01)
  // What was trodden about, and swept to the sides.
  for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1; m.at([s * (1.6 + 4.6 * some(i)), 0.02, -15 + 29 * some(i + 77)], some(i + 5) * 6, () => m.box(i % 3 ? hay : chaff, 0, 0, 0, 0.34, 0.012, 0.03)) }
  slab(m, '#3a2c1d', 0, 0, 14, 32, 5)
  for (let i = 0; i <= 10; i++) { const z = -15.4 + i * 3.08; m.box(dark, 0, 4.78, z, 14, 0.44, 0.26); for (const s of [-1, 1]) m.beam(dark, [s * 6.96, 3.7, z], [s * 5.8, 4.6, z], 0.16) }
  for (const x of [-4.6, -2.3, 2.3, 4.6]) m.box('#46341f', x, 4.94, 0, 0.2, 0.1, 32)
  // The mains, as thick as a man, and the skip on its rail between them.
  for (const s of [-1, 1]) { m.at([0, 0, 0], PI / 2, () => pipe(m, '#7f8a84', -14.4, 15.6, 4.28, s * 5.35, 0.3, 8)); for (let z = -12; z <= 13; z += 5) m.box(K.iron, s * 5.35, 4.4, z, 0.7, 0.08, 0.1) }
  m.box(K.iron, 0, 4.5, 0, 0.1, 0.14, 31)
  m.at([0, 0, -6], 0, () => { m.box(K.iron, 0, 4.36, 0, 0.3, 0.2, 0.5); for (const s of [-1, 1]) m.beam(K.iron, [0, 4.3, 0], [0, 3.4, s * 0.45], 0.04); m.box('#6f7a55', 0, 3.1, 0, 0.7, 0.6, 1.1); m.box(hay, 0, 3.41, 0, 0.62, 0.08, 1) })
  TREES.zs.forEach((z, i) => saddle(m, z, i))
  // The hoppers either side of the siren: planked bins under the mains, a glass down the front of each.
  for (const s of [-1, 1]) {
    const x = s * 5.4
    m.box(plank, x, 2.5, 14.95, 2.6, 2.6, 2)
    m.quad(dark, [x - 1.3, 1.2, 13.95], [x + 1.3, 1.2, 13.95], [x + 0.5, 0.5, 14.6], [x - 0.5, 0.5, 14.6])
    m.box(K.iron, x, 0.42, 14.9, 1.1, 0.3, 0.8)
    for (const y of [1.3, 2.5, 3.7]) m.box(K.iron, x, y, 14.93, 2.68, 0.1, 2.06)
    for (const e of [-1, 1]) m.box(dark, x + e * 1.2, 0.65, 14.3, 0.16, 1.3, 0.16)
    m.box(K.soot, x, 2.5, 13.94, 0.5, 2.1, 0.06)
    m.box('#7f8a84', x, 4.1, 14.9, 0.7, 0.7, 0.7)
  }
  m.box(plank, 0, 4.75, 15.9, 14, 0.5, 0.14)
  for (const [x, z] of LAMPS) shade(m, x, z, 4.9, 3.5, 0.34, '#4c5a48', '#ffc46c')
}
/** One of them goes and comes as if its cord had been chewed. */
export const feedLamps = (seconds: number): Light[] => LAMPS.map(([x, z], i) => [x, 3.4, z, i === 3 && Math.sin(seconds * 7.3) * Math.sin(seconds * 1.9) > 0.55 ? 0.4 : 3, undefined, 'hall'])

export function feedWall(m: Cut): void {
  m.surface = tile.cladding
  m.quad('#8d8468', [-2, 0, 0], [2, 0, 0], [2, 5, 0], [-2, 5, 0])
  m.surface = tile.enamel
  for (let i = 0; i < 8; i++) m.quad(some(i * 11) > 0.6 ? '#735637' : some(i * 11) > 0.3 ? plank : '#5f472b', [-1.985 + i * 0.5, 0.05, 0.03], [-1.515 + i * 0.5, 0.05, 0.03], [-1.515 + i * 0.5, 2.42 + 0.05 * some(i), 0.03], [-1.985 + i * 0.5, 2.42 + 0.05 * some(i + 3), 0.03])
  for (const y of [0.5, 1.9]) m.box(dark, 0, y, 0.05, 4, 0.12, 0.05)
  m.box(pale, 0, 2.52, 0.08, 4, 0.1, 0.14)
  m.box(dark, -1.9, 2.5, 0.1, 0.24, 5, 0.18)
  // Kicked, once, by something shod.
  for (let i = 0; i < 3; i++) m.beam('#3a2c1d', [0.7 + i * 0.12, 0.9 + i * 0.1, 0.055], [1.0 + i * 0.12, 0.66 + i * 0.1, 0.055], 0.03, 0.006)
  m.beam(K.iron, [-0.4, 2.1, 0.06], [-0.4, 2.16, 0.24], 0.04)
  bow(m, [-0.4, 2.12, 0.2], [0.35, 2.12, 0.1], 0.45, '#5b3a22', 0.035)
}

export function feedPiece(m: Cut, own: number): void {
  if (own === 0) {
    // A drop from the main into a rack: what lies in it is all there was.
    m.beam('#7f8a84', [0, 5, 0.9], [0, 3.1, 0.62], 0.5)
    m.box(K.iron, 0, 3.0, 0.62, 0.62, 0.16, 0.62)
    m.quad('#7f8a84', [-0.28, 2.95, 0.9], [0.28, 2.95, 0.9], [0.44, 2.2, 1.0], [-0.44, 2.2, 1.0])
    for (const s of [-1, 1]) m.beam(dark, [s * 1.12, 0, 0.5], [s * 1.12, 1.7, 0.2], 0.12)
    for (let i = 0; i < 9; i++) m.beam(plank, [-1 + i * 0.25, 1.66, 1.02], [-1 + i * 0.25, 0.86, 0.2], 0.05)
    m.beam(plank, [-1.14, 1.68, 1.04], [1.14, 1.68, 1.04], 0.09)
    m.beam(plank, [-1.14, 0.84, 0.2], [1.14, 0.84, 0.2], 0.09)
    m.quad(hay, [-1, 1.2, 0.48], [0.9, 1.2, 0.48], [0.7, 1.52, 0.3], [-0.8, 1.44, 0.3])
    m.box(plank, 0, 0.24, 0.6, 2.2, 0.36, 0.7)
    m.box(chaff, 0, 0.38, 0.6, 2.06, 0.1, 0.56)
    return
  }
  if (own === 1) {
    // Sacks as they were stacked, and one slit.
    let n = 0
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) for (const z of j < 2 ? [0.34, 0.92] : [0.6]) { n++; m.at([-1.2 + i * 0.8 + j * 0.4, 0.2 + j * 0.36, z], some(n) * 0.3 - 0.15, () => { m.lathe((k) => (k % 4 ? '#a08a5e' : '#8d7850'), [[-0.38, 0.1, 0.14], [-0.3, 0.19, 0.27], [0.3, 0.19, 0.27], [0.38, 0.1, 0.14]], 8) }, 1, PI / 2) }
    m.disc('#c79b46', 1.25, 0.02, 1.0, 0.5, 0.3, 10, 0.3)
    m.at([0.5, 1.34, 0.6], 0.3, () => m.box('#7c5230', 0, 0, 0, 0.42, 0.1, 0.24))
    return
  }
  if (own === 2) {
    // A hand of cards, dealt for three; one of them got up quickly.
    m.box(plank, 0, 0.32, 0.8, 0.9, 0.64, 0.7)
    for (const y of [0.1, 0.32, 0.54]) m.box(dark, 0, y, 1.155, 0.92, 0.03, 0.02)
    for (const [i, [x, z, t]] of ([[-0.28, 0.62, 0.2], [-0.2, 0.66, 0.4], [-0.12, 0.64, 0.6], [0.3, 0.66, -0.3], [0.24, 0.6, -0.5], [0.02, 1.02, 0], [0.1, 1.04, 0.2], [0.0, 0.82, 0.1]] as const).entries()) m.at([x, 0.655 + i * 0.002, z], t, () => { m.box('#efe6c6', 0, 0, 0, 0.09, 0.006, 0.13); if (i > 4) m.box('#a33b2e', 0, 0.005, 0, 0.04, 0.002, 0.05) })
    m.post(K.bone, 0.36, 0.7, 0.96, 0.05, 0.12)
    m.post('#7f5a2c', -0.36, 0.74, 0.98, 0.045, 0.2)
    m.post(dark, -0.8, 0.4, 0.86, 0.2, 0.06, 0.2, 8)
    for (const a of [0.4, 2.5, 4.6]) m.beam(dark, [-0.8, 0.38, 0.86], [-0.8 + 0.24 * Math.sin(a), 0, 0.86 + 0.24 * Math.cos(a)], 0.04)
    m.at([0.84, 0.2, 1.15], 0.7, () => { m.post(dark, 0, 0, 0, 0.2, 0.06, 0.2, 8); for (const a of [0.4, 2.5, 4.6]) m.beam(dark, [0, 0.03, 0], [0.24 * Math.sin(a), 0.42, 0.24 * Math.cos(a)], 0.04) }, 1, 1.45)
    // Their lantern still burns.
    m.box(K.iron, 0.14, 0.68, 0.78, 0.16, 0.04, 0.16)
    glow(m, () => m.box('#ffc46c', 0.14, 0.79, 0.78, 0.1, 0.17, 0.1))
    m.box(K.iron, 0.14, 0.9, 0.78, 0.16, 0.04, 0.16)
    return
  }
  // Bridles for heads as long as a man, on pegs, and a stencil of whose they are.
  m.box(dark, 0, 2.2, 0.06, 3, 0.16, 0.1)
  m.box(dark, 0, 1.2, 0.05, 3, 0.1, 0.08)
  for (let i = 0; i < 4; i++) {
    const x = -1.12 + i * 0.74
    m.beam(K.iron, [x, 2.18, 0.1], [x, 2.26, 0.34], 0.05)
    if (i === 2) continue
    for (const s of [-1, 1]) { m.beam('#5b3a22', [x, 2.2, 0.28], [x + s * 0.24, 1.4, 0.2], 0.05, 0.02); m.beam('#5b3a22', [x + s * 0.24, 1.4, 0.2], [x + s * 0.1, 0.72, 0.26], 0.05, 0.02) }
    m.beam('#5b3a22', [x - 0.24, 1.42, 0.2], [x + 0.24, 1.42, 0.2], 0.06, 0.02)
    m.box(K.steel, x, 0.72, 0.26, 0.28, 0.06, 0.06)
    for (const s of [-1, 1]) m.at([x + s * 0.24, 1.42, 0.22], 0, () => m.disc(cloths[i]!, 0, 0, 0, 0.09, 0.09, 8), 1, 0, PI / 2)
  }
}
export const feedPieceLamps = (own: number): Light[] => (own === 2 ? [[0.14, 0.95, 0.95, 2.2, undefined, 'ember']] : [])

const X = -2.9, Z = 15.2
/** The lever on its stand, a sheaf and a bell on the plate over it; the grain in the two glasses, which goes down. */
export function feedThing(m: Cut): { still: Cut; bar: Cut; grain: Cut } {
  stand(m, X, Z, '#8b3a2a')
  m.box(K.soot, X, 2.25, 15.93, 1, 0.9, 0.06)
  m.box(K.ochre, X, 2.25, 15.89, 0.92, 0.82, 0.04)
  // A sheaf.
  for (let i = -2; i <= 2; i++) m.beam(K.soot, [X + 0.16 + i * 0.025, 1.98, 15.865], [X + 0.16 + i * 0.075, 2.52, 15.865], 0.025, 0.006)
  m.box(K.soot, X + 0.16, 2.2, 15.86, 0.16, 0.04, 0.01)
  // A bell.
  m.at([X - 0.22, 2.3, 15.86], 0, () => { m.quad(K.soot, [-0.14, -0.12, 0], [0.14, -0.12, 0], [0.07, 0.14, 0], [-0.07, 0.14, 0]); m.box(K.soot, 0, -0.16, 0, 0.32, 0.05, 0.01); m.box(K.soot, 0, -0.22, 0, 0.06, 0.06, 0.01) })
  const bar = new Cut(m.press)
  bar.box(K.steel, 0, 0.42, 0, 0.07, 0.9, 0.07)
  bar.box('#c9402c', 0, 0.86, 0, 0.44, 0.09, 0.09)
  bar.post(K.iron, 0, 0, 0, 0.1, 0.12)
  const grain = new Cut(m.press)
  for (const s of [-1, 1]) grain.box('#d2a84c', s * 5.4, 1, 13.9, 0.4, 2, 0.05)
  return { still: m, bar, grain }
}
export const FEED = { x: X, z: Z }
export const feedSign = (m: Cut): void => stencil(m, 'FEED', 0, 0, 0, 0.8, 0.2, 0.04)
