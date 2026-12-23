import type { Mesh } from 'three'
import { PLAN_NAMES } from '../../../../core/data/houses/names.ts'
import { HOUSE_MOVES } from '../../../../core/data/houses/moves.ts'
import { PLANS } from '../../../../core/data/houses/plans.ts'
import { wallPieces } from '../../../../level/built.ts'
import { Cut, define, instance } from '../kit.ts'
import { tile, type V } from '../ink.ts'
import { drawDress } from '../built/dress.ts'
import { drawProp } from '../built/props.ts'

/** What of a house's dressing stands against the sky. */
const ON_THE_SKY = new Set(['horns', 'windsock', 'planeTail', 'treat', 'vane', 'chick'])
const BODY = '#000000'
/** Its base is this far under the house's floor, and its walls go down to it (HOUSE_MOVES.outlineFootMetres). */
const FOOT = -HOUSE_MOVES.outlineFootMetres

/**
 * A house of a plan as its outline past the fog (tile.skyline): its walls round their doors and windows, its floors and roofs, and
 * what stands on them. From outside it is a shape on the sky; from inside, the far end of a long room is still a wall, its windows lit.
 */
export default define('built.far', (press, variant) => {
  const n = PLAN_NAMES.length
  const plan = PLANS[PLAN_NAMES[((Math.trunc(variant) % n) + n) % n]!]!
  const m = new Cut(press)
  m.surface = tile.skyline
  m.at([0, -FOOT, 0], 0, () => plan.parts.forEach((p, i) => {
    if (p.k === 'wall' && p.skin !== 'skirt' && p.to - p.from >= 1.3) {
      const [dx, dz] = [p.b.x - p.a.x, p.b.z - p.a.z]
      const len = Math.hypot(dx, dz)
      m.at([p.a.x, 0, p.a.z], Math.atan2(-dz, dx), () => {
        for (const q of wallPieces(len, p.from, p.to, p.open)) {
          if (q.fill !== 'wall' && q.fill !== 'shut' && q.fill !== 'leaf') continue
          const foot = q.from < 0.1 ? FOOT : q.from
          m.box(BODY, (q.a + q.b) / 2, (foot + q.to) / 2, 0, q.b - q.a, q.to - foot, p.thick)
        }
      })
    } else if (p.k === 'gable' && p.skin === 'sheet') {
      const alongX = p.ridge === 'x'
      const [x0, x1, z0, z1, e] = [p.min.x, p.max.x, p.min.z, p.max.z, p.eaves]
      const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
      const [a, b]: [V, V] = alongX ? [[x0, p.top, cz], [x1, p.top, cz]] : [[cx, p.top, z0], [cx, p.top, z1]]
      const sides: readonly (readonly [V, V])[] = alongX ? [[[x0, e, z0], [x1, e, z0]], [[x0, e, z1], [x1, e, z1]]] : [[[x0, e, z0], [x0, e, z1]], [[x1, e, z0], [x1, e, z1]]]
      for (const [s, t] of sides) m.quad(BODY, s, t, b, a)
      for (const [end, q] of [[a, 0], [b, 1]] as const) m.tri(BODY, sides[0]![q], sides[1]![q], end)
    } else if (p.k === 'slab' && p.top > 2) m.box(BODY, (p.min.x + p.max.x) / 2, p.top - p.thick / 2, (p.min.z + p.max.z) / 2, p.max.x - p.min.x, p.thick, p.max.z - p.min.z)
    else if (p.k === 'box' && (p.skin === 'hearth' || p.skin === 'wing') && p.to > 3) m.box(BODY, (p.min.x + p.max.x) / 2, (p.from + p.to) / 2, (p.min.z + p.max.z) / 2, p.max.x - p.min.x, p.to - p.from, p.max.z - p.min.z)
    else if (p.k === 'dress' && ON_THE_SKY.has(p.what)) m.at([p.at.x, p.base ?? 0, p.at.z], p.turn, () => drawDress(m, p.what, i, p.size ?? 1))
    else if (p.k === 'prop' && (p.what === 'palm' || p.what === 'crag' || p.what === 'cragMast')) m.at([p.at.x, 0, p.at.z], p.turn, () => drawProp(m, p.what, i))
  }))
  const mesh = m.finish(false) as Mesh
  // What it is drawn from sets surfaces of its own; here there is one.
  const paint = mesh.geometry.getAttribute('paint')
  for (let i = 0; i < paint.count; i++) paint.setW(i, tile.skyline)
  mesh.frustumCulled = false
  return instance(mesh)
})
