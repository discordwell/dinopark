import type { LandStand } from '../../contract/land.ts'
import { tile } from '../../assets/looks/brochure/ink.ts'
import type { Cut, V } from '../../assets/looks/brochure/ink.ts'

/** A trunk left lying, its bark split, a stub of a branch up. */
export function log(m: Cut, s: LandStand, y: number, r: () => number): void {
  m.at([s.at.x, y + s.top - s.radius * 1.12, s.at.z], s.yaw, () => {
    m.surface = tile.outcrop
    const half = s.half!
    const sides = 7
    const at = (x: number, i: number, k: number): V => {
      const a = (i / sides) * 2 * Math.PI
      const w = s.radius * (1 + 0.14 * Math.sin(i * 2.7 + k)) * (1 - 0.1 * k)
      return [x, Math.cos(a) * w * 1.1, Math.sin(a) * w]
    }
    const xs = [-half, -half * 0.3, half * 0.4, half]
    for (let k = 0; k + 1 < xs.length; k++)
      for (let i = 0; i < sides; i++) m.quad(['#6b5138', '#5c4630', '#7a5f42'][Math.floor(r() * 3)]!, at(xs[k]!, i, k), at(xs[k + 1]!, i, k + 1), at(xs[k + 1]!, i + 1, k + 1), at(xs[k]!, i + 1, k))
    for (const [x, k] of [[-half, 0], [half, 3]] as const) for (let i = 1; i < sides - 1; i++) m.tri('#c9a574', at(x, 0, k), at(x, i, k), at(x, i + 1, k))
    m.beam('#6b5138', [half * 0.2, s.radius * 0.6, 0], [half * 0.45, s.radius * 2.1, 0.25], 0.16)
    m.surface = tile.enamel
  })
}
