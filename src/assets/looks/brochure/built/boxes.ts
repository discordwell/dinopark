/** Round eleven, the built world: the solid blocks of a plan, each filling its box as the rules have it (src/contract/houses.ts). */
import type { Part } from '../../../../contract/houses.ts'
import { gold, ink, paper, random, tile, type Cut, type V } from '../ink.ts'
import { heartBlock } from './hearts.ts'
import { ledgeBlock, netBlock } from './places.ts'
import { cream, deep, steel, teal } from './walls.ts'

type BoxPart = Extract<Part, { readonly k: 'box' }>
const LEAF = ['#2f6b34', '#3f8040', '#26562f', '#54913f', '#1f4a2b'] as const

/** Broad leaves thrown up from a point, filling a height and a radius. */
/** A cut leaf from its foot out: along its rib, how high and how broad it is at each joint. */
const RIB = [[0.02, 0, 0.35], [0.4, 0.84, 0.9], [0.76, 0.94, 0.8], [1, 0.62, 0.06]] as const

export function clump(m: Cut, x: number, y: number, z: number, r: number, h: number, seed: number, n = 12, foot = y): void {
  const rng = random(seed)
  // By night a player stands with his face in it: cut leaves, as the land's ferns have (2026-12-23, playtest one-1, 111: "the bushes look like cut stones").
  if (m.night) {
    const was = m.surface
    m.surface = tile.sedge
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng() * 0.6
      const [up, out] = ([[1, 0.6], [0.5, 1.15], [0.78, 1], [0.34, 0.9]] as const)[i % 4]!
      const [tall, wide] = [h * up * (0.85 + rng() * 0.25), r * out * (0.9 + rng() * 0.3)]
      const [sn, cs] = [Math.sin(a), Math.cos(a)]
      const broad = 0.09 + r * 0.16
      const at = (j: number, side: number): readonly [V, number, number] => {
        const [t, v, b] = RIB[j]!
        const by = side * broad * b
        return [[x + sn * wide * t + cs * by, y + v * tall - Math.abs(by) * 0.45, z + cs * wide * t - sn * by], t, side]
      }
      for (const side of [-1, 1]) for (let j = 0; j + 1 < RIB.length; j++) m.frond(LEAF[(i + seed + (side > 0 ? 2 : 0)) % LEAF.length]!, foot, [at(j, 0), at(j, side), at(j + 1, side), at(j + 1, 0)])
    }
    m.surface = was
    return
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.6
    const out = r * (0.6 + 0.5 * rng())
    const up = h * (0.55 + 0.45 * rng())
    const w = 0.09 + r * 0.15
    const [dx, dz] = [Math.sin(a), Math.cos(a)]
    const c = LEAF[(i + seed) % LEAF.length]!
    const mid = [x + dx * out * 0.5, y + up, z + dz * out * 0.5] as const
    const tip = [x + dx * out, y + up * 0.62, z + dz * out] as const
    m.tri(c, [x, y, z], [mid[0] - dz * w, mid[1], mid[2] + dx * w], [mid[0] + dz * w, mid[1] - 0.05, mid[2] - dx * w])
    m.tri(LEAF[(i + seed + 2) % LEAF.length]!, [mid[0] - dz * w, mid[1], mid[2] + dx * w], [...tip], [mid[0] + dz * w, mid[1] - 0.05, mid[2] - dx * w])
  }
}

export function block(m: Cut, p: BoxPart, seed: number): void {
  const w = p.max.x - p.min.x
  const d = p.max.z - p.min.z
  const h = p.to - p.from
  const [x, z] = [(p.min.x + p.max.x) / 2, (p.min.z + p.max.z) / 2]
  const y = p.from
  const alongX = w >= d
  const [run, deepIn] = alongX ? [w, d] : [d, w]
  /** Draws in a frame whose x runs along the box's long side. */
  const along = (draw: () => void) => m.at([x, y, z], alongX ? 0 : Math.PI / 2, draw)
  switch (p.skin) {
    case 'hay': case 'bed': case 'mattress': case 'cases': case 'trough': case 'cloth': case 'wing': case 'hearth': case 'pool':
      return heartBlock(m, p.skin, [p.min.x, p.min.z, p.max.x, p.max.z], y, h, along, run, deepIn, seed)
    case 'counter':
      return along(() => {
        m.box(ink, 0, 0.1, 0, run - 0.14, 0.2, deepIn - 0.14)
        m.box(teal, 0, (h - 0.1) / 2 + 0.06, 0, run - 0.04, h - 0.26, deepIn - 0.04)
        m.box(gold, 0, h - 0.17, 0, run, 0.09, deepIn)
        m.box(paper, 0, h - 0.05, 0, run + 0.08, 0.1, deepIn + 0.08)
        for (let s = -run / 2 + 0.7; s < run / 2 - 0.2; s += 1.1) for (const e of [-1, 1]) m.box(deep, s, h / 2, (e * deepIn) / 2, 0.08, h - 0.4, 0.05)
      })
    case 'planter':
      return along(() => {
        m.box('#8b8a74', 0, 0.36, 0, run, 0.72, deepIn)
        m.box('#a9a587', 0, 0.72, 0, run + 0.1, 0.12, deepIn + 0.1)
        m.box('#3b3122', 0, 0.76, 0, run - 0.16, 0.1, deepIn - 0.16)
        for (let s = -run / 2 + 0.9; s < run / 2; s += 1.8) m.box(teal, s, 0.36, 0, 0.5, 0.3, deepIn + 0.04)
        // By night a tuft to every 0.6 square metres, for its leaves are cut out one by one (far-faults 176).
        const n = Math.max(2, Math.round((run * deepIn) / (m.night ? 0.6 : 0.42)))
        const rng = random(seed + 11)
        for (let i = 0; i < n; i++) clump(m, (rng() - 0.5) * (run - 0.3), 0.72, (rng() - 0.5) * (deepIn - 0.3), 0.55, Math.max(0.35, h - 0.72) * (0.85 + rng() * 0.45), seed + i * 17, 9, y + 0.72)
      })
    case 'thicket': {
      // A long bank of it is fewer and fuller tufts: the runway's grass was two thirds of all that was drawn there.
      const full = w * d > 60 ? 1.6 : 1
      const n = Math.max(3, Math.round((w * d) / (0.9 * full * full)))
      const rng = random(seed + 5)
      for (let i = 0; i < n; i++) {
        const px = p.min.x + 0.3 + rng() * (w - 0.6)
        const pz = p.min.z + 0.3 + rng() * (d - 0.6)
        const tall = h * (0.62 + 0.42 * rng())
        m.beam('#4d4a2c', [px, y, pz], [px + (rng() - 0.5) * 0.5, y + tall * 0.8, pz + (rng() - 0.5) * 0.5], 0.08)
        clump(m, px, y + tall * 0.35, pz, 0.95 * full, tall * 0.62, seed + i * 7, 13)
        clump(m, px, y, pz, 0.85 * full, tall * 0.5, seed + i * 31, 10)
      }
      return
    }
    case 'plinth':
      return along(() => {
        m.box('#7c8172', 0, h / 2, 0, run, h, deepIn)
        m.box('#a9a587', 0, h - 0.06, 0, run + 0.12, 0.12, deepIn + 0.12)
      })
    case 'crates': {
      const nx = Math.max(1, Math.round(w / 1.15))
      const nz = Math.max(1, Math.round(d / 1.15))
      const ny = Math.max(1, Math.round(h / 0.65))
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let k = 0; k < ny; k++) {
        const [bw, bd, bh] = [w / nx, d / nz, h / ny]
        m.at([p.min.x + (i + 0.5) * bw, y + k * bh, p.min.z + (j + 0.5) * bd], 0.05 * (((i * 3 + j * 5 + k * 7 + seed) % 5) - 2), () => {
          m.box('#8a6b45', 0, bh / 2, 0, bw - 0.1, bh - 0.03, bd - 0.1)
          for (const s of [-1, 1]) {
            m.box('#5d452b', 0, bh / 2 + s * (bh / 2 - 0.08), 0, bw - 0.04, 0.1, bd - 0.04)
            m.box('#5d452b', s * (bw / 2 - 0.12), bh / 2, 0, 0.12, bh - 0.04, bd - 0.03)
          }
        })
      }
      return
    }
    case 'steel':
      return along(() => {
        m.box('#93a5a3', 0, h - 0.04, 0, run, 0.08, deepIn)
        m.box('#3c4d50', 0, h / 2, 0, run - 0.16, h - 0.14, deepIn - 0.16)
        for (let s = -run / 2 + 0.7; s < run / 2; s += 1.4) for (const e of [-1, 1]) {
          m.box(steel, s, h / 2, e * (deepIn / 2 - 0.05), 1.2, h - 0.3, 0.06)
          m.box(ink, s + 0.4, h * 0.62, e * (deepIn / 2), 0.24, 0.05, 0.05)
        }
      })
    case 'tank':
      return along(() => {
        m.box(ink, 0, 0.1, 0, run - 0.1, 0.2, deepIn - 0.1)
        m.box(deep, 0, 0.5, 0, run, 0.62, deepIn)
        m.box(gold, 0, 0.84, 0, run + 0.04, 0.08, deepIn + 0.04)
        m.box('#22383d', 0, h - 0.12, 0, run + 0.04, 0.24, deepIn + 0.04)
        // Behind the glass: a painted back down its middle, one in three still lit from its lid, and what grew against it, black.
        const was = m.surface
        const lit = seed % 3 === 0
        const [low, high] = [0.88, h - 0.24]
        const [foot, head] = lit ? ['#1f4a3c', '#3f8a69'] : ['#0b1c19', '#16342d']
        m.surface = m.night ? tile.lens : tile.enamel
        for (const e of [-1, 1]) {
          const z = e * 0.03
          m.wash(foot, head, [-run / 2 + 0.06, low, z], [run / 2 - 0.06, low, z], [run / 2 - 0.06, high, z], [-run / 2 + 0.06, high, z])
          m.quad(lit ? '#58a883' : '#1c4038', [-run / 2 + 0.06, high - 0.14, z + e * 0.01], [run / 2 - 0.06, high - 0.14, z + e * 0.01], [run / 2 - 0.06, high, z + e * 0.01], [-run / 2 + 0.06, high, z + e * 0.01])
        }
        m.surface = was
        const rng = random(seed * 13 + 7)
        const face = deepIn / 2 - 0.1
        for (let s = -run / 2 + 0.2; s < run / 2 - 0.1; s += 0.22) for (const e of [-1, 1]) {
          const lh = (high - low) * (0.2 + 0.62 * rng())
          const lean = (rng() - 0.5) * 0.34
          const z = e * (0.12 + rng() * (face - 0.14))
          m.tri('#081311', [s - 0.09, low, z], [s + 0.09, low, z], [s + lean, low + lh, z + e * 0.04])
          if (rng() > 0.6) m.tri('#081311', [s + lean * 0.4, low + lh * 0.45, z], [s + lean * 0.4 + 0.3, low + lh * 0.7, z], [s + lean * 0.5, low + lh * 0.62, z])
        }
        m.beam('#0d1a16', [-run * 0.34, low, 0.16], [run * 0.2, low + (high - low) * 0.5, -0.1], 0.1)
        const bays = Math.max(1, Math.round(run / 1.7))
        for (let i = 0; i <= bays; i++) for (const e of [-1, 1]) m.box('#c7d6c4', -run / 2 + (run * i) / bays, (low + high) / 2, e * (deepIn / 2 - 0.04), 0.1, high - low, 0.08)
        for (let i = 0; i < bays; i++) for (const e of [-1, 1]) {
          const cx = -run / 2 + (run * (i + 0.5)) / bays
          m.quad('#7fb3ab', [cx - 0.5, low + 0.08, e * face], [cx - 0.45, low + 0.08, e * face], [cx - 0.05, high - 0.06, e * face], [cx - 0.1, high - 0.06, e * face])
        }
      })
    case 'shelf':
      return along(() => {
        const levels = Math.max(2, Math.round(h / 0.52))
        for (const s of [-1, 0, 1]) m.box('#c9bf9a', s * (run / 2 - 0.05), h / 2, 0, 0.1, h, deepIn)
        m.box('#8b6c49', 0, h / 2, 0, run - 0.1, h - 0.05, 0.08)
        for (let k = 0; k <= levels; k++) m.box('#c9bf9a', 0, (h * k) / levels - (k === levels ? 0.04 : -0.04), 0, run, 0.07, deepIn)
        // What it sells: small bright things, some gone.
        for (let k = 0; k < levels; k++) for (let s = -run / 2 + 0.3; s < run / 2 - 0.15; s += 0.36) for (const e of [-1, 1]) {
          const r = (Math.round(s * 10) * 7 + k * 13 + (e > 0 ? 5 : 0) + seed) % 11
          if (r < 0 ? r > -4 : r < 4) continue
          const t = 0.2 + (Math.abs(r) % 4) * 0.055
          m.box(['#ad4a2e', teal, gold, '#58853c', '#d9cfa8'][Math.abs(r) % 5]!, s, (h * k) / levels + 0.08 + t / 2, e * (deepIn / 2 - 0.16), 0.24, t, 0.2)
        }
      })
    case 'container':
      return along(() => {
        const c = seed % 2 === 0 ? '#8a4730' : '#23606b'
        m.box(c, 0, h / 2, 0, run - 0.06, h - 0.1, deepIn - 0.06)
        for (let s = -run / 2 + 0.3; s < run / 2 - 0.1; s += 0.42) for (const e of [-1, 1]) m.box(seed % 2 === 0 ? '#6d3524' : '#184852', s, h / 2, e * (deepIn / 2 - 0.02), 0.16, h - 0.4, 0.06)
        for (const yy of [0.09, h - 0.09]) m.box(ink, 0, yy, 0, run, 0.18, deepIn)
        for (const s of [-1, 1]) for (const e of [-1, 1]) m.box(ink, s * (run / 2 - 0.07), h / 2, e * (deepIn / 2 - 0.07), 0.14, h, 0.14)
        for (const e of [-1, 1]) m.box(cream, -run / 2 + 1.1, h * 0.7, e * (deepIn / 2 + 0.015), 1.1, 0.34, 0.02)
      })
    case 'skip':
      return along(() => {
        m.box('#a87a20', 0, h / 2 + 0.05, 0, run, h - 0.1, deepIn)
        m.box(gold, 0, h - 0.06, 0, run + 0.12, 0.12, deepIn + 0.12)
        m.box('#241f14', 0, h - 0.03, 0, run - 0.2, 0.08, deepIn - 0.2)
        for (let s = -run / 2 + 0.4; s < run / 2; s += 0.8) for (const e of [-1, 1]) m.box('#7d5a16', s, h / 2, (e * deepIn) / 2, 0.12, h - 0.2, 0.08)
        m.at([run * 0.18, h, 0], 0.4, () => m.box('#6f5538', 0, 0.1, 0, 1.5, 0.1, 0.3), 1, 0.2)
        m.at([-run * 0.2, h, 0.1], -0.7, () => m.box('#93a5a3', 0, 0.14, 0, 0.9, 0.24, 0.5), 1, -0.15)
      })
    case 'net':
      return m.at([x, y, z], 0, () => netBlock(m, w, h, d, seed))
    case 'ledge':
      return m.at([x, y, z], 0, () => ledgeBlock(m, w, h, d, seed))
    case 'rock':
      return along(() => m.lathe('#6b6f60', [[0, run / 2, deepIn / 2], [h * 0.5, run * 0.44, deepIn * 0.46], [h, run * 0.24, deepIn * 0.22]], 8))
    case 'drum':
      return along(() => m.box(steel, 0, h / 2, 0, run, h, deepIn))
    case 'panel':
      // A ceiling come down: its panels hanging in a row, their frames bent.
      return along(() => {
        for (let s = -run / 2 + 0.35, i = 0; s < run / 2; s += 0.7, i++) m.at([s, h, 0], 0, () => {
          m.box(i % 2 === 0 ? '#93a196' : '#7e8c82', 0, -h / 2 - 0.02 * i, 0.05 * ((i % 3) - 1), 0.64, h - 0.08 * (i % 3), 0.09)
        }, 1, 0.05 * ((i % 3) - 1), 0.05 * (((i + 1) % 3) - 1))
        m.box(gold, 0, 0.08, 0, run, 0.12, 0.2)
      })
  }
}
