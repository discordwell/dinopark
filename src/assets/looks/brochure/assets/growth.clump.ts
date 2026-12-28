/** A clump of the open ground by day, one variant for each of CLUMPS (core/data/growth.ts): the same ferns, rocks and trunk, as broad and as high, as the night stands there (game/scene/land.ts). */
import { CLUMPS } from '../../../../core/data/growth.ts'
import { crag, leaves, snag } from '../habitat.ts'
import { Cut, define, ink, instance, tile } from '../kit.ts'

const FERN = { leaves: ['#1f8248', '#4fb83f', '#c3e84f'] } as const
const STONE = { rock: ['#b06a4a', '#e0a062', '#ffd790'] } as const
/** As long as habitat.ts draws a fallen trunk, and as thick at its foot. */
const TRUNK = { long: 5.13, foot: 0.83 } as const

export default define('growth.clump', (press, variant) => {
  const m = new Cut(press), parts = CLUMPS[Math.abs(variant) % CLUMPS.length]!
  for (const [i, p] of parts.entries()) {
    if (p.kind === 'rock') m.at([p.x, 0, p.z], p.yaw, () => crag(m, STONE, p.top, p.radius, i % 2 ? 1 : -1))
    else if (p.kind === 'log') m.at([p.x, 0, p.z], p.yaw, () => m.at([TRUNK.long / 2, 0, 0], 0, () => snag(m, true)), [(2 * p.half!) / TRUNK.long, p.radius / 0.7, p.radius / TRUNK.foot])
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
