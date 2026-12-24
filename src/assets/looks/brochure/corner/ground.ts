/** A corner's own paving and the earth beside it: each ground is laid its own way, in fields plain enough to be told from over the whole park. The roof, the lamp and the plants are the design model's (roof.ts, lamp.ts, plants.ts). */
import { tile, type Cut } from '../ink.ts'
import type { Stones } from './seam.ts'

const SNOW = '#ffffff', SNOW_SHADE = '#cfe4ef'

export function stone(m: Cut, s: Stones, x: number, z: number, w: number, l: number, roll: number): void {
  const c = s.inks[roll < 0.42 ? 0 : roll < 0.78 ? 1 : 2], flat_ = (col: string, y: number, hw: number, hl: number, ox = 0, oz = 0): void => m.quad(col, [x + ox - hw, y, z + oz + hl], [x + ox + hw, y, z + oz + hl], [x + ox + hw, y, z + oz - hl], [x + ox - hw, y, z + oz - hl])
  flat_(s.joint, -0.012, w / 2, l / 2)
  if (s.lies === 'turf') { const r = Math.min(w, l) * (0.4 + roll * 0.08); m.disc(c, x, 0, z, r * 1.08, r, 7, 0.1); return }
  if (s.lies === 'sand') { flat_(c, 0, w / 2, l / 2 - 0.06); if (roll > 0.86) m.disc('#fff0c8', x, 0.006, z, w * 0.6, l * 0.4, 7, 0.14); return }
  flat_(c, 0, w / 2 - 0.05, l / 2 - 0.05)
  if (s.lies === 'snow' && roll > 0.62) m.disc(SNOW, x, 0.006, z, w * (0.45 + roll * 0.3), l * (0.4 + roll * 0.25), 8, 0.14)
  if (s.lies === 'petals' && roll > 0.55) for (let i = 0; i < 3; i++) { const a = roll * 40 + i * 2.1; m.disc(i % 2 ? '#ffb3cd' : '#fff0fa', x + Math.sin(a) * w * 0.3, 0.006, z + Math.cos(a) * l * 0.3, 0.17, 0.12, 5) }
}

export function verge(m: Cut, s: Stones, short: boolean, roll: () => number): void {
  const [from, to] = short ? [-3.4, 3.4] : [-12, -4], n = short ? 3 : 4, { soil } = s
  m.surface = tile.paddock
  for (let i = 0; i < n; i++) {
    const z = from + ((to - from) * (i + 0.5)) / n, out = 2.5 + roll() * 1.1
    m.disc(soil.bed, 4 + out * 0.42, 0.004, z, out * 0.6, (to - from) / n * 0.78, 9, 0.1)
    m.disc(soil.floor, 4 + out * 0.36, 0.01, z + roll() * 0.4 - 0.2, out * 0.5, (to - from) / n * 0.66, 9, 0.12)
    if (roll() < 0.7) m.disc(roll() < 0.5 ? soil.light : soil.dust, 4.6 + roll() * 1.2, 0.016, z + roll() - 0.5, 0.55 + roll() * 0.5, 0.4 + roll() * 0.4, 7, 0.14)
  }
  m.surface = tile.enamel
  if (s.lies === 'snow') for (let i = 0; i < 2; i++) { const z = from + (to - from) * (0.2 + 0.6 * roll()), x = 4.5 + roll() * 1.3, r = 0.5 + roll() * 0.5; m.lathe((_, j) => (j ? SNOW : SNOW_SHADE), [[0, r, r * 1.2, x, z], [0.24, r * 0.66, r * 0.8, x, z], [0.36, r * 0.15, r * 0.2, x, z]], 7) }
}
