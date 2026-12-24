import { Cut, PI, tile, type V } from '../ink.ts'
import { K, pipe, streak } from '../keeper.ts'
import { BASIN } from '../../../../core/data/halls.ts'
import type { Light } from '../press.ts'
import { bow, glow, slab, some, stand, wet } from './b-lib.ts'

// The high land's: a room cut in the rock with a shaft in the middle of it up to the sky; the rain falls down that into a basin, and the wind plays on a row of pipes.
const [rock, cut, deep] = ['#5f6b70', '#76828a', '#3c474c']
const sky = '#7fa9c9'

/** A face of rock between two edges, broken in facets. */
function crag(m: Cut, a: V, b: V, high: number, n: number, seed: number, out: V): void {
  const at = (i: number, j: number): V => { const [u, y] = [i / n, (j / 3) * high], k = j === 0 || j === 3 ? 0 : some(seed + i * 5 + j * 11) * 0.34; return [a[0] + (b[0] - a[0]) * u + out[0] * k, a[1] + y, a[2] + (b[2] - a[2]) * u + out[2] * k] }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const c = [rock, cut, deep, '#667279'][Math.floor(some(seed * 3 + i * 7 + j) * 4)]!; m.tri(c, at(i, j), at(i + 1, j), at(i + 1, j + 1)); m.tri(some(i + j + seed) > 0.5 ? rock : c, at(i, j), at(i + 1, j + 1), at(i, j + 1)) }
}

export function weatherShell(m: Cut): void {
  slab(m, '#4a555a', 0, 0, 17, 17, 0)
  for (let i = 0; i < 26; i++) m.disc(some(i) > 0.5 ? '#525e63' : '#414b50', some(i + 3, -7.5, 7.5), 0.004 + i * 0.0004, some(i + 40, -7.5, 7.5), some(i, 0.7, 1.7), some(i + 9, 0.5, 1.2), 7, 0.3)
  wet(m, () => { m.disc(K.water, BASIN.x, 0.02, BASIN.z, 2.7, 2.5, 12, 0.12); m.box(K.water, 0, 0.02, 4.4, 0.34, 0.004, 8); m.disc(K.water, 4.4, 0.02, -4, 1.1, 0.7, 9, 0.3) })
  // The roof of rock round the shaft's mouth, and the shaft.
  const h = BASIN.half, z0 = BASIN.z - h, z1 = BASIN.z + h, Y = 5, T = 7.7
  for (const [x, z, w, d] of [[0, (-8.5 + z0) / 2, 17, z0 + 8.5], [0, (8.5 + z1) / 2, 17, 8.5 - z1], [(-8.5 - h) / 2, BASIN.z, 8.5 - h, 2 * h], [(8.5 + h) / 2, BASIN.z, 8.5 - h, 2 * h]] as const) slab(m, '#333d42', x, z, w, d, Y)
  crag(m, [-h, Y, z0], [h, Y, z0], T - Y, 4, 3, [0, 0, 1]); crag(m, [-h, Y, z1], [h, Y, z1], T - Y, 4, 9, [0, 0, -1])
  crag(m, [-h, Y, z0], [-h, Y, z1], T - Y, 4, 14, [1, 0, 0]); crag(m, [h, Y, z0], [h, Y, z1], T - Y, 4, 21, [-1, 0, 0])
  glow(m, () => { slab(m, '#5d86a8', 0, BASIN.z, 2 * h, 2 * h, T + 0.2); m.disc('#8fb6d2', 0.3, T + 0.19, BASIN.z - 0.2, 0.9, 0.6, 9, 0.3) })
  for (let i = 0; i < 6; i++) m.box(K.iron, -h + 0.3 + i * 0.48, T, BASIN.z, 0.07, 0.09, 2 * h)
  for (const z of [z0 + 0.7, z1 - 0.7]) m.box(K.iron, 0, T - 0.05, z, 2 * h, 0.09, 0.09)
  m.box(K.rust, 0, Y - 0.05, z0 - 0.08, 2 * h + 0.4, 0.2, 0.16); m.box(K.rust, 0, Y - 0.05, z1 + 0.08, 2 * h + 0.4, 0.2, 0.16)
  for (const s of [-1, 1]) m.box(K.rust, s * (h + 0.08), Y - 0.05, BASIN.z, 0.16, 0.2, 2 * h)
  // The basin, full, its rim worn where people sat; the rain in the air over it.
  const n = 10, ring = (r: number, y: number, i: number): V => [BASIN.x + r * Math.sin((2 * PI * i) / n), y, BASIN.z + r * Math.cos((2 * PI * i) / n)]
  for (let i = 0; i < n; i++) { m.quad(i % 3 ? cut : rock, ring(1.5, 0, i), ring(1.5, 0, i + 1), ring(1.46, 0.52, i + 1), ring(1.46, 0.52, i)); m.quad('#8d989c', ring(1.46, 0.52, i), ring(1.46, 0.52, i + 1), ring(1.16, 0.52, i + 1), ring(1.16, 0.52, i)); m.quad(deep, ring(1.16, 0.52, i), ring(1.16, 0.52, i + 1), ring(1.14, 0.4, i + 1), ring(1.14, 0.4, i)) }
  wet(m, () => m.disc('#35606e', BASIN.x, 0.42, BASIN.z, 1.15, 1.15, 12))
  glow(m, () => { for (let i = 0; i < 22; i++) { const x = some(i, -1.05, 1.05), z = BASIN.z + some(i + 50, -1.05, 1.05), y = some(i + 90, 0.7, 7); m.box('#6f9cb8', x, y, z, 0.012, some(i, 0.3, 0.8), 0.012) } })
  // The four corners the rock was left standing in.
  for (const x of [-7.4, 7.4]) for (const z of [-7.4, 7.4]) {
    const [sx, sz] = [Math.sign(x), Math.sign(z)], q = 6.3
    crag(m, [sx * q, 0, sz * 8.5], [sx * q, 0, sz * q], 5, 2, x * 3 + z, [-sx, 0, 0]); crag(m, [sx * q, 0, sz * q], [sx * 8.5, 0, sz * q], 5, 2, x + z * 5, [0, 0, -sz])
  }
  // The pipes on the siren's wall: the wind is let in under them.
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s > 0 ? 2.3 + i * 0.42 : -4.5 - i * 0.32, tall = 1.5 + 1.9 * Math.abs(Math.sin(i * 0.8 + s)), r = 0.1 + 0.02 * (5 - i); m.post(i % 2 ? '#b08d4a' : '#9c7a3c', x, 0.9 + tall / 2, 8.3, r, tall, r, 7); m.box(K.soot, x, 1.28, 8.18, r, 0.1, 0.05) }
  m.box(K.iron, 3.35, 0.78, 8.34, 2.7, 0.3, 0.3)
  m.box(K.iron, -5.3, 0.78, 8.34, 2.1, 0.3, 0.3)
  // A dial of the wind, its hand over the red.
  m.at([4.9, 3.75, 8.42], 0, () => { m.disc(K.iron, 0, 0, 0, 0.74, 0.74, 16); m.disc(K.bone, 0, 0.01, 0, 0.66, 0.66, 16); for (let i = 0; i < 12; i++) { const a = -2 + i * 0.36; m.beam(i > 8 ? '#a33b2e' : K.soot, [0.5 * Math.sin(a), 0.02, -0.5 * Math.cos(a)], [0.62 * Math.sin(a), 0.02, -0.62 * Math.cos(a)], i > 8 ? 0.09 : 0.04, 0.005) } m.beam('#a33b2e', [0, 0.03, 0.1], [0.52, 0.03, 0.24], 0.05, 0.006) }, 1, 0, -PI / 2)
}
export const weatherLamps = (seconds: number, over: number): Light[] => {
  // Now and then, far off, the sky goes white.
  const t = seconds % 23, flash = t > 11 && t < 11.12 ? 1.3 : t > 11.3 && t < 11.5 ? 0.9 : 0, k = (1 - 0.86 * over)
  return [[0, 4.6, BASIN.z, 4 * k + flash, undefined, 'sky'], [0, 1.3, BASIN.z, 3 * k, undefined, 'sky'], [-5.6, 3.4, 4.6, 1.6, undefined, 'sky']]
}

export function weatherWall(m: Cut): void {
  m.quad(deep, [-2, 0, -0.02], [2, 0, -0.02], [2, 5, -0.02], [-2, 5, -0.02])
  const at = (i: number, j: number): V => { const e = i === 0 || i === 6; return [-2 + (i * 4) / 6, j, e ? 0.06 : 0.02 + 0.2 * some(i * 13 + j * 7)] }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const c = [rock, cut, '#566268', '#667279'][Math.floor(some(i * 5 + j * 3) * 4)]!; m.tri(c, at(i, j), at(i + 1, j), at(i + 1, j + 1)); m.tri(some(i * 9 + j) > 0.5 ? c : rock, at(i, j), at(i + 1, j + 1), at(i, j + 1)) }
  // Steel straps that hold it up, and the damp that comes through.
  m.box(K.iron, -1.85, 2.5, 0.16, 0.2, 5, 0.14)
  for (const y of [0.6, 1.9, 3.2, 4.5]) m.post(K.steel, -1.85, y, 0.24, 0.06, 0.06, 0.04, 6)
  streak(m, 0.6, 4.6, 0.2, 0.4, 2.6, '#3f5a5c')
  streak(m, -0.8, 3.4, 0.2, 0.3, 2, '#4d6a68')
  pipe(m, '#b08d4a', -2, 2, 2.75, 0.24, 0.045, 5)
}

export function weatherPiece(m: Cut, own: number): void {
  if (own === 0) {
    // Three drums that write by themselves, the pens gone off the paper.
    m.box('#6a5a3e', 0, 0.84, 0.44, 3, 0.09, 0.88)
    for (const x of [-1.38, 1.38]) for (const z of [0.1, 0.78]) m.box('#4f4229', x, 0.4, z, 0.09, 0.8, 0.09)
    for (let i = 0; i < 3; i++) {
      const x = -0.98 + i * 0.98
      m.box('#7d6a48', x, 0.94, 0.44, 0.82, 0.1, 0.5)
      m.at([x - 0.06, 1.2, 0.44], 0, () => { m.post('#efe6c6', 0, 0, 0, 0.17, 0.52, 0.17, 12); m.post(K.ochre, 0, 0.29, 0, 0.18, 0.04, 0.18, 12); for (let k = 0; k < 11; k++) { const [a, b] = [-1.2 + k * 0.22, -1.2 + (k + 1) * 0.22], h = (j: number): number => (j < 5 ? 0.05 * Math.sin(j * 2) : 0.21 * (j % 2 ? 1 : -1)); m.beam('#2c3a6b', [0.176 * Math.sin(a), h(k), 0.176 * Math.cos(a)], [0.176 * Math.sin(b), h(k + 1), 0.176 * Math.cos(b)], 0.012) } })
      m.beam(K.steel, [x + 0.32, 1.0, 0.5], [x + 0.32, 1.42, 0.5], 0.03)
      m.beam(K.steel, [x + 0.32, 1.42, 0.5], [x + 0.1, 1.38, 0.52], 0.02)
    }
    // The last strip, torn off to be shown to somebody.
    m.quad('#efe6c6', [1.1, 0.9, 0.8], [1.46, 0.9, 0.78], [1.52, 0.4, 0.96], [1.16, 0.36, 0.98])
    return
  }
  if (own === 1) {
    for (let i = 0; i < 4; i++) {
      const x = -0.78 + i * 0.52
      m.box('#4f4229', x, 1.5, 0.1, 0.34, 2.7, 0.12)
      m.post('#a8c4c4', x, 1.5, 0.22, 0.05, 2.3, 0.05, 6)
      const h = [1.5, 1.1, 0.62, 0.3][i]!
      m.post('#9fb0b4', x, 0.36 + h / 2, 0.225, 0.058, h, 0.058, 6)
      m.post(K.iron, x, 0.3, 0.26, 0.13, 0.22, 0.13, 8)
      for (let k = 0; k < 9; k++) m.box(K.bone, x + 0.1, 0.5 + k * 0.24, 0.17, k % 4 ? 0.06 : 0.1, 0.012, 0.006)
    }
    return
  }
  if (own === 2) {
    // He slept here, and meant to again.
    for (const x of [-0.95, 0.95]) for (const z of [0.12, 0.88]) m.beam(K.steel, [x, 0, z], [x, 0.44, z], 0.05)
    m.box('#5a6a4c', 0, 0.44, 0.5, 2.1, 0.08, 0.86)
    m.box(K.bone, -0.8, 0.54, 0.5, 0.42, 0.13, 0.6)
    m.quad('#7a3a34', [-0.45, 0.52, 0.06], [1.05, 0.5, 0.06], [1.05, 0.5, 0.95], [-0.2, 0.56, 0.95])
    m.quad('#7a3a34', [-0.2, 0.56, 0.95], [1.05, 0.5, 0.95], [1.05, 0.12, 1.0], [0.2, 0.04, 1.08])
    for (const s of [0, 0.2]) { m.box('#3a2c22', 0.6 + s, 0.07, 0.72, 0.12, 0.14, 0.3); m.box('#3a2c22', 0.6 + s, 0.22, 0.63, 0.12, 0.24, 0.13) }
    m.box('#4f4229', -0.9, 1.5, 0.1, 0.5, 0.04, 0.2)
    m.box('#a33b2e', -1.02, 1.62, 0.1, 0.06, 0.2, 0.14); m.box('#3f6f72', -0.94, 1.6, 0.1, 0.05, 0.17, 0.14)
    m.box('#efe6c6', -0.74, 1.6, 0.06, 0.18, 0.16, 0.02)
    return
  }
  // The set he sent the weather by: warm valves behind its grille, the earpieces off their hook.
  m.box('#4f4229', 0, 0.76, 0.42, 2, 0.08, 0.84)
  for (const x of [-0.9, 0.9]) m.box('#4f4229', x, 0.36, 0.42, 0.08, 0.74, 0.7)
  m.box('#3f4a44', -0.2, 1.16, 0.3, 1.2, 0.7, 0.5)
  m.box(K.soot, -0.44, 1.2, 0.56, 0.5, 0.42, 0.02)
  glow(m, () => { for (let i = 0; i < 4; i++) m.post('#ff8a3a', -0.61 + i * 0.12, 1.16, 0.555, 0.03, 0.18, 0.02, 5); m.box('#8fd7c0', 0.14, 1.34, 0.56, 0.3, 0.1, 0.02) })
  for (const x of [0.02, 0.26]) m.at([x, 1.06, 0.57], 0, () => m.disc(K.bone, 0, 0, 0, 0.06, 0.06, 8), 1, 0, PI / 2)
  for (const s of [-1, 1]) m.post(K.soot, 0.72 + s * 0.09, 0.84, 0.5, 0.07, 0.06, 0.07, 8)
  bow(m, [0.63, 0.86, 0.5], [0.81, 0.86, 0.5], -0.16, K.iron, 0.02)
  bow(m, [0.4, 1.0, 0.56], [0.66, 0.86, 0.6], 0.05, K.soot, 0.015)
}
export const weatherPieceLamps = (own: number): Light[] => (own === 3 ? [[-0.43, 1.2, 0.8, 1.6, undefined, 'ember']] : [])

/** The hole the wind is let in by, over the lever: its slats stand open and the rags on it fly; shut, they hang. */
export const DAMPER = { x: -3.2, z: 8, y: 3.1, wide: 1.9, high: 1.7 }
export function weatherThing(m: Cut): { still: Cut; bar: Cut; slats: Cut; flying: Cut; hanging: Cut } {
  const D = DAMPER
  stand(m, D.x, D.z, '#3f6f72')
  m.box(K.iron, D.x, D.y, 8.42, D.wide + 0.3, D.high + 0.3, 0.12)
  glow(m, () => m.box('#1c3444', D.x, D.y, 8.35, D.wide, D.high, 0.02))
  m.beam(K.steel, [D.x + 0.17, 1.0, D.z], [D.x + 0.17, D.y - D.high / 2, 8.3], 0.04)
  const bar = new Cut(m.press)
  bar.box(K.steel, 0, 0.42, 0, 0.07, 0.9, 0.07); bar.box('#e0c15a', 0, 0.86, 0, 0.44, 0.09, 0.09); bar.post(K.iron, 0, 0, 0, 0.1, 0.12)
  const slats = new Cut(m.press)
  slats.box('#7f908b', 0, 0, 0, D.wide, D.high / 5 + 0.02, 0.03); slats.box(K.iron, 0, 0, 0, D.wide + 0.1, 0.04, 0.05)
  const flying = new Cut(m.press), hanging = new Cut(m.press)
  for (let i = 0; i < 5; i++) {
    const x = D.x - 0.75 + i * 0.38, y = D.y + 0.7 - (i % 3) * 0.5, col = ['#c9c2a4', '#a33b2e', '#c9c2a4', '#7f9aa0', '#c9c2a4'][i]!
    for (let k = 0; k < 4; k++) flying.quad(col, [x, y + 0.05 * Math.sin(k * 1.7 + i), 8.2 - k * 0.3], [x + 0.1, y + 0.05 * Math.sin(k * 1.7 + i + 0.5), 8.2 - k * 0.3], [x + 0.1, y - 0.04 + 0.05 * Math.sin((k + 1) * 1.7 + i + 0.5), 7.9 - k * 0.3], [x, y - 0.04 + 0.05 * Math.sin((k + 1) * 1.7 + i), 7.9 - k * 0.3])
    hanging.quad(col, [x, y, 8.24], [x + 0.1, y, 8.24], [x + 0.12, y - 0.95, 8.22], [x + 0.02, y - 0.9, 8.2])
  }
  return { still: m, bar, slats, flying, hanging }
}

/** What leans over the grate: a head black against the sky, and one wet eye. */
export function weatherLooks(m: Cut): void {
  const y = 0
  m.surface = tile.enamel
  const side: V[] = [[-0.5, y, -0.36], [0.1, y, -0.5], [0.9, y, -0.36], [1.5, y, -0.16], [1.62, y, 0.06], [1.4, y, 0.22], [0.8, y, 0.4], [0.1, y, 0.52], [-0.5, y, 0.44], [-1.6, y, 0.7], [-1.6, y, -0.6]]
  for (let i = 1; i + 1 < side.length; i++) m.tri('#0a1216', side[0]!, side[i]!, side[i + 1]!)
  m.beam('#0a1216', [0.1, 0, -0.45], [-0.5, 0, -0.95], 0.2); m.beam('#0a1216', [0.1, 0, 0.48], [-0.4, 0, 1], 0.2)
  glow(m, () => m.disc('#b9d6df', 0.62, -0.02, 0.2, 0.05, 0.035, 7))
  m.surface = tile.enamel
}
export const SKY = sky
