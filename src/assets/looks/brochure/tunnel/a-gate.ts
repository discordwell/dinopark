import { cream, gold, ink, mint, paper, sea, tile, type Cut, type V } from '../ink.ts'
import type { TunnelHand } from './seam.ts'
import { sides } from './a-vault.ts'

// A segment of an ellipse, fluted like the shell of a scallop. Each ray
// begins at the same little half sun and ends in a bead under the arch.
function fan(m: Cut, iron: string, trim: string) {
  const n = 12
  const arc = (i: number, r: number, y: number, h: number, z: number): V => {
    const a = (i / n - 0.5) * Math.PI
    return [r * Math.sin(a), y + h * Math.cos(a), z]
  }
  const brow = (i: number, z: number) => arc(i, 5.85, 7.74, 4.48, z)
  const lip = (i: number, z: number) => arc(i, 5.35, 8, 3.57, z)
  const door = (i: number, z: number) => arc(i, 4.5, 8, 0.76, z)
  const sun = (i: number, z: number) => arc(i, 1.74, 8.73, 1.79, z)
  for (let j = 0; j < n; j++) {
    const k = j + 1
    m.quad(trim, brow(j, 2), brow(k, 2), brow(k, -2), brow(j, -2))
    m.quad(ink, door(j, 2), door(k, 2), door(k, -2), door(j, -2))
    for (const d of sides) {
      const z = d * 1.91
      m.quad(iron, brow(j, z), brow(k, z), lip(k, z), lip(j, z))
      m.quad(j % 2 ? '#1c9bb0' : sea, lip(j, z), lip(k, z), door(k, z), door(j, z))
      m.tri(j % 2 ? mint : '#36d1d7', lip(j + 0.09, z + d * 0.014), lip(k - 0.09, z + d * 0.014), [0, 8.26, z + d * 0.014])
      m.quad(ink, door(j, z), door(k, z), door(k, z).map((v, i) => i === 1 ? v + 0.34 : v) as V, door(j, z).map((v, i) => i === 1 ? v + 0.34 : v) as V)
      m.tri(gold, sun(j, d * 1.95), sun(k, d * 1.95), [0, 8.73, d * 1.95])
      m.tri(trim, arc(j, 1.39, 8.73, 1.43, d * 1.97), arc(k, 1.39, 8.73, 1.43, d * 1.97), [0, 8.73, d * 1.97])
    }
  }
}

function lantern(m: Cut, x: number, iron: string, trim: string) {
  const surface = m.surface
  const rings = (color: string, y: number, r: number, h: number, top: number) =>
    m.lathe(color, [[y, r, r, x], [y + h, top, top, x]], 6, false)
  rings(ink, 8.15, 0.68, 0.47, 0.9)
  if (m.night) m.surface = tile.lens
  rings(m.night ? '#d5a05e' : cream, 8.62, 0.9, 1.46, 1.13)
  m.surface = surface
  rings(iron, 10.08, 1.22, 0.19, 1.22)
  rings(trim, 10.27, 1.22, 1.12, 0.17)
  m.post(gold, x, 11.49, 0, 0.33, 0.53, 0.12, 5)
}

export const gate: TunnelHand['gate'] = (m, p, c) => {
  const iron = m.night ? '#586773' : c.frame, trim = m.night ? '#99744c' : c.trim
  const surface = m.surface, h = p.rise
  if (m.night) m.surface = tile.armour
  m.at(p.at, Math.atan2(-p.ahead[0], -p.ahead[2]), () => {
    for (const d of sides) {
      const x = 5.92 * d
      m.box(ink, x, 0.4, 0, 2.84, 0.8, 4)
      m.box(trim, x, 1.18, 0, 2.8, 0.76, 3.92)
      m.box(iron, x, 4.55 + h / 2, 0, 2.72, 6.1 + h, 3.76)
      for (const z of [-1.9, 1.9]) {
        m.panel(ink, x, 4.45 + h / 2, z, 1.52, 5.2 + h)
        m.panel(trim, x, 4.48 + h / 2, z * 1.018, 1.04, 4.92 + h)
        m.panel(paper, x - 0.31 * d, 4.48 + h / 2, z * 1.03, 0.18, 4.92 + h)
      }
      m.box(ink, x, 7.32 + h, 0, 2.8, 0.28, 3.9)
      m.box(trim, x, 7.83 + h, 0, 2.84, 0.77, 4)
      m.box(gold, x, 8.24 + h, 0, 2.95, 0.18, 4)
      m.at([0, h, 0], 0, () => lantern(m, x, iron, trim))
    }
    m.at([0, h, 0], 0, () => fan(m, iron, trim))
  })
  m.surface = surface
}
