import { cream, gold, ink, mint, paper, sea, tile, type Cut, type V } from '../ink.ts'
import type { TunnelHand } from './seam.ts'
import { sides } from './a-vault.ts'

// The fanlight. Three concentric arcs so the rays fit against the sun
// without overlapping. Its bottom rail is also the lintel of the gate.
function fan(m: Cut, iron: string, trim: string) {
  const n = 12
  const arc = (i: number, r: number, h: number, z: number): V => {
    const a = (i / n - 0.5) * Math.PI
    return [r * Math.sin(a), 8.4 + h * Math.cos(a), z]
  }
  const brow = (i: number, z: number) => arc(i, 5.91, 4.05, z)
  const lip = (i: number, z: number) => arc(i, 5.28, 3.44, z)
  const sun = (i: number, z: number) => arc(i, 1.78, 1.84, z)
  const inner = (i: number, z: number) => arc(i, 1.46, 1.53, z)
  const edge = m.night ? '#221d1e' : ink
  m.box(edge, 0, 8.2, 0, 11.97, 0.4, 4)
  for (let j = 0; j < n; j++) {
    const k = j + 1
    m.quad(trim, brow(j, 2), brow(k, 2), brow(k, -2), brow(j, -2))
    for (const d of sides) {
      const z = d * 2
      m.quad(iron, brow(j, z), brow(k, z), lip(k, z), lip(j, z))
      m.quad(edge, lip(j, z), lip(k, z), lip(k, d * 1.81), lip(j, d * 1.81))
      const blue = m.night ? (j % 2 ? '#24393e' : '#445960') : (j % 2 ? mint : '#36d1d7')
      m.quad(blue, lip(j, d * 1.81), lip(k, d * 1.81), sun(k, d * 1.81), sun(j, d * 1.81))
      if (j) m.quad(edge, lip(j - 0.08, d * 1.85), lip(j + 0.08, d * 1.85), sun(j + 0.11, d * 1.85), sun(j - 0.11, d * 1.85))
      m.quad(gold, sun(j, d * 1.81), sun(k, d * 1.81), inner(k, z), inner(j, z))
      m.tri(trim, inner(j, z), inner(k, z), [0, 8.4, z])
    }
  }
}

function lantern(m: Cut, x: number, trim: string) {
  const surface = m.surface
  const rings = (color: string, y: number, r: number, h: number, top: number) =>
    m.lathe(color, [[y, r, r, x], [y + h, top, top, x]], 6, false)
  rings(ink, 8.22, 0.88, 0.57, 1.06)
  if (m.night) m.surface = tile.lens
  rings(m.night ? '#d5a05e' : cream, 8.79, 1.06, 1.71, 1.21)
  m.surface = surface
  rings(ink, 10.5, 1.34, 0.24, 1.34)
  rings(trim, 10.74, 1.34, 1.1, 0.24)
  m.post(gold, x, 12.09, 0, 0.39, 0.69, 0.11, 5)
}

export const gate: TunnelHand['gate'] = (m, p, c) => {
  const iron = m.night ? '#384751' : c.frame, trim = m.night ? '#805d38' : c.trim
  const surface = m.surface, h = p.rise
  if (m.night) m.surface = tile.armour
  m.at(p.at, Math.atan2(-p.ahead[0], -p.ahead[2]), () => {
    if (m.night) {
      m.box('#253537', 0, 0.08, 1, 9.24, 0.16, 2)
      m.box('#785d39', 0, 0.17, 1.79, 9.24, 0.04, 0.22)
    }
    for (const d of sides) {
      const x = 5.95 * d
      m.box(ink, x, 0.4, 0, 2.9, 0.8, 4)
      m.box(trim, x, 1.18, 0, 2.86, 0.76, 3.92)
      m.box(iron, x, 4.55 + h / 2, 0, 2.62, 6.1 + h, 3.76)
      for (const z of [-1.9, 1.9]) {
        m.panel(ink, x, 4.45 + h / 2, z, 1.52, 5.2 + h)
        m.panel(trim, x, 4.48 + h / 2, z * 1.018, 1.04, 4.92 + h)
        m.panel(m.night ? '#ae9375' : paper, x - 0.31 * d, 4.48 + h / 2, z * 1.03, 0.18, 4.92 + h)
      }
      m.at([x + d * 1.34, 4.45 + h / 2, 0], d * Math.PI / 2, () => {
        m.panel(ink, 0, 0, 0, 2.54, 5.16 + h)
        m.panel(trim, 0, 0, 0.04, 2.19, 4.81 + h)
        m.panel(iron, 0, 0, 0.07, 1.67, 4.81 + h)
        m.panel(gold, 0, 1.56 + h / 2, 0.09, 0.65, 0.65)
      })
      m.box(ink, x, 7.32 + h, 0, 2.8, 0.28, 3.9)
      m.box(trim, x, 7.79 + h, 0, 2.9, 0.7, 4)
      m.box(gold, x, 8.25 + h, 0, 3.04, 0.22, 4)
      m.at([0, h, 0], 0, () => lantern(m, x + d * 0.34, trim))
    }
    m.at([0, h, 0], 0, () => fan(m, iron, trim))
  })
  m.surface = surface
}
