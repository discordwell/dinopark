import type { Mesh } from 'three'
import { KEPT, keptPlan } from '../../../../core/data/houses/kept.ts'
import { PLAN_NAMES } from '../../../../core/data/houses/names.ts'
import { PLANS } from '../../../../core/data/houses/plans.ts'
import { Cut, define, instance } from '../kit.ts'
import { block } from '../built/boxes.ts'
import { inCells } from '../built/cells.ts'
import { drawDress, fitting } from '../built/dress.ts'
import { drawProp } from '../built/props.ts'
import { gable, post, rail, slab, stair, wall } from '../built/walls.ts'

/** A house of the built world (src/contract/houses.ts): its plan's parts, the rules' own, cut as one sheet. */
export default define('built.house', (press, variant) => {
  const n = PLAN_NAMES.length
  const whole = variant >= KEPT, laid = PLANS[PLAN_NAMES[((Math.trunc(whole ? variant - KEPT : variant) % n) + n) % n]!]!, plan = whole ? keptPlan(laid) : laid
  const m = new Cut(press)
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
  const mesh = m.finish(false) as Mesh
  // Its own faces are told from the rest of the night's: the fog takes them to black (press.ts).
  const paint = mesh.geometry.getAttribute('paint')
  if (press.night) for (let i = 0; i < paint.count; i++) if (paint.getW(i) === 0) paint.setW(i, 0.4)
  return instance(press.night ? inCells(mesh, 16) : mesh)
})
