import { PLAN_NAMES } from '../../../../core/data/levels/names.ts'
import { PLANS } from '../../../../core/data/levels/plans.ts'
import { Cut, define, instance } from '../kit.ts'
import { block } from '../built/boxes.ts'
import { drawDress, fitting } from '../built/dress.ts'
import { drawProp } from '../built/props.ts'
import { gable, post, rail, slab, stair, wall } from '../built/walls.ts'

/** A house of the built world (src/contract/levels.ts): its plan's parts, the rules' own, cut as one sheet. */
export default define('built.house', (press, variant) => {
  const plan = PLANS[PLAN_NAMES[variant] ?? '']
  const m = new Cut(press)
  if (plan === undefined) return instance(m.finish(false))
  plan.parts.forEach((p, i) => {
    switch (p.k) {
      case 'wall': return wall(m, p, i)
      case 'slab': return slab(m, p, i)
      case 'box': return block(m, p, i)
      case 'post': return post(m, p)
      case 'stair': return stair(m, p)
      case 'rail': return rail(m, p)
      case 'gable': return gable(m, p, i)
      case 'prop': return m.at([p.at.x, p.base ?? 0, p.at.z], p.turn, () => drawProp(m, p.what, i, (plan.lamps ?? []).some((l) => l.kind === 'glow' && Math.hypot(l.at.x - p.at.x, l.at.z - p.at.z) < 1)))
      case 'dress': return m.at([p.at.x, p.base ?? 0, p.at.z], p.turn, () => drawDress(m, p.what, i, p.size ?? 1))
    }
  })
  for (const l of plan.lamps ?? []) fitting(m, l)
  // No shadow by day: a plan is ground as much as walls, and its ground would lie in its own shade on the paper.
  return instance(m.finish(false))
})
