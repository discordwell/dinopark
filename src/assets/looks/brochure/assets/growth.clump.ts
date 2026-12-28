/** A clump of the open ground by day, one variant for each of CLUMPS (core/data/growth.ts): the same ferns, rocks and trunk, as broad and as high, as the night stands there (game/scene/land.ts). */
import { CLUMPS } from '../../../../core/data/growth.ts'
import { crag, leaves } from '../habitat.ts'
import { Cut, define, ink, instance, tile } from '../kit.ts'

const FERN = { leaves: ['#12603c', '#2f9d48', '#d6f05a'] } as const
const STONE = { rock: ['#b06a4a', '#e0a062', '#ffd790'] } as const
/** A trunk that has lain here for years, along its own X: thicker at its foot, whose roots stand up torn, a bough broken short. */
function trunk(m: Cut, half: number, r: number): void {
  m.at([half, r * 0.92, 0], 0, () => {
    m.lathe((i, j) => (j === 2 ? '#e6b878' : i % 3 === 0 ? '#a5683f' : '#874e37'), [[0, r * 1.05, r], [half * 0.5, r * 0.9, r * 0.86], [half * 1.96, r * 0.7, r * 0.66], [half * 2, r * 0.6, r * 0.56]], 8)
    m.lathe('#6d3d2d', [[-0.5, r * 1.5, r * 1.35], [0.25, r * 0.95, r * 0.9]], 7)
  }, 1, Math.PI / 2)
  m.beam('#874e37', [-half * 0.3, r * 1.4, 0], [-half * 0.48, r * 2.3, r * 0.7], r * 0.42)
  for (const [x, z] of [[-0.7, 0.55], [-0.2, -0.5], [0.2, 0.6], [0.6, -0.4]] as const) m.post('#7fbf3f', half * x, r * 1.72, z * r, r * 0.55, 0.16, r * 0.4, 6)
}

export default define('growth.clump', (press, variant) => {
  const m = new Cut(press), parts = CLUMPS[Math.abs(variant) % CLUMPS.length]!
  for (const [i, p] of parts.entries()) {
    if (p.kind === 'rock') m.at([p.x, 0, p.z], p.yaw, () => crag(m, STONE, p.top, p.radius, i % 2 ? 1 : -1))
    else if (p.kind === 'log') m.at([p.x, 0, p.z], p.yaw, () => trunk(m, p.half!, p.radius))
    else m.at([p.x, 0, p.z], p.yaw, () => {
      m.surface = tile.brush
      // Those round the foot lie out over the ground, those in the middle stand.
      leaves(m, FERN, 11, p.radius * 1.08, p.top * 0.6, p.top * 0.36)
      m.at([0, 0, 0], 0.4, () => leaves(m, FERN, 8, p.radius * 0.7, p.top * 0.84, p.top * 0.3))
      m.surface = tile.enamel
    })
  }
  m.shadowShape((c) => { for (const p of parts) c.disc(ink, p.x, p.top * 0.5, p.z, Math.max(p.radius, p.half ?? 0) * 0.86, p.radius * 0.86, 7) })
  return instance(m.finish())
})
