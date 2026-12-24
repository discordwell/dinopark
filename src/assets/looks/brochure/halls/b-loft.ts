import { Cut, PI, tile, type V } from '../ink.ts'
import { K, streak } from '../keeper.ts'
import { NETS } from '../../../../core/data/halls.ts'
import type { Light } from '../press.ts'
import { bow, glow, shade, slab, some, wet } from './b-lib.ts'

// The cliffs': where the net is mended, a loft of boards in the rock; beside the siren the wall is bars, and past them the gorge, and what sleeps hanging from its lip.
const [board, dark, rock, net, float] = ['#6a5a45', '#463a2b', '#5a6468', '#93866a', '#4f8a7c']
const LAMPS: readonly (readonly [number, number])[] = [[-4.4, -8.6], [4.2, -3.6], [-4.4, 2.6]]

/** A net hung over a bar: its cords both ways, and its hem. */
function mesh(m: Cut, x0: number, x1: number, y0: number, y1: number, z: number, n: number, col = net): void {
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; m.beam(col, [x, y1, z], [x + 0.05 * Math.sin(i * 2.1), y0 + 0.12 * some(i), z + 0.05 * Math.sin(i)], 0.022, 0.012) }
  for (let y = y1 - 0.28; y > y0 + 0.2; y -= 0.3) m.beam(col, [x0, y - 0.03, z + 0.01], [x1, y + 0.03, z + 0.01], 0.022, 0.012)
}

export function loftShell(m: Cut): void {
  slab(m, dark, 0, 0, 16, 24, 0)
  for (let i = 0; i < 32; i++) slab(m, some(i) > 0.6 ? '#74634b' : some(i) > 0.3 ? board : '#5d4f3c', -7.75 + i * 0.5, 0.2 * some(i + 4), 0.46, 23.6, 0.006)
  wet(m, () => { m.disc(K.water, 5, 0.012, 8.6, 1.6, 1, 10, 0.25); m.disc(K.water, -5.6, 0.012, 7.8, 1, 1.4, 10, 0.25) })
  slab(m, '#3c4448', 0, 0, 16, 24, 5)
  for (let i = 0; i < 14; i++) m.disc(some(i) > 0.5 ? '#465054' : '#333b3f', some(i + 3, -7, 7), 4.985 - i * 0.0005, some(i + 20, -11, 11), some(i, 0.8, 2), some(i + 8, 0.6, 1.4), 7, 0.3)
  for (let z = -10.5; z <= 10.5; z += 3.5) { m.box(dark, 0, 4.8, z, 16, 0.26, 0.24); for (const s of [-1, 1]) m.beam(dark, [s * 7.9, 3.9, z], [s * 6.9, 4.74, z], 0.16) }
  // The racks, a net over each, floats along its foot.
  NETS.zs.forEach((z, k) => {
    const x = k % 2 === 0 ? -1.6 : 1.6, w = NETS.w / 2
    for (const s of [-1, 0, 1]) { m.beam(dark, [x + s * w * 0.94, 0, z - 0.4], [x + s * w * 0.94, 2.5, z], 0.1); m.beam(dark, [x + s * w * 0.94, 0, z + 0.4], [x + s * w * 0.94, 2.5, z], 0.1) }
    m.beam(board, [x - w, 2.5, z], [x + w, 2.5, z], 0.12)
    mesh(m, x - w * 0.96, x + w * 0.96, 0.1, 2.54, z + 0.1, 20, k === 1 ? '#7f8f86' : net)
    mesh(m, x - w * 0.9, x + w * 0.5, 0.5, 2.54, z - 0.1, 14)
    for (let i = 0; i < 6; i++) m.at([x - w * 0.8 + i * 1.02, 0.2, z + 0.3], i, () => m.lathe(i % 2 ? float : '#c4753a', [[-0.14, 0.04, 0.04], [-0.07, 0.13, 0.13], [0.07, 0.13, 0.13], [0.14, 0.04, 0.04]], 7))
    // Through one of them something came.
    if (k === 1) for (const [a, b] of [[0.6, 1.9], [0.9, 1.2], [1.5, 1.7]] as const) m.beam(net, [x + a, b, z + 0.14], [x + a + 0.24, b - 0.5, z + 0.3], 0.024, 0.012)
  })
  // Nets rolled along the beams.
  for (const [x, z] of [[-6.4, -5], [6.3, 2]] as const) m.at([x, 4.3, z], 0, () => { m.at([0, 0, 0], 0, () => m.lathe((i) => (i % 2 ? net : '#7d7158'), [[-2.4, 0.22, 0.22], [2.4, 0.26, 0.26]], 8), 1, 0, PI / 2); for (const s of [-1.6, 1.6]) m.box(K.rust, 0, 0.2, s, 0.05, 0.7, 0.06) })
  // The siren's wall: rock, two mouths in it with bars, and the night past them.
  const B = NETS.bars
  for (const s of [-1, 1]) {
    const [x0, x1] = s > 0 ? [B.from, B.to] : [-B.to, -B.from], mid = (x0 + x1) / 2, w = x1 - x0
    glow(m, () => { m.quad('#152a38', [x0, B.low - 0.2, 14.4], [x1, B.low - 0.2, 14.4], [x1, B.high + 0.3, 14.4], [x0, B.high + 0.3, 14.4]); m.quad('#0a151d', [x0, B.low - 0.2, 14.38], [x1, B.low - 0.2, 14.38], [x1 - 0.8, B.low + 0.7 + 0.2 * s, 14.38], [x0 + 0.6, B.low + 0.9, 14.38]); m.quad('#2a4a5c', [x0, B.low + 1.3, 14.37], [x1, B.low + 1.5, 14.37], [x1, B.low + 1.56, 14.37], [x0, B.low + 1.36, 14.37]) })
    for (const [y, t] of [[B.low, 1], [B.high, -1]] as const) m.quad(rock, [x0, y, 11.95], [x1, y, 11.95], [x1, y - 0.2 * t, 14.4], [x0, y - 0.2 * t, 14.4])
    for (const x of [x0, x1]) m.quad('#465054', [x, B.low, 11.95], [x, B.high, 11.95], [x, B.high + 0.2, 14.4], [x, B.low - 0.2, 14.4])
    for (let x = x0 + 0.22; x < x1; x += 0.37) m.post(K.iron, x, (B.low + B.high) / 2, 11.98, 0.035, B.high - B.low, 0.035, 6)
    for (const y of [B.low + 0.5, B.high - 0.45]) m.box(K.iron, mid, y, 11.98, w, 0.09, 0.05)
    m.box('#76828a', mid, B.low - 0.06, 11.86, w + 0.3, 0.14, 0.26)
    for (let i = 0; i < 5; i++) streak(m, x0 + 0.5 + i * 1.0, B.low - 0.12, 11.94, 0.16, 0.7, '#b9bfae')
  }
  for (const [x, z] of LAMPS) shade(m, x, z, 4.8, 2.9, 0.26, '#5a6a6c', '#ffc88a')
}
export const loftLamps = (): Light[] => [...LAMPS.map(([x, z]): Light => [x, 2.8, z, 2.6, undefined, 'hall']), [4.8, 2.2, 11.2, 1.2, undefined, 'sky'], [-4.8, 2.2, 11.2, 1.2, undefined, 'sky']]

export function loftWall(m: Cut): void {
  m.quad('#3c4448', [-2, 2.2, 0], [2, 2.2, 0], [2, 5, 0], [-2, 5, 0])
  const at = (i: number, j: number): V => [-2 + i, 2.2 + j * 0.94, i === 0 || i === 4 ? 0.05 : 0.02 + 0.18 * some(i * 13 + j * 7)]
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const c = [rock, '#667074', '#4d565a'][Math.floor(some(i * 5 + j * 3) * 3)]!; m.tri(c, at(i, j), at(i + 1, j), at(i + 1, j + 1)); m.tri(rock, at(i, j), at(i + 1, j + 1), at(i, j + 1)) }
  for (let j = 0; j < 5; j++) m.quad(some(j * 9) > 0.5 ? board : '#5d4f3c', [-2, 0.04 + j * 0.44, 0.04], [2, 0.04 + j * 0.44, 0.04], [2, 0.44 + j * 0.44, 0.04], [-2, 0.44 + j * 0.44, 0.04])
  for (const x of [-1.9, 0.1]) m.box(dark, x, 1.14, 0.07, 0.14, 2.28, 0.08)
  m.box(dark, 0, 2.28, 0.08, 4, 0.1, 0.14)
  m.beam(K.iron, [1.0, 1.8, 0.05], [1.0, 1.86, 0.22], 0.05)
  for (let i = 0; i < 3; i++) m.at([1.0, 1.5, 0.13 + i * 0.03], 0, () => m.lathe('#9c8a62', [[-0.02, 0.3 - i * 0.03, 0.34, 0, 0], [0.02, 0.3 - i * 0.03, 0.34, 0, 0]], 10, false), 1, 0, PI / 2)
}

export function loftPiece(m: Cut, own: number): void {
  if (own === 0) {
    // The winch the great net is let down by, its rope gone off the drum.
    for (const s of [-1, 1]) { m.beam(dark, [s * 0.9, 0, 0.2], [s * 0.9, 1.1, 0.56], 0.14); m.beam(dark, [s * 0.9, 0, 0.98], [s * 0.9, 1.1, 0.56], 0.14) }
    m.at([0, 0.92, 0.56], 0, () => m.lathe((i) => (i % 2 ? board : '#5d4f3c'), [[-0.8, 0.26, 0.26], [0.8, 0.26, 0.26]], 9), 1, 0, 0)
    m.at([0, 0.92, 0.56], 0, () => { m.box(board, 0, 0, 0, 1.6, 0.5, 0.5); for (const s of [-1, 1]) m.box(K.iron, s * 0.8, 0, 0, 0.08, 0.8, 0.8) })
    m.beam(K.iron, [1.0, 0.92, 0.56], [1.14, 1.3, 0.7], 0.06); m.beam(K.bone, [1.1, 1.3, 0.7], [1.18, 1.3, 0.98], 0.06)
    bow(m, [0.3, 0.7, 0.8], [-0.7, 0.05, 1.04], 0.1, '#9c8a62', 0.05, 4)
    return
  }
  if (own === 1) {
    m.box(board, 0, 0.86, 0.46, 3, 0.1, 0.88)
    for (const x of [-1.36, 1.36]) m.box(dark, x, 0.4, 0.46, 0.1, 0.8, 0.7)
    // Half mended: the needle is in it.
    for (let i = 0; i < 9; i++) m.beam(net, [-1.1 + i * 0.2, 0.92, 0.1], [-1.2 + i * 0.24, 0.92, 0.86], 0.02, 0.01)
    for (let i = 0; i < 4; i++) m.beam(net, [-1.2, 0.93, 0.2 + i * 0.19], [0.8, 0.93, 0.18 + i * 0.2], 0.02, 0.01)
    m.quad(net, [0.6, 0.92, 0.88], [-1.0, 0.92, 0.88], [-0.8, 0.3, 0.98], [0.3, 0.4, 0.98])
    m.box(K.bone, 0.72, 0.95, 0.44, 0.34, 0.02, 0.07)
    m.post('#c4753a', 1.1, 1.0, 0.3, 0.09, 0.2, 0.09, 8); m.post(K.steel, 1.25, 0.98, 0.62, 0.06, 0.14, 0.06, 8)
    m.box(dark, 0, 1.9, 0.08, 2.6, 0.05, 0.18)
    for (let i = 0; i < 6; i++) m.lathe([float, '#c4753a', '#5a4a8a'][i % 3]!, [[1.94, 0.04, 0.04, -1.05 + i * 0.42, 0.1], [2.03, 0.12, 0.12, -1.05 + i * 0.42, 0.1], [2.15, 0.12, 0.12, -1.05 + i * 0.42, 0.1], [2.24, 0.04, 0.04, -1.05 + i * 0.42, 0.1]], 7)
    return
  }
  if (own === 2) {
    // Oilskins on their pegs like men with their backs turned; the fourth peg's is on the floor.
    m.box(dark, 0, 2.05, 0.05, 2.8, 0.14, 0.08)
    for (let i = 0; i < 4; i++) {
      const x = -1.02 + i * 0.68
      m.beam(K.iron, [x, 2.05, 0.08], [x, 2.1, 0.22], 0.04)
      if (i === 2) { m.at([x, 0.06, 0.3], 0.4, () => { m.box('#b99034', 0, 0, 0, 0.6, 0.1, 0.36); m.box('#a37d2a', 0.2, 0.06, 0.04, 0.3, 0.08, 0.24) }); continue }
      m.lathe((k) => (k % 3 ? '#b99034' : '#8f6d22'), [[0.62, 0.27, 0.13, x, 0.2], [1.2, 0.24, 0.13, x, 0.2], [1.74, 0.23, 0.12, x, 0.2], [1.86, 0.1, 0.1, x, 0.2], [2.08, 0.12, 0.11, x, 0.2], [2.2, 0.05, 0.05, x, 0.2]], 8)
      for (const s of [-1, 1]) m.beam('#a37d2a', [x + s * 0.22, 1.7, 0.2], [x + s * 0.3, 1.0, 0.22], 0.13, 0.1)
      if (i !== 1) for (const s of [-0.1, 0.1]) { m.box('#22282a', x + s, 0.18, 0.2, 0.13, 0.36, 0.14); m.box('#22282a', x + s, 0.05, 0.27, 0.13, 0.1, 0.28) }
    }
    return
  }
  // A nest, and what was carried to it: bright things.
  for (let i = 0; i < 26; i++) { const a = i * 1.37, r = 0.62 + 0.22 * some(i); m.at([r * 1.25 * Math.sin(a), 0.08 + 0.12 * (i % 3), 0.52 + r * 0.5 * Math.cos(a)], a + 1.4, () => m.beam(i % 4 ? '#5d4f3c' : net, [-0.36, 0, 0], [0.36, 0.06, 0.03], 0.045, 0.03)) }
  m.disc('#4c4132', 0, 0.12, 0.52, 0.72, 0.3, 10, 0.1)
  for (const [i, [x, z]] of ([[-0.3, 0.5], [-0.05, 0.62], [0.24, 0.46], [0.42, 0.6]] as const).entries()) {
    if (i === 0) { m.box(K.bright, x, 0.17, z, 0.04, 0.015, 0.24); m.disc(K.bright, x, 0.18, z + 0.15, 0.045, 0.06, 7) }
    if (i === 1) { m.disc('#e0c15a', x, 0.18, z, 0.08, 0.08, 9); m.disc(K.bone, x, 0.185, z, 0.06, 0.06, 9); m.beam(K.soot, [x, 0.19, z], [x + 0.03, 0.19, z - 0.03], 0.01, 0.004) }
    if (i === 2) { m.box('#a33b2e', x, 0.18, z, 0.09, 0.05, 0.17); m.box('#a33b2e', x, 0.22, z - 0.05, 0.09, 0.05, 0.07) }
    if (i === 3) for (let k = 0; k < 3; k++) m.at([x + k * 0.04, 0.17, z], k * 0.5, () => m.box(K.steel, 0, 0, 0, 0.03, 0.012, 0.13))
  }
}

/** The lamp on its swivel, and what hangs under the gorge's lip beyond the bars: folded, heads down. */
export const SWIVEL = { x: -4.6, z: 9.6, high: 1.45 } as const
/** One of them, its folded length from its feet down. */
function hanging(m: Cut, x: number, z: number, long: number, n: number): void {
  const top = NETS.bars.high + 0.16, low = top - long
  for (const s of [-1, 1]) {
    m.tri(s > 0 ? '#5f4a44' : '#4c3a37', [x, top, z], [x + s * long * 0.2, top - long * 0.3, z - 0.05], [x + s * 0.03, low, z - 0.12])
    m.tri('#6f5750', [x, top, z - 0.1], [x + s * long * 0.2, top - long * 0.3, z - 0.05], [x + s * 0.03, low, z - 0.12])
    m.beam('#8a6d60', [x + s * long * 0.2, top - long * 0.3, z - 0.07], [x + s * 0.03, low, z - 0.13], 0.03)
    m.beam('#8a6d60', [x + s * 0.05, top + 0.1, z], [x + s * 0.06, top - 0.1, z], 0.035)
  }
  // Its head comes out from under and looks at the light.
  m.beam('#7d625a', [x, low + long * 0.3, z - 0.14], [x + 0.16 * (n % 2 ? 1 : -1), low + 0.02, z - 0.24], 0.07)
  m.beam('#c0a27c', [x + 0.16 * (n % 2 ? 1 : -1), low + 0.02, z - 0.24], [x + 0.3 * (n % 2 ? 1 : -1), low - 0.3, z - 0.3], 0.055)
  glow(m, () => m.disc('#ffe9a0', 0, 0, 0, 0, 0, 3))
}
export function loftThing(m: Cut): { still: Cut; lamp: Cut; lit: Cut; eyes: Cut; flocks: Cut[] } {
  const S = SWIVEL
  m.post(K.iron, S.x, 0.04, S.z, 0.3, 0.08, 0.3, 10); m.post(K.iron, S.x, 0.62, S.z, 0.05, 1.2); m.box(K.steel, S.x, 1.22, S.z, 0.5, 0.06, 0.1)
  const lamp = new Cut(m.press), lit = new Cut(m.press)
  for (const s of [-1, 1]) lamp.box(K.steel, s * 0.27, -0.06, 0, 0.04, 0.36, 0.08)
  lamp.at([0, 0, 0], 0, () => { lamp.lathe((i) => (i % 3 ? '#52666a' : '#465054'), [[-0.26, 0.1, 0.1], [-0.2, 0.2, 0.2], [0.2, 0.25, 0.25]], 10, false); lamp.lathe(K.ochre, [[0.18, 0.26, 0.26], [0.23, 0.26, 0.26]], 10, false); lamp.disc('#20292a', 0, 0.17, 0, 0.23, 0.23, 10) }, 1, 0, PI / 2)
  // Its grips, on the side he stands.
  for (const s of [-1, 1]) lamp.beam(K.bone, [s * 0.14, 0.02, -0.2], [s * 0.16, 0.0, -0.42], 0.045)
  glow(lit, () => lit.at([0, 0, 0.21], 0, () => lit.disc('#fff6dc', 0, 0, 0, 0.23, 0.23, 10), 1, 0, PI / 2))
  const flocks = [0, 1, 2].map(() => new Cut(m.press)), eyes = new Cut(m.press)
  let n = 0
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (NETS.bars.from + 0.45 + i * 1.02), long = 1.15 + 0.35 * some(n + 2), z = 12.75 + 0.5 * some(n); hanging(flocks[n % 3]!, x, z, long, n); const e = 0.16 * (n % 2 ? 1 : -1), y = NETS.bars.high + 0.16 - long + 0.02; glow(eyes, () => { for (const d of [-0.045, 0.045]) eyes.at([x + e + d, y + 0.02, z - 0.3], 0, () => eyes.disc('#ffe9a0', 0, 0, 0, 0.02, 0.02, 6), 1, 0, PI / 2) }); n++ }
  return { still: m, lamp, lit, eyes, flocks }
}
