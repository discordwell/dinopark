/** The builder's plain version: every body of src/core/data/wild.ts as a block, so that the game runs before the design model has drawn them. */
import { WILD_PLACES } from '../../../../core/data/wild.ts'
import { type Cut, random, tile, type V } from '../ink.ts'
import type { WildHand } from './seam.ts'

const STONE = ['#7f857d', '#6c726c', '#979c92', '#5e645f'] as const
const DARK = '#1d2322'

export const plain: WildHand = {
  place(m, which) {
    const { solids, top, lamp } = WILD_PLACES[which]
    m.surface = tile.enamel
    for (const s of solids) {
      if (s.through === true && !('radius' in s)) continue
      const [y0, y1] = [s.from ?? 0, s.to ?? top], h = y1 - y0
      if ('radius' in s) m.post('#a59a82', s.at[0], y0 + h / 2, s.at[1], s.radius, h, s.radius * 0.8, 7)
      else {
        const [dx, dz] = [s.b[0] - s.a[0], s.b[1] - s.a[1]]
        m.at([(s.a[0] + s.b[0]) / 2, y0, (s.a[1] + s.b[1]) / 2], Math.atan2(-dz, dx), () => m.box('#8a7e6b', 0, h / 2, 0, Math.hypot(dx, dz) + s.thick, h, s.thick))
      }
    }
    if (lamp !== undefined) {
      m.surface = tile.interlock
      m.box('#ffd890', ...lamp.at, 0.22, 0.3, 0.22)
      m.surface = tile.wicket
      m.beam(DARK, [lamp.at[0], 0, lamp.at[2]], [lamp.at[0], lamp.at[1] + 0.3, lamp.at[2]], 0.09)
    }
  },
  crag(m: Cut, long, half, tall, seed) {
    const r = random(911 + seed * 131), n = 3
    m.surface = tile.outcrop
    const at = Array.from({ length: n + 1 }, (_, i) => ({ x: -long / 2 - 0.4 + ((long + 0.8) * i) / n, h: tall * (0.78 + 0.34 * r()), z: half * (0.5 + 0.7 * r()), lip: 0.35 + 0.25 * r() }))
    for (let i = 0; i < n; i++) {
      const [a, b] = [at[i]!, at[i + 1]!], foot = (p: typeof a): V => [p.x, -0.4, p.z + 0.35], mid = (p: typeof a): V => [p.x, p.h * p.lip, p.z], lip = (p: typeof a): V => [p.x, p.h * p.lip + 0.1, p.z - 0.45], top = (p: typeof a): V => [p.x, p.h, p.z - 0.8], back = (p: typeof a): V => [p.x, p.h * 0.8, -half]
      m.quad(STONE[Math.floor(r() * 4)]!, foot(a), foot(b), mid(b), mid(a))
      m.quad(STONE[2], mid(a), mid(b), lip(b), lip(a))
      m.quad(STONE[Math.floor(r() * 4)]!, lip(a), lip(b), top(b), top(a))
      m.surface = tile.wicket
      m.quad(DARK, top(a), top(b), back(b), back(a))
      m.quad(DARK, [a.x, a.h - 0.5, a.z - 0.84], [b.x, b.h - 0.5, b.z - 0.84], [b.x, b.h + 0.12, b.z - 0.84], [a.x, a.h + 0.12, a.z - 0.84])
      m.surface = tile.outcrop
    }
  },
  wire(m, long, tall, seed, plate) {
    const r = random(77 + seed * 37), x = -long / 2, lean = (r() - 0.5) * 0.16
    m.surface = tile.enamel
    m.beam('#5c4b39', [x, -0.4, 0], [x + lean, tall, lean], 0.15)
    for (const [k, y] of [0.45, 0.95, 1.45, tall - 0.12].entries()) {
      const sag = 0.05 + 0.12 * r()
      m.beam('#8d9a94', [x, y, 0], [0, y - sag, 0], 0.035)
      m.beam('#8d9a94', [0, y - sag, 0], [-x, y, 0], 0.035)
      void k
    }
    if (!plate) return
    m.box('#f6f1dd', x + 0.1, tall - 0.42, 0.1, 0.5, 0.36, 0.03)
    m.surface = tile.lit
    m.box('#f6f1dd', x + 0.1, tall - 0.42, 0.125, 0.34, 0.12, 0.02)
  },
}
