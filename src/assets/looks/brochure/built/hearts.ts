/**
 * What the hearts of the island's areas are furnished with at night (src/core/data/houses/hearts), each drawn to the solid the
 * rules give it (PROPS, src/core/data/houses/props.ts) with its front at +Z: hay and stalls, a hotel's beds and cases, a lodge's heads.
 */
import type { BoxSkin, DressName, PropName } from '../../../../contract/houses.ts'
import { gold, ink, random, tile, type Cut, type V } from '../ink.ts'
import { lettering } from '../lettering.ts'
import { clump } from '../foliage.ts'

const steel = '#6f8283'
const wood = '#6b5136'
const dark = '#4b3724'
const straw = ['#a98c4a', '#96793d', '#b89a55', '#836a36'] as const
const hide = ['#4c5a45', '#5b4a35', '#3f4c4c', '#61523e'] as const
const bone = '#cfc4a0'
const cream = '#d6cba4'
const rust = '#8a3a2a'
const PI = Math.PI

type HeartSkin = Extract<BoxSkin, 'hay' | 'bed' | 'mattress' | 'cases' | 'trough' | 'cloth' | 'wing' | 'hearth' | 'pool'>

/** One suitcase, lying or standing, `w` long. */
export function suitcase(m: Cut, w: number, h: number, d: number, seed: number): void {
  const c = ['#5a2f27', '#2d4a50', '#6b5432', '#3a3f35', '#74603a', '#1f3036'][seed % 6]!
  m.box(c, 0, h / 2, 0, w, h, d)
  for (const s of [-1, 1]) m.box('#1b1712', s * w * 0.3, h / 2, 0, 0.06, h + 0.02, d + 0.02)
  m.box('#a98d45', 0, h * 0.62, d / 2 + 0.012, 0.16, 0.05, 0.02)
  m.box('#1b1712', 0, h + 0.03, 0, 0.26, 0.05, 0.05)
  if (seed % 3 === 0) m.box(cream, w * 0.12, h * 0.4, d / 2 + 0.012, 0.2, 0.13, 0.01)
}

export function heartBlock(m: Cut, skin: HeartSkin, [x0, z0, x1, z1]: readonly [number, number, number, number], y: number, h: number, along: (draw: () => void) => void, run: number, deep: number, seed: number): void {
  const [w, d] = [x1 - x0, z1 - z0]
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2]
  switch (skin) {
    case 'hay': {
      // Courses of bales, every other one laid across, each bound twice and a little out of true.
      const rows = Math.max(1, Math.round(h / 0.6))
      const bh = h / rows
      for (let k = 0; k < rows; k++) {
        const across = k % 2 === 1
        const [nx, nz] = across ? [Math.max(1, Math.round(w / 0.7)), Math.max(1, Math.round(d / 1.3))] : [Math.max(1, Math.round(w / 1.3)), Math.max(1, Math.round(d / 0.7))]
        const [bw, bd] = [w / nx, d / nz]
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          // Only what is seen: the outside of the stack and its top.
          if (i > 0 && i < nx - 1 && j > 0 && j < nz - 1 && k < rows - 1) continue
          const r = (i * 7 + j * 5 + k * 3 + seed) % 4
          m.at([x0 + (i + 0.5) * bw, y + k * bh, z0 + (j + 0.5) * bd], 0.03 * (r - 1.5), () => {
            m.box(straw[r]!, 0, bh / 2, 0, bw - 0.05, bh - 0.03, bd - 0.05)
            for (const s of [-1, 1]) across ? m.box('#5b4725', 0, bh / 2, s * bd * 0.25, bw - 0.03, bh - 0.01, 0.035) : m.box('#5b4725', s * bw * 0.25, bh / 2, 0, 0.035, bh - 0.01, bd - 0.03)
          })
        }
      }
      const rng = random(seed + 41)
      for (let i = 0; i < 26; i++) {
        const [a, l] = [rng() * 6.28, 0.2 + rng() * 0.4]
        const e = rng() * 2 * (w + d)
        const [px, pz] = e < w ? [x0 + e, z0] : e < w + d ? [x1, z0 + e - w] : e < 2 * w + d ? [x1 - (e - w - d), z1] : [x0, z1 - (e - 2 * w - d)]
        const py = y + (i % 3 === 0 ? 0.04 : rng() * h)
        m.tri(straw[i % 4]!, [px, py, pz], [px + Math.sin(a) * l, py - (i % 3 === 0 ? 0 : 0.16), pz + Math.cos(a) * l], [px + Math.sin(a + 0.2) * l, py - (i % 3 === 0 ? 0 : 0.12), pz + Math.cos(a + 0.2) * l])
      }
      return
    }
    case 'bed': {
      // Its head at the side nearer the wall it stands by (-z or -x of it).
      const tall = h > 1
      const beds = tall ? 2 : 1
      for (let k = 0; k < beds; k++) {
        const by = y + k * 0.95
        m.box(dark, x, by + 0.2, z, w, 0.16, d)
        m.box('#7d8579', x, by + 0.4, z, w - 0.1, 0.26, d - 0.1)
        m.box('#4b2630', x, by + 0.53, z + d * 0.14, w - 0.02, 0.1, d * 0.66)
        m.box('#a6ab9b', x, by + 0.56, z - d * 0.36, w * 0.7, 0.14, d * 0.16)
      }
      for (const s of [-1, 1]) for (const e of [-1, 1]) m.box(dark, x + s * (w / 2 - 0.06), y + (tall ? h / 2 : 0.35), z + e * (d / 2 - 0.06), 0.1, tall ? h : 0.7, 0.1)
      if (!tall) m.box(dark, x, y + 0.62, z - d / 2 + 0.05, w, 0.9, 0.09)
      return
    }
    case 'mattress':
      return along(() => {
        m.box('#8a8f80', 0, h / 2, 0, run, h, deep - 0.1)
        for (let s = -run / 2 + 0.3; s < run / 2; s += 0.42) m.box('#6d7568', s, h / 2, 0, 0.05, h - 0.06, deep - 0.06)
        for (const e of [-1, 1]) m.box('#4b2630', run * 0.1, h * 0.42, e * (deep / 2 - 0.03), run * 0.5, h * 0.3, 0.03)
      })
    case 'cases': {
      const rng = random(seed * 7 + 3)
      const nx = Math.max(1, Math.round(w / 0.85))
      const nz = Math.max(1, Math.round(d / 0.55))
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        let at = 0
        for (let k = 0; at < h - 0.12; k++) {
          const t = Math.min(h - at, 0.24 + rng() * 0.32)
          m.at([x0 + ((i + 0.5) * w) / nx, y + at, z0 + ((j + 0.5) * d) / nz], (rng() - 0.5) * 0.3, () => suitcase(m, (w / nx) * 0.96, t, (d / nz) * 0.94, Math.floor(rng() * 60)))
          at += t
        }
      }
      return
    }
    case 'trough':
      return along(() => {
        m.box('#666e66', 0, h / 2, 0, run, h, deep)
        m.box('#7f877d', 0, h - 0.07, 0, run + 0.1, 0.14, deep + 0.1)
        m.box('#0b1517', 0, h - 0.005, 0, run - 0.3, 0.03, deep - 0.3)
        const was = m.surface
        if (m.night) m.surface = tile.walk
        m.quad(m.night ? '#ffffff' : '#45cfe0', [-run / 2 + 0.2, h + 0.012, deep / 2 - 0.2], [run / 2 - 0.2, h + 0.012, deep / 2 - 0.2], [run / 2 - 0.2, h + 0.012, -deep / 2 + 0.2], [-run / 2 + 0.2, h + 0.012, -deep / 2 + 0.2])
        m.surface = was
        for (let s = -run / 2 + 1; s < run / 2; s += 2.2) for (const e of [-1, 1]) m.box('#4a524b', s, h / 2 - 0.05, (e * deep) / 2, 0.16, h - 0.2, 0.08)
      })
    case 'cloth':
      // Folds that hang, their foot uneven: a curtain, a stretched hide, a flap of strips.
      return along(() => {
        const strips = h < 1.5
        const n = Math.max(2, Math.round(run / (strips ? 0.34 : 0.4)))
        const c = strips ? ['#1c2426', '#273234', '#141b1c'] : ['#5a3a2a', '#4a2e22', '#64422f', '#3d271d']
        for (let i = 0; i < n; i++) {
          const a = -run / 2 + (i * run) / n
          const b = a + run / n - (strips ? 0.03 : 0)
          const [p, q] = [(i % 2 ? 0.07 : -0.05), (i % 2 ? -0.05 : 0.07)]
          const foot = strips ? 0 : 0.12 * ((i * 5 + seed) % 3)
          m.quad(c[(i + seed) % c.length]!, [a, foot, p], [b, foot, q], [b, h, q * 0.4], [a, h, p * 0.4])
          m.quad(c[(i + seed + 1) % c.length]!, [b, foot, q], [a, foot, p], [a, h, p * 0.4], [b, h, q * 0.4])
        }
        m.box('#3c4d50', 0, h, 0, run + 0.2, 0.06, 0.08)
      })
    case 'wing':
      return along(() => {
        const thin = h < 0.5
        m.box(thin ? '#aab4ab' : '#8d3a2c', 0, h / 2, 0, run, h, deep)
        if (thin) {
          for (let s = -run / 2 + 1.4; s < run / 2; s += 1.4) m.box('#8c9a98', s, h / 2, 0, 0.05, h + 0.02, deep + 0.02)
          for (const s of [-1, 1]) m.box('#8c3529', s * (run / 2 - 0.9), h / 2, 0, 1.4, h + 0.02, deep + 0.02)
        } else {
          for (const e of [-1, 1]) for (const k of [0.12, 0.88]) m.box(gold, 0, h * k, e * (deep / 2), run, 0.1, 0.06)
          for (let s = -run / 2 + 2.4; s < run / 2; s += 2.4) m.box('#5f251d', s, h / 2, 0, 0.12, h + 0.02, deep + 0.04)
        }
      })
    case 'hearth': {
      // A chimney of river stones, its mouth toward +z, what is left of the fire in it.
      const rng = random(seed + 77)
      m.box('#4d534c', x, y + h / 2, z - d * 0.12, w, h, d * 0.76)
      m.box('#5d635b', x, y + h * 0.6, z - d * 0.12, w * 0.72, h * 0.9, d * 0.8)
      for (let k = 0; k < 90; k++) {
        const [sx, sy] = [(rng() - 0.5) * w * 0.94, rng() * Math.min(h, 7)]
        if (Math.abs(sx) < w * 0.27 && sy < 1.9) continue
        m.at([x + sx, y + sy, z + d * 0.24], 0, () => m.lathe(['#7b8278', '#666d64', '#8a9086', '#565d55'][k % 4]!, [[-0.16, 0.12, 0.05], [0, 0.26 + rng() * 0.12, 0.13], [0.18, 0.12, 0.05]], 6))
      }
      m.box('#0a0a08', x, y + 0.9, z + d * 0.27, w * 0.52, 1.8, 0.05)
      m.box('#3b2a1c', x, y + 2.02, z + d * 0.34, w * 0.78, 0.28, 0.5)
      m.box('#5d635b', x, y + 0.12, z + d * 0.4, w * 0.7, 0.24, 0.7)
      const was = m.surface
      for (let k = 0; k < 26; k++) {
        const [ex, ez] = [(rng() - 0.5) * w * 0.44, d * 0.33 + rng() * 0.25]
        const hot = k % 2 === 0
        if (m.night) m.surface = hot ? tile.stop : tile.enamel
        m.box(hot ? '#ed4034' : '#2a1812', x + ex, y + 0.3 + rng() * 0.3, z + ez, 0.12 + rng() * 0.34, 0.07 + rng() * 0.12, 0.12)
      }
      m.surface = was
      for (const a of [-0.5, 0.3, 0.9]) m.at([x + a, y + 0.36, z + d * 0.4], a, () => m.beam('#17110c', [-0.8, 0, 0], [0.8, 0.12, 0], 0.18))
      return
    }
    case 'pool': {
      m.box('#9aa394', x, y + h / 2, z, w, h, d)
      m.box('#b7bfae', x, y + h, z, w + 0.2, 0.1, d + 0.2)
      m.box('#060d0f', x, y + h + 0.045, z, w - 1.4, 0.02, d - 1.4)
      const was = m.surface
      if (m.night) m.surface = tile.walk
      m.quad(m.night ? '#ffffff' : '#0ad2e6', [x0 + 0.7, y + h + 0.07, z1 - 0.7], [x1 - 0.7, y + h + 0.07, z1 - 0.7], [x1 - 0.7, y + h + 0.07, z0 + 0.7], [x0 + 0.7, y + h + 0.07, z0 + 0.7])
      m.surface = was
      // What floats in it.
      m.at([x + w * 0.2, y + h + 0.1, z - d * 0.1], 0.7, () => m.box('#8c3529', 0, 0, 0, 1.9, 0.14, 0.7))
      m.at([x - w * 0.24, y + h + 0.09, z + d * 0.16], 2, () => m.lathe('#b8a24e', [[0, 0.5, 0.5], [0.16, 0.44, 0.44]], 10, false))
      return
    }
  }
}

/** A mount's shield, its back on the wall. */
const shield = (m: Cut, w: number, h: number): void => {
  m.box('#3a2317', 0, 0, 0.05, w, h, 0.1)
  m.box('#5a3823', 0, 0, 0.1, w * 0.8, h * 0.8, 0.06)
  m.box('#a98d45', 0, -h * 0.36, 0.14, w * 0.4, 0.09, 0.02)
}
/** Glass in a dead eye: it takes the light as a live one's does. */
const glassEye = (m: Cut, x: number, y: number, z: number, r = 0.05): void => {
  m.box('#0b0b09', x, y, z, r * 1.7, r * 1.7, r * 1.7)
  const was = m.surface
  if (m.night) m.surface = tile.lens
  m.box('#7d6a35', x + Math.sign(x) * r * 0.62, y + r * 0.2, z + r * 0.3, r * 0.62, r * 0.62, r * 0.62)
  m.surface = was
}

/** A hunter's head on a neck's stump: long, low, its lip lifted by whoever stuffed it. */
function headSmall(m: Cut, seed: number): void {
  const c = hide[seed % 4]!
  shield(m, 0.62, 0.8)
  m.beam(c, [0, -0.12, 0.1], [0, 0.1, 0.52], 0.24, 0.3)
  m.at([0, 0.16, 0.6], 0, () => {
    m.box(c, 0, 0.03, 0.02, 0.25, 0.24, 0.34)
    m.box(c, 0, 0, 0.32, 0.17, 0.15, 0.36)
    m.box('#2c3429', 0, 0.1, 0.24, 0.08, 0.06, 0.5)
    m.at([0, -0.07, 0.06], 0, () => m.box(c, 0, -0.02, 0.24, 0.15, 0.06, 0.52), 1, 0, 0.24)
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
      m.tri('#d8cfae', [s * 0.075, -0.06, 0.2 + k * 0.06], [s * 0.075, -0.06, 0.235 + k * 0.06], [s * 0.078, -0.125, 0.22 + k * 0.06])
      m.tri('#d8cfae', [s * 0.07, -0.13 - k * 0.012, 0.22 + k * 0.06], [s * 0.07, -0.13 - k * 0.012, 0.25 + k * 0.06], [s * 0.07, -0.08 - k * 0.012, 0.235 + k * 0.06])
    }
    for (const s of [-1, 1]) glassEye(m, s * 0.13, 0.07, 0.1)
  }, 1.25)
}
/** A three-horned one's, its frill as wide as a door. */
function headBig(m: Cut, seed: number): void {
  const c = hide[(seed + 1) % 4]!
  shield(m, 1.2, 1.3)
  for (let i = 0; i < 9; i++) {
    const a = -1.9 + (i * 3.8) / 8
    const p = (r: number, z: number): V => [Math.sin(a) * r, Math.cos(a) * r + 0.1, z]
    const b = -1.9 + ((i + 1) * 3.8) / 8
    const q = (r: number, z: number): V => [Math.sin(b) * r, Math.cos(b) * r + 0.1, z]
    if (i < 8) { m.quad(i % 2 ? c : '#3c4638', p(0.2, 0.42), q(0.2, 0.42), q(0.86, 0.2), p(0.86, 0.2)); m.quad(c, q(0.2, 0.36), p(0.2, 0.36), p(0.86, 0.14), q(0.86, 0.14)) }
    m.tri(bone, p(0.82, 0.2), [Math.sin(a + 0.1) * 0.82, Math.cos(a + 0.1) * 0.82 + 0.1, 0.2], [Math.sin(a + 0.05) * 1, Math.cos(a + 0.05) * 1 + 0.1, 0.22])
  }
  m.box(c, 0, -0.06, 0.56, 0.5, 0.52, 0.5)
  m.box(c, 0, -0.18, 0.9, 0.32, 0.34, 0.4)
  m.box('#2b2a20', 0, -0.26, 1.12, 0.2, 0.26, 0.16)
  for (const s of [-1, 1]) { m.beam(bone, [s * 0.18, 0.2, 0.66], [s * 0.26, 0.56, 1.02], 0.1); m.beam(bone, [s * 0.26, 0.56, 1.02], [s * 0.25, 0.74, 1.36], 0.06); glassEye(m, s * 0.26, 0.04, 0.72, 0.06) }
  m.beam(bone, [0, 0.02, 1], [0, 0.22, 1.16], 0.08)
}
/** A runner's, its long neck bent out of its shield. */
function headHorns(m: Cut, seed: number): void {
  const c = hide[(seed + 2) % 4]!
  shield(m, 0.56, 0.9)
  const neck: V[] = [[0, -0.3, 0.1], [0, -0.1, 0.36], [0, 0.22, 0.46], [0, 0.5, 0.5]]
  for (let i = 0; i + 1 < neck.length; i++) m.beam(c, neck[i]!, neck[i + 1]!, 0.2 - i * 0.03)
  m.box(c, 0, 0.58, 0.58, 0.18, 0.18, 0.26)
  m.box('#23261f', 0, 0.55, 0.8, 0.12, 0.09, 0.26)
  for (const s of [-1, 1]) glassEye(m, s * 0.09, 0.62, 0.62)
}

const wheel = (m: Cut, x: number, y: number, z: number, r = 0.4, w = 0.26): void => m.at([x, y, z], 0, () => m.lathe('#14181a', [[-w / 2, r * 0.86, r * 0.86], [-w / 2 + 0.05, r, r], [w / 2 - 0.05, r, r], [w / 2, r * 0.86, r * 0.86]], 10), 1, PI / 2)

/** The park's jeep, a gun rail over its open cab, its nose to +z. */
function jeep(m: Cut, seed: number): void {
  const c = ['#7a3426', '#6d5a2a', '#2e4c50'][seed % 3]!
  for (const s of [-1, 1]) for (const z of [-1.42, 1.5]) wheel(m, s * 0.84, 0.4, z)
  m.box('#1d2426', 0, 0.42, 0, 1.4, 0.2, 4.2)
  m.box(c, 0, 0.76, -0.5, 1.7, 0.5, 3)
  m.box(c, 0, 0.84, 1.42, 1.5, 0.5, 1.36)
  m.box('#a98d45', 0, 0.98, 0, 1.74, 0.09, 4.3)
  m.box('#14181a', 0, 0.8, 2.12, 1.3, 0.4, 0.06)
  for (let k = -2; k <= 2; k++) m.box('#93a5a3', k * 0.22, 0.8, 2.16, 0.07, 0.34, 0.04)
  m.box('#1d2426', 0, 0.5, 2.24, 1.84, 0.18, 0.16)
  for (const s of [-1, 1]) { m.box('#c9c4a8', s * 0.6, 0.86, 2.15, 0.26, 0.24, 0.05); m.beam('#1d2426', [s * 0.72, 1.06, 0.72], [s * 0.7, 1.72, 0.44], 0.07); m.beam('#1d2426', [s * 0.72, 1, -1.5], [s * 0.72, 1.86, -1.5], 0.07); m.beam('#1d2426', [s * 0.7, 1.72, 0.44], [s * 0.72, 1.86, -1.5], 0.06); m.box('#241c14', s * 0.4, 1.12, -0.3, 0.56, 0.5, 0.5) }
  m.quad('#5d8f8c', [-0.5, 1.1, 0.72], [-0.36, 1.1, 0.72], [0.1, 1.68, 0.5], [-0.06, 1.68, 0.5])
  m.box('#1d2426', 0, 1.86, -1.5, 1.5, 0.07, 0.07)
  m.box('#241c14', 0, 1.1, -1.4, 1.4, 0.4, 0.5)
}

const HANG = '#241d17'
export const HEART_PROPS: Pick<Readonly<Record<PropName, (m: Cut, seed: number) => void>>, 'jeep' | 'jeepUp' | 'pump' | 'saddle' | 'saddleBig' | 'sofa' | 'porter' | 'seats' | 'wardrobe' | 'bath' | 'gunRack' | 'carcass' | 'lounger' | 'palm' | 'mounting' | 'wheels' | 'chandelier' | 'grille' | 'stove' | 'antlerTree' | 'longTable'> = {
  jeep,
  jeepUp(m, seed) {
    m.at([0, 1.2, 0], 0, () => jeep(m, seed))
    for (const s of [-1, 1]) {
      m.box('#a87a20', s * 1.5, 1.7, 0, 0.3, 3.4, 0.36)
      m.box('#1d2426', s * 1.5, 0.05, 0, 0.7, 0.1, 1)
      for (const z of [-0.9, 0.9]) m.beam('#a87a20', [s * 1.4, 1.34, 0], [s * 0.6, 1.4, z], 0.12)
    }
  },
  pump(m) {
    m.lathe('#8d3024', [[0, 0.42, 0.42], [0.2, 0.34, 0.34], [1.5, 0.34, 0.34], [1.7, 0.42, 0.42]], 8)
    m.box('#d6cba4', 0, 1.1, 0.34, 0.44, 0.36, 0.05)
    m.lathe('#b8a24e', [[1.68, 0.2, 0.2], [1.94, 0.3, 0.3], [2.1, 0.12, 0.12]], 8)
    m.beam('#14181a', [0.3, 1.3, 0.1], [0.62, 0.5, 0.3], 0.06)
    m.beam('#14181a', [0.62, 0.5, 0.3], [0.4, 0.1, 0.5], 0.06)
  },
  saddle(m) {
    m.box(wood, 0, 0.5, 0, 0.8, 1, 0.12)
    m.box('#5a2f22', 0, 1.02, 0, 0.8, 0.2, 0.6)
  },
  saddleBig(m, seed) {
    // On its trestle: a bench for three over a beast's back, its flaps to the knee, its girths trailing.
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) m.beam(dark, [s * 0.62, 0, z * 1.15], [s * 0.2, 1.1, z], 0.1)
    m.box(wood, 0, 1.1, 0, 0.34, 0.16, 1.6)
    for (const s of [-1, 1]) {
      m.at([s * 0.46, 1.06, 0], 0, () => m.box(seed % 2 ? '#5c2c20' : '#26444a', 0, 0, 0, 0.1, 0.96, 1.36), 1, s * 0.42)
      m.box('#a98d45', s * 0.6, 0.72, 0, 0.05, 0.07, 1.4)
      m.beam('#1b1510', [s * 0.62, 0.66, 0.5], [s * 0.7, 0.03, 0.64], 0.07)
      m.box(steel, s * 0.66, 0.42, -0.2, 0.06, 0.24, 0.26)
    }
    m.box('#4a2419', 0, 1.36, 0, 0.72, 0.2, 1.5)
    for (const z of [-0.62, 0, 0.62]) m.box('#6b3a26', 0, 1.56, z, 0.78, 0.36, 0.12)
    m.box('#a98d45', 0, 1.74, 0.62, 0.3, 0.08, 0.14)
  },
  sofa(m, seed) {
    const c = ['#4b2630', '#2c4644', '#4d3b26'][seed % 3]!
    m.box(c, 0, 0.3, 0.1, 2.2, 0.36, 0.84)
    m.box(c, 0, 0.72, -0.34, 2.24, 0.96, 0.26)
    m.box('#1b1510', 0, 1.18, -0.34, 2.3, 0.07, 0.32)
    for (const s of [-1, 1]) { m.box(c, s * 1.06, 0.5, 0.1, 0.22, 0.6, 0.9); m.box('#6d6a52', s * 0.5, 0.52, 0.12, 0.86, 0.12, 0.7) }
  },
  porter(m, seed) {
    for (const x of [-0.42, 0.42]) for (const z of [-0.26, 0.26]) m.box('#14181a', x, 0.08, z, 0.1, 0.16, 0.06)
    m.box('#8a743a', 0, 0.2, 0, 1.24, 0.08, 0.76)
    m.box('#4b2630', 0, 0.25, 0, 1.14, 0.03, 0.66)
    for (const s of [-1, 1]) for (const z of [-0.32, 0.32]) m.beam('#a98d45', [s * 0.58, 0.2, z], [s * 0.5, 1.6, z * 0.5], 0.045)
    m.beam('#a98d45', [-0.5, 1.6, 0], [0.5, 1.6, 0], 0.05)
    for (let k = 0; k < 3; k++) m.at([(k % 2 ? 0.08 : -0.06), 0.26 + k * 0.33, 0], 0.1 * (k - 1), () => suitcase(m, 0.94, 0.31, 0.56, seed + k * 5))
  },
  seats(m, seed) {
    for (const z of [-0.26, 0.26]) {
      const back = (seed + (z > 0 ? 1 : 0)) % 4 === 0
      m.box('#2c4644', 0.14, 0.4, z, 0.5, 0.14, 0.46)
      m.at([-0.12, 0.44, z], 0, () => { m.box('#2c4644', 0, 0.36, 0, 0.13, 0.72, 0.46); m.box('#9aa394', 0.02, 0.66, 0, 0.12, 0.18, 0.36) }, 1, back ? -0.8 : 0.1)
      m.box('#1d2426', 0.1, 0.18, z, 0.3, 0.36, 0.08)
    }
    m.box('#8c9a98', 0.06, 0.6, 0, 0.44, 0.06, 0.07)
  },
  wardrobe(m, seed) {
    m.box('#3f2a1c', 0, 1.05, 0, 1.1, 2.1, 0.66)
    m.box('#5a3d28', 0, 2.06, 0, 1.2, 0.12, 0.74)
    const open = seed % 3 === 0
    if (open) {
      m.box('#0c0a08', 0, 1.02, 0.31, 0.96, 1.8, 0.05)
      m.at([-0.5, 1.02, 0.34], -1.1, () => m.box('#5a3d28', 0.24, 0, 0, 0.48, 1.8, 0.05))
      for (let k = 0; k < 4; k++) m.box(['#5e2f2a', '#6d6a52', '#2c4644', '#1b1510'][k]!, -0.3 + k * 0.2, 1.3, 0.3, 0.12, 0.9, 0.1)
    } else for (const s of [-1, 1]) { m.box('#5a3d28', s * 0.26, 1.02, 0.34, 0.48, 1.84, 0.04); m.box('#a98d45', s * 0.06, 1.04, 0.37, 0.04, 0.14, 0.03) }
  },
  bath(m) {
    m.box('#a6ab9b', 0, 0.3, 0, 1.4, 0.6, 0.76)
    m.box('#0b1517', 0, 0.585, 0, 1.2, 0.04, 0.58)
  },
  gunRack(m, seed) {
    m.box('#3f2a1c', 0, 0.12, 0, 2.3, 0.24, 0.56)
    m.box('#3f2a1c', 0, 0.9, -0.2, 2.3, 1.6, 0.08)
    for (const y of [0.62, 1.34]) m.box('#5a3d28', 0, y, 0.02, 2.3, 0.08, 0.12)
    for (let i = 0; i < 9; i++) {
      if ((i * 5 + seed) % 7 < 3) continue
      const x = -1 + i * 0.25
      m.box('#4a2c1a', x, 0.42, 0.1, 0.07, 0.42, 0.12)
      m.box('#1a2022', x, 1.06, 0.06, 0.04, 0.96, 0.05)
    }
    m.box('#a98d45', 0, 1.66, -0.14, 0.5, 0.1, 0.04)
  },
  carcass(m, seed) {
    // Hung by the feet, opened, its neck and its long tail hanging: half as large again as whoever goes by.
    const c = ['#5f4a3c', '#54423a', '#6a4d3e'][seed % 3]!
    m.beam('#8c9a98', [0, 2.5, 0], [0, 3.1, 0], 0.03)
    for (const s of [-1, 1]) { m.beam(c, [s * 0.05, 2.5, 0], [s * 0.2, 1.8, 0.04], 0.11); m.beam(c, [s * 0.14, 1, 0.12], [s * 0.24, 0.66, 0.2], 0.07) }
    m.lathe(c, [[0.86, 0.16, 0.15], [1.16, 0.3, 0.26], [1.56, 0.36, 0.3], [1.92, 0.24, 0.2]], 8)
    m.box('#5d1712', 0, 1.42, 0.27, 0.2, 0.86, 0.06)
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) m.beam('#b9ad8c', [s * 0.1, 1.2 + k * 0.15, 0.29], [s * 0.2, 1.16 + k * 0.15, 0.24], 0.03)
    m.beam(c, [0, 0.9, 0], [0.05, 0.5, 0.06], 0.14)
    m.beam(c, [0.05, 0.5, 0.06], [0.1, 0.36, 0.16], 0.12)
    m.beam(c, [0, 1.9, -0.1], [-0.1, 1.2, -0.3], 0.1)
    m.beam(c, [-0.1, 1.2, -0.3], [-0.14, 0.6, -0.34], 0.06)
  },
  lounger(m, seed) {
    const tipped = seed % 3 === 0
    m.at([0, tipped ? 0.3 : 0, 0], 0, () => {
      m.box('#9aa394', -0.2, 0.3, 0, 1.2, 0.07, 0.6)
      m.at([0.4, 0.32, 0], 0, () => m.box('#9aa394', 0.26, 0, 0, 0.6, 0.07, 0.6), 1, 0.7)
      for (const x of [-0.7, 0.3]) for (const z of [-0.26, 0.26]) m.box('#5d6a66', x, 0.15, z, 0.05, 0.3, 0.05)
      for (let k = 0; k < 3; k++) m.box('#8c3529', -0.6 + k * 0.36, 0.345, 0, 0.16, 0.02, 0.58)
    }, 1, 0, tipped ? 1.3 : 0)
  },
  palm(m, seed) {
    const lean = 0.5 + (seed % 3) * 0.3
    let last: V = [0, 0, 0]
    for (let i = 1; i <= 7; i++) {
      const t = i / 7
      const next: V = [lean * t * t, 7 * t, 0.3 * t * t]
      m.beam(i % 2 ? '#5d4c34' : '#4d3e2a', last, next, 0.4 - i * 0.026)
      last = next
    }
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * PI) / 9 + seed
      const r = 2.5 + (i % 3) * 0.4
      const [s, c] = [Math.sin(a), Math.cos(a)]
      const torn = (i + seed) % 4 === 0
      const mid: V = [last[0] + s * r * 0.5, 7.5, last[2] + c * r * 0.5]
      const tip: V = [last[0] + s * r, torn ? 4.8 : 6.2, last[2] + c * r]
      for (const e of [-1, 1]) { m.quad('#2f4a2c', last, [mid[0] + c * 0.36 * e, mid[1] - 0.16, mid[2] - s * 0.36 * e], tip, mid); m.quad('#24391f', mid, tip, [mid[0] + c * 0.36 * e, mid[1] - 0.17, mid[2] - s * 0.36 * e], last) }
    }
  },
  mounting(m) {
    for (let j = 0; j < 3; j++) m.box(wood, 0, 0.2 + j * 0.2, 0.26 - j * 0.26, 1.3, 0.4 + j * 0.4, 0.26)
  },
  wheels(m) {
    for (let k = 0; k < 4; k++) m.at([0.03 * ((k * 5) % 3) - 0.03, 0.17 + k * 0.32, 0.02 * (k % 2)], k, () => m.lathe((i) => (i % 2 ? '#14181a' : '#1f2628'), [[-0.14, 0.44, 0.44], [-0.08, 0.55, 0.55], [0.08, 0.55, 0.55], [0.14, 0.44, 0.44]], 12))
  },
  chandelier(m, seed) {
    // A ring of horns and lamps, on its side where it fell, its chain across the floor.
    m.at([0, 0.24, 0], 0, () => {
      for (let i = 0; i < 10; i++) {
        const [a, b] = [(i * 2 * PI) / 10, ((i + 1) * 2 * PI) / 10]
        m.beam('#6d5a34', [Math.sin(a) * 1.1, 0.1, Math.cos(a) * 1.1], [Math.sin(b) * 1.1, 0.1, Math.cos(b) * 1.1], 0.1)
        m.beam(bone, [Math.sin(a) * 1.1, 0.1, Math.cos(a) * 1.1], [Math.sin(a) * 1.36, 0.44, Math.cos(a) * 1.36], 0.06)
        const was = m.surface
        const lit = (i * 3 + seed) % 4 === 0
        if (lit && m.night) m.surface = tile.lit
        m.box(lit ? '#ffe2a0' : '#6c7468', Math.sin(a) * 1.1, 0.24, Math.cos(a) * 1.1, 0.11, 0.18, 0.11)
        m.surface = was
      }
      m.beam('#6d5a34', [-1.1, 0.1, 0], [1.1, 0.1, 0], 0.07)
      m.beam('#6d5a34', [0, 0.1, -1.1], [0, 0.1, 1.1], 0.07)
    }, 1, 0.16, 0.1)
    let last: V = [0, 0.5, 0]
    for (let i = 1; i < 12; i++) { const next: V = [i * 0.24, Math.max(0.05, 0.5 - i * 0.11), 0.3 * Math.sin(i * 0.9)]; m.beam('#2a2a22', last, next, 0.05); last = next }
  },
  grille(m) {
    // Its slats, its bars before them, and the bent lip it stopped on.
    for (let y = 0.1; y < 3.05; y += 0.24) m.box('#4d6063', 0, y, 0, 5, 0.2, 0.1)
    for (let x = -2.4; x <= 2.41; x += 0.6) m.box('#8a743a', x, 1.55, 0.1, 0.1, 3.1, 0.08)
    m.at([0, 0.02, 0], 0, () => m.box('#14181a', 0, 0, 0.02, 5, 0.1, 0.24), 1, 0.012)
  },
  stove(m) {
    m.lathe('#1b2022', [[0.12, 0.3, 0.3], [0.2, 0.4, 0.4], [0.94, 0.38, 0.38], [1.1, 0.2, 0.2]], 8)
    m.post('#23292b', 0, 2.2, -0.1, 0.09, 2.2, 0.09, 6)
    for (const a of [0.6, 2.6, 4.6]) m.beam('#1b2022', [Math.sin(a) * 0.3, 0.16, Math.cos(a) * 0.3], [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], 0.07)
    const was = m.surface
    if (m.night) m.surface = tile.stop
    for (let k = -1; k <= 1; k++) m.box('#ed4034', k * 0.09, 0.5, 0.39, 0.04, 0.16, 0.02)
    m.surface = was
  },
  antlerTree(m, seed) {
    m.lathe(dark, [[0, 0.3, 0.3], [0.1, 0.24, 0.24]], 8)
    m.post(dark, 0, 1, 0, 0.06, 1.9, 0.05, 6)
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + seed
      m.beam(bone, [0, 1.4 + (k % 3) * 0.2, 0], [Math.sin(a) * 0.4, 1.7 + (k % 3) * 0.16, Math.cos(a) * 0.4], 0.05)
      m.beam(bone, [Math.sin(a) * 0.4, 1.7 + (k % 3) * 0.16, Math.cos(a) * 0.4], [Math.sin(a) * 0.44, 2 + (k % 3) * 0.1, Math.cos(a) * 0.36], 0.03)
    }
    // A coat, and a hat on it: at the edge of sight it is somebody.
    if (seed % 2 === 0) { m.box(HANG, 0, 1.12, 0.16, 0.46, 1, 0.2); m.lathe('#3f3322', [[1.86, 0.3, 0.3], [1.9, 0.18, 0.18], [2.02, 0.15, 0.15]], 8) }
  },
  longTable(m, seed) {
    m.box('#4d3423', 0, 0.76, 0, 5.2, 0.12, 1)
    for (const s of [-1, 1]) m.box(dark, s * 2, 0.35, 0, 0.16, 0.7, 0.8)
    m.box(dark, 0, 0.24, 0, 4, 0.1, 0.12)
    for (let i = 0; i < 9; i++) {
      const [x, z] = [-2.2 + i * 0.55, i % 2 ? 0.28 : -0.28]
      if ((i + seed) % 4 === 0) continue
      m.lathe('#8f8f7c', [[0.82, 0.13, 0.13], [0.84, 0.16, 0.16]], 8, true)
      m.at([x, 0.82, z], 0, () => m.lathe('#8f8f7c', [[0, 0.1, 0.1], [0.03, 0.16, 0.16]], 8))
    }
    m.at([-0.6, 0.86, 0.05], 0.3, () => { m.lathe('#a98d45', [[0, 0.1, 0.1], [0.2, 0.05, 0.05], [0.24, 0.12, 0.12]], 6) })
    for (const s of [-1, 1]) m.at([s * 0.8, s > 0 ? 0.22 : 0, s * 1.1], 0.15 * s, () => { m.box(wood, 0, 0.44, 0, 2.2, 0.08, 0.3); for (const e of [-1, 1]) m.box(dark, e * 0.9, 0.22, 0, 0.08, 0.42, 0.26) }, 1, 0, s > 0 ? 1.4 : 0)
  },
}

export const HEART_DRESS: Pick<Readonly<Record<DressName, (m: Cut, seed: number, size: number) => void>>, 'headBig' | 'headSmall' | 'headHorns' | 'horns' | 'bridles' | 'harness' | 'number' | 'smear' | 'claws' | 'rug' | 'hides' | 'hotelSign' | 'gunSign' | 'treat' | 'halfDoor' | 'windsock' | 'planeTail' | 'planeNose' | 'propeller' | 'runwayLight' | 'keys' | 'liftFrame' | 'crockery' | 'strawHeap' | 'beam' | 'vane'> = {
  headBig, headSmall, headHorns,
  horns(m, _seed, size) {
    // The pair over a door, white against the sky: a skull between them.
    m.at([0, 0, 0], 0, () => {
      m.lathe(bone, [[-0.2, 0.18, 0.16], [0.3, 0.42, 0.3], [0.7, 0.3, 0.24], [0.9, 0.12, 0.1]], 8)
      for (const s of [-1, 1]) {
        m.box('#14100b', s * 0.18, 0.42, 0.26, 0.17, 0.2, 0.08)
        m.beam(bone, [s * 0.26, 0.6, 0.06], [s * 1, 1.05, 0.2], 0.2)
        m.beam(bone, [s * 1, 1.05, 0.2], [s * 1.35, 1.7, 0.34], 0.14)
        m.beam(bone, [s * 1.35, 1.7, 0.34], [s * 1.28, 2.3, 0.4], 0.07)
      }
    }, size)
  },
  bridles(m, seed) {
    // A rail of head straps, each hung as the head it fits would be: long faces of leather, nobody in them.
    m.box(dark, 0, 0.9, 0.04, 2.8, 0.09, 0.08)
    for (let i = 0; i < 4; i++) {
      const x = -1.05 + i * 0.7
      const l = 0.7 + ((i * 3 + seed) % 3) * 0.16
      const c = i % 2 ? '#3a2015' : '#4d2a1b'
      for (const s of [-1, 1]) { m.beam(c, [x + s * 0.05, 0.88, 0.1], [x + s * 0.2, 0.86 - l * 0.45, 0.16], 0.05); m.beam(c, [x + s * 0.2, 0.86 - l * 0.45, 0.16], [x + s * 0.11, 0.86 - l, 0.2], 0.05) }
      m.beam(c, [x - 0.2, 0.86 - l * 0.45, 0.17], [x + 0.2, 0.86 - l * 0.45, 0.17], 0.05)
      m.beam(c, [x - 0.12, 0.86 - l, 0.2], [x + 0.12, 0.86 - l, 0.2], 0.06)
      for (const s of [-1, 1]) m.box('#a98d45', x + s * 0.2, 0.86 - l * 0.45, 0.18, 0.08, 0.08, 0.04)
      m.beam(c, [x + 0.12, 0.86 - l, 0.2], [x + 0.24, -0.6, 0.16], 0.03)
    }
  },
  harness(m, seed) {
    m.box(steel, 0, 0.6, 0.06, 0.1, 0.1, 0.12)
    for (let k = 0; k < 3; k++) {
      let last: V = [-0.06, 0.56, 0.1]
      for (let i = 1; i <= 8; i++) { const t = i / 8; const next: V = [-0.06 + (0.3 + k * 0.12) * Math.sin(t * PI) * (k % 2 ? 1 : -1), 0.56 - (0.7 + k * 0.2) * Math.sin(t * PI * 0.5), 0.1 + 0.03 * k]; m.beam(k === 1 ? '#2a1a12' : '#4a2a1a', last, next, 0.05); last = next }
    }
    if (seed % 2 === 0) m.box('#a98d45', -0.1, -0.2, 0.14, 0.12, 0.12, 0.04)
  },
  number(m, seed) {
    m.box('#1f2b2c', 0, 0, 0, 0.42, 0.3, 0.05)
    m.box('#a98d45', 0, 0, 0.012, 0.38, 0.26, 0.05)
    const was = m.surface
    m.surface = m.night ? tile.leaflet : tile.enamel
    for (const s of [-1, 1]) lettering(m, String(((seed * 7) % 28) + 11), 0, 0, 0.04 * s, 0.28, 0.17, '#1a1712', 0.035)
    m.surface = was
  },
  smear(m, seed) {
    // What was dragged this way, and the way it went.
    const r = random(seed * 3 + 1)
    for (let k = 0; k < 5; k++) {
      const x = (k - 2) * 0.13 + (r() - 0.5) * 0.1
      const l = 0.8 + r() * 1.6
      m.quad(k % 2 ? '#3a0d0a' : '#4d120d', [x - 0.09, 0.064 + k * 0.001, l / 2], [x + 0.09, 0.064 + k * 0.001, l / 2], [x + 0.05 + (r() - 0.5) * 0.2, 0.064 + k * 0.001, -l / 2], [x - 0.05, 0.064 + k * 0.001, -l / 2])
    }
    for (let k = 0; k < 12; k++) { const [x, z, s] = [(r() - 0.5) * 1.6, (r() - 0.5) * 2.4, 0.03 + r() * 0.09]; m.disc('#4d120d', x, 0.07, z, s, s * 1.4, 6) }
  },
  claws(m, seed) {
    for (const [dx, dy] of [[0, 0], [0.7, -0.3]] as const) for (let k = 0; k < 3; k++) {
      const x = dx + (k - 1) * 0.12
      const l = 0.6 + ((k + seed) % 3) * 0.2
      m.tri('#cbb98d', [x, 0.9 + dy, 0.02], [x + 0.05, 0.9 + dy, 0.02], [x + 0.18, 0.9 + dy - l, 0.02])
    }
  },
  rug(m, seed, size) {
    // A hide laid out whole, its head left on.
    m.at([0, 0.07, 0], 0, () => {
      m.disc('#4d3b26', 0, 0, 0, 1.2, 0.8, 12, 0.2)
      for (const [x, z] of [[-1, -0.6], [-1, 0.6], [1, -0.6], [1, 0.6]] as const) m.quad('#443421', [x * 0.6, 0.004, z * 0.6 - 0.16], [x * 0.6, 0.004, z * 0.6 + 0.16], [x * 1.4, 0.004, z * 1.3 + 0.1], [x * 1.4, 0.004, z * 1.3 - 0.1])
      m.quad('#5a4630', [-0.9, 0.006, -0.12], [-0.9, 0.006, 0.12], [-2, 0.006, 0.03], [-2, 0.006, -0.03])
      if (seed % 2 === 0 || size > 1.5) m.at([1.3, 0.1, 0], PI / 2, () => { m.box('#4c5a45', 0, 0.04, 0.1, 0.3, 0.2, 0.5); for (const s of [-1, 1]) glassEye(m, s * 0.15, 0.1, 0.1) })
    }, size)
  },
  hides(m, seed) {
    // Its frame, lashed: the hide itself is a cloth of the plan.
    for (const y of [0.24, 2.4]) m.beam(dark, [-1.9, y, 0], [1.9, y, 0], 0.09)
    for (const s of [-1, 1]) { m.beam(dark, [s * 1.8, 0, 0.5], [s * 1.8, 2.5, 0], 0.08); m.beam(dark, [s * 1.8, 0, -0.5], [s * 1.8, 2.5, 0], 0.08) }
    for (let k = 0; k < 8; k++) { const x = -1.5 + k * 0.43; m.beam('#8b7a55', [x, 2.4, 0], [x + 0.08, 2.24, 0.06], 0.02) }
    m.at([0.5 - (seed % 3) * 0.5, 1.3, 0.1], 0, () => m.disc('#2f2016', 0, 0, 0.02, 0.01, 0.01, 6))
  },
  hotelSign(m) {
    m.box(ink, 0, 0.9, 0, 9, 1.8, 0.2)
    m.box('#1d4a50', 0, 0.9, 0.04, 8.7, 1.5, 0.2)
    const was = m.surface
    m.surface = m.night ? tile.leaflet : tile.enamel
    // One of its letters has gone.
    ;[...'HOTEL'].forEach((c, i) => { if (i !== 3) lettering(m, c, -3.2 + i * 1.6, 0.9, 0.16, 1.05, 1.05, '#e9dcae', 0.2) })
    m.surface = was
  },
  gunSign(m) {
    m.box(ink, 0, 0.5, 0, 4.4, 1.2, 0.18)
    m.box('#8d3024', 0, 0.5, 0.04, 4.1, 0.9, 0.18)
    for (const s of [-1, 1]) { m.beam('#d6cba4', [s * -1.2, 0.2, 0.16], [s * 1.2, 0.8, 0.16], 0.1); m.beam('#d6cba4', [s * -1.2, 0.2, 0.16], [s * -1.5, 0.06, 0.16], 0.17) }
  },
  treat(m) {
    // The day's own sign, a treat as long as a man, on its side since something sat on it.
    m.at([0, 0.9, 0], 0.3, () => {
      m.lathe('#8a5a34', [[-1.8, 0.5, 0.5], [-0.6, 1.1, 1.1], [0.6, 1.1, 1.1], [1.8, 0.5, 0.5]], 9)
      m.box('#b7ae8c', 0, 0, 1.05, 1.6, 0.6, 0.12)
      for (const [x, y] of [[-0.6, 0.9], [0.4, -0.7], [0.5, 1.1]] as const) m.box('#5f3a20', x, y, 0.95, 0.24, 0.24, 0.2)
    }, 1, 1.3)
    m.post('#3c4d50', 0, 0, 0, 0.12, 0.8, 0.12, 6)
  },
  halfDoor(m, _seed, size) {
    // Boards and a white cross brace, as the day had them; its bolt.
    m.at([0, 0, 0], 0, () => {
      m.box('#5d452b', 0, 0.68, 0, 1.8, 1.2, 0.09)
      for (const e of [-1, 1]) {
        for (const s of [-1, 1]) m.beam('#b9ad88', [-0.8 * s, 0.16, e * 0.07], [0.8 * s, 1.2, e * 0.07], 0.09, 0.03)
        for (const y of [0.13, 1.25]) m.box('#b9ad88', 0, y, e * 0.065, 1.8, 0.11, 0.03)
      }
      m.box('#1b2022', 0.8, 0.9, 0.09, 0.3, 0.07, 0.06)
    }, size)
  },
  windsock(m) {
    for (let k = 0; k < 5; k++) m.at([0.4 + k * 0.62, 6.7 - k * k * 0.14, 0], 0, () => m.lathe(k % 2 ? '#8c3529' : '#b7ae8c', [[-0.3, 0.36 - k * 0.05, 0.36 - k * 0.05], [0.3, 0.32 - k * 0.05, 0.32 - k * 0.05]], 8, false), 1, PI / 2 + k * 0.16)
    m.box('#1b2022', 0, 6.9, 0, 0.3, 0.3, 0.3)
  },
  planeTail(m) {
    // Boom, fin and tailplane over the ramp.
    m.quad('#b9c4bc', [2, 0.9, 0.12], [-4.6, 1.6, 0.12], [-4.6, 2, 0.12], [2, 1.5, 0.12]); m.box('#aab4ab', -1.2, 1.2, 0, 6.6, 0.5, 1)
    for (const z of [-0.13, 0.13]) { m.quad('#8c3529', [-2.2, 1.6, z], [-5.2, 1.7, z], [-5.8, 5, z], [-4, 5, z]); m.quad('#8c3529', [-4, 5, z], [-5.8, 5, z], [-5.2, 1.7, z], [-2.2, 1.6, z]) }
    m.box('#8c3529', -4.5, 5, 0, 1.9, 0.12, 0.3)
    m.box('#aab4ab', -4.8, 4.9, 0, 1.5, 0.14, 7)
    for (const s of [-1, 1]) m.quad('#93a09a', [2, 0.8, s * 2], [-1.6, 1.2, s * 0.6], [-1.6, 1.5, s * 0.6], [2, 0.86, s * 2])
  },
  planeNose(m) {
    for (const s of [-1, 1]) m.quad('#b9c4bc', [0, 0, s * 2], [2.2, 0.2, s * 0.9], [2.2, 0.8, s * 0.9], [0, 1.1, s * 2])
    m.quad('#b9c4bc', [0, 1.1, 2], [2.2, 0.8, 0.9], [2.2, 0.8, -0.9], [0, 1.1, -2]); m.quad('#8c9a98', [0, 0, -2], [2.2, 0.2, -0.9], [2.2, 0.2, 0.9], [0, 0, 2])
    m.box('#1d2426', 2.3, 0.5, 0, 0.3, 0.7, 1.8)
    m.beam('#1d2426', [1.4, 0.1, 0], [1.4, -1.1, 0], 0.14); m.at([1.4, -1.16, 0], PI / 2, () => m.lathe('#14181a', [[-0.12, 0.34, 0.34], [0.12, 0.34, 0.34]], 9), 1, PI / 2)
    for (const z of [-1.6, 1.6]) m.at([-5, -1.1, z], PI / 2, () => m.lathe('#14181a', [[-0.16, 0.44, 0.44], [0.16, 0.44, 0.44]], 9), 1, PI / 2)
  },
  propeller(m, seed) {
    m.lathe('#1d2426', [[-0.2, 0.2, 0.2], [0.2, 0.2, 0.2]], 8)
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + seed * 0.4; m.beam('#2a3335', [0, 0, 0.1], [Math.sin(a) * 1.7, Math.cos(a) * 1.7, 0.1], 0.2, 0.05) }
  },
  runwayLight(m) {
    m.lathe('#3c4d50', [[0, 0.16, 0.16], [0.24, 0.1, 0.1]], 8)
    m.box('#5d8f8c', 0, 0.3, 0, 0.14, 0.14, 0.14)
  },
  keys(m, seed) {
    // The board behind the desk: a hook a room, and most of the keys never came back.
    m.box('#3a2317', 0, 0.5, 0, 6.4, 1.2, 0.08)
    for (let i = 0; i < 14; i++) for (let k = 0; k < 3; k++) {
      m.box('#a98d45', -2.95 + i * 0.454, 0.88 - k * 0.36, 0.06, 0.04, 0.05, 0.05)
      if ((i * 5 + k * 7 + seed) % 6 === 0) m.box('#b9ad88', -2.95 + i * 0.454, 0.74 - k * 0.36, 0.07, 0.07, 0.17, 0.03)
    }
  },
  crockery(m, seed) {
    // 555 (playtest day-6): a hatch five metres wide was taken for a doorway in the dark. What stands on it at both ends, and the slips over it, say that it is a counter; its middle is bare, and worn pale.
    const rng = random(seed + 3), china = '#fff5d5'
    m.box('#c9bf9a', 0, 0.012, 0.27, 4.9, 0.03, 0.08)
    m.box('#c9bf9a', 0, 0.012, -0.27, 4.9, 0.03, 0.08)
    m.box('#e4dab2', -0.1, 0.012, 0, 1.7, 0.02, 0.44)
    for (const [x, z, n] of [[-2.1, 0.06, 7], [-1.72, -0.1, 4], [1.5, 0.08, 9], [1.92, -0.06, 5]] as const) for (let k = 0; k < n; k++) m.at([x + (rng() - 0.5) * 0.03, 0.03 + k * 0.034, z + (rng() - 0.5) * 0.03], 0, () => m.lathe(k % 2 ? china : '#d6cba4', [[0, 0.09, 0.09], [0.026, 0.155, 0.155]], 9))
    // One went over, and one is in pieces.
    m.at([-1.18, 0.05, 0.12], 0.7, () => m.lathe(china, [[0, 0.09, 0.09], [0.026, 0.155, 0.155]], 9))
    for (let k = 0; k < 4; k++) { const [x, z] = [1.02 + rng() * 0.26, (rng() - 0.5) * 0.34]; m.tri(china, [x, 0.03, z], [x + 0.13, 0.03, z + 0.05], [x + 0.04, 0.045, z + 0.14]) }
    for (const [x, z] of [[-1.42, 0.14], [-1.4, -0.16], [2.24, 0.12]] as const) m.at([x, 0.02, z], 0, () => m.lathe('#d6cba4', [[0, 0.034, 0.034], [0.09, 0.05, 0.05]], 7))
    // The bell for whoever was to fetch it.
    m.at([1.24, 0.02, 0.2], 0, () => m.lathe('#a98d45', [[0, 0.07, 0.07], [0.05, 0.055, 0.055], [0.075, 0.012, 0.012], [0.1, 0.012, 0.012]], 8))
    // The rail under its head, with the orders of that night on it: short, and none over the middle, or one hangs before his eyes as he goes through.
    m.box('#8a9a95', 0, 1.03, 0, 4.7, 0.05, 0.04)
    for (let k = 0; k < 11; k++) {
      const x = -2.15 + k * 0.43 + (rng() - 0.5) * 0.14, h = 0.1 + rng() * 0.06
      if (Math.abs(x) > 0.9) m.box(k % 3 === 0 ? '#ffdd99' : china, x, 1.01 - h / 2, 0.026, 0.1, h, 0.008)
    }
  },
  liftFrame(m) {
    for (const s of [-1, 1]) m.box('#a98d45', s * 1.06, 1.2, 0.02, 0.18, 2.4, 0.3)
    m.box('#a98d45', 0, 2.46, 0.02, 2.3, 0.2, 0.3)
    m.box('#1b2022', 0, 2.72, 0.06, 0.9, 0.28, 0.1)
    const was = m.surface
    if (m.night) m.surface = tile.stop
    m.box('#ed4034', 0.1, 2.72, 0.12, 0.13, 0.13, 0.02)
    m.surface = was
    m.box('#1b2022', 1.42, 1.2, 0.05, 0.16, 0.3, 0.05)
  },
  strawHeap(m, seed, size) {
    const r = random(seed + 13)
    m.at([0, 0.05, 0], 0, () => {
      m.lathe('#7d6636', [[0, 1.7, 1.2], [0.16, 1.2, 0.8], [0.3, 0.4, 0.3]], 9)
      for (let i = 0; i < 40; i++) { const [a, d, l] = [r() * 6.28, r() * 1.8, 0.3 + r() * 0.4]; const [x, z] = [Math.sin(a) * d, Math.cos(a) * d * 0.7]; const y = Math.max(0.03, 0.26 - d * 0.16); m.tri(straw[i % 4]!, [x, y, z], [x + l * Math.sin(a * 3), y + 0.06, z + l * Math.cos(a * 3)], [x + l * Math.sin(a * 3 + 0.2), y + 0.04, z + l * Math.cos(a * 3 + 0.2)]) }
    }, size)
  },
  vane(m) {
    // A louvred turret on the ridge, and on its rod a running lizard as long as a man that shows where the wind is.
    m.box('#4f261f', 0, 0.7, 0, 2.2, 1.6, 2.2)
    for (let y = 0.2; y < 1.4; y += 0.3) m.box('#c4b88f', 0, y, 0, 1.7, 0.08, 2.26)
    for (const s of [-1, 1]) m.quad('#3a5154', [s * 1.5, 1.45, -1.5], [s * 1.5, 1.45, 1.5], [0, 2.7, 0], [0, 2.7, 0])
    for (const s of [-1, 1]) m.quad('#3a5154', [-1.5, 1.45, s * 1.5], [1.5, 1.45, s * 1.5], [0, 2.7, 0], [0, 2.7, 0])
    m.post('#1b2022', 0, 3.4, 0, 0.06, 1.8, 0.05, 5)
    m.at([0, 4, 0], 0.5, () => {
      m.box('#1b2022', 0, 0.3, 0, 1, 0.42, 0.08)
      m.beam('#1b2022', [-0.4, 0.36, 0], [-1.7, 0.62, 0], 0.16, 0.06)
      m.beam('#1b2022', [0.4, 0.36, 0], [0.85, 0.86, 0], 0.18, 0.06)
      m.box('#1b2022', 1.06, 0.9, 0, 0.6, 0.2, 0.08)
      for (const [x, k] of [[-0.1, -0.5], [0.2, 0.45]] as const) { m.beam('#1b2022', [x, 0.2, 0], [x + k, -0.14, 0], 0.13, 0.06); m.beam('#1b2022', [x + k, -0.14, 0], [x + k * 0.5, -0.46, 0], 0.08, 0.06) }
    })
  },
  beam(m) {
    // A tie beam from eave to eave and its two braces to the ridge.
    m.box(dark, 0, 0, 0, 30, 0.32, 0.26)
    for (const s of [-1, 1]) { m.beam(dark, [s * 6, 0.1, 0], [s * 1.2, 4.6, 0], 0.2); m.beam(dark, [s * 14.4, 0, 0], [s * 8, 2.6, 0], 0.18) }
    m.box(dark, 0, 2.4, 0, 0.26, 4.8, 0.26)
  },
}
void clump
