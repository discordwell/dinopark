import { PLAN_NAMES } from '../../../../core/data/houses/names.ts'
import { PLANS } from '../../../../core/data/houses/plans.ts'
import type { Mesh } from 'three'
import { Cut, define, instance } from '../kit.ts'
import { tile, type V } from '../ink.ts'
import { drawDress } from '../built/dress.ts'
import { drawProp } from '../built/props.ts'

/** What of a house's dressing stands against the sky. */
const ON_THE_SKY = new Set(['horns', 'windsock', 'planeTail', 'treat', 'vane'])
/** Its walls go on down past where the drawn ground ends, so no lit air shows under them. */
const FOOT = -5
/** The house's own black, and a dead window's (added to it, press.ts `skyline`). */
const [BODY, WINDOW] = ['#000000', '#240000']

/** A house of a plan as its outline (tile.skyline): its outer walls whole, its roofs closed, what stands on them; its high windows a shade less black. */
export default define('built.far', (press, variant) => {
  const n = PLAN_NAMES.length
  const plan = PLANS[PLAN_NAMES[((Math.trunc(variant) % n) + n) % n]!]!
  const m = new Cut(press)
  m.surface = tile.skyline
  plan.parts.forEach((p, i) => {
    if (p.k === 'wall' && p.to - p.from >= 2.6 && p.thick >= 0.24 && (p.a.x === p.b.x || p.a.z === p.b.z)) {
      const [x, z, w, d] = [(p.a.x + p.b.x) / 2, (p.a.z + p.b.z) / 2, Math.abs(p.a.x - p.b.x), Math.abs(p.a.z - p.b.z)]
      const foot = p.from < 2 ? FOOT : p.from
      m.box(BODY, x, (foot + p.to) / 2, z, Math.max(w, p.thick), p.to - foot, Math.max(d, p.thick))
      for (const o of p.open ?? []) {
        if (p.from + o.from < 2.4 || o.fill !== 'glass') continue
        const alongX = w > d
        const at = alongX ? Math.min(p.a.x, p.b.x) + o.at : Math.min(p.a.z, p.b.z) + o.at
        const h = p.from + (o.from + o.to) / 2
        m.box(WINDOW, alongX ? at : x, h, alongX ? z : at, alongX ? o.width : p.thick + 0.3, o.to - o.from, alongX ? p.thick + 0.3 : o.width)
      }
    } else if (p.k === 'gable' && p.skin === 'sheet') {
      const alongX = p.ridge === 'x'
      const [x0, x1, z0, z1] = [p.min.x, p.max.x, p.min.z, p.max.z]
      const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
      const [a, b]: [V, V] = alongX ? [[x0, p.top, cz], [x1, p.top, cz]] : [[cx, p.top, z0], [cx, p.top, z1]]
      const e = p.eaves
      const sides: readonly (readonly [V, V])[] = alongX ? [[[x0, e, z0], [x1, e, z0]], [[x0, e, z1], [x1, e, z1]]] : [[[x0, e, z0], [x0, e, z1]], [[x1, e, z0], [x1, e, z1]]]
      for (const [s, t] of sides) m.quad(BODY, s, t, b, a)
      for (const [end, q] of [[a, 0], [b, 1]] as const) m.tri(BODY, sides[0]![q], sides[1]![q], end)
    } else if (p.k === 'slab' && p.top > 3 && !p.walk) m.box(BODY, (p.min.x + p.max.x) / 2, p.top - p.thick / 2, (p.min.z + p.max.z) / 2, p.max.x - p.min.x, p.thick, p.max.z - p.min.z)
    else if (p.k === 'box' && (p.skin === 'hearth' || p.skin === 'wing') && p.to > 3) m.box(BODY, (p.min.x + p.max.x) / 2, (p.from + p.to) / 2, (p.min.z + p.max.z) / 2, p.max.x - p.min.x, p.to - p.from, p.max.z - p.min.z)
    else if (p.k === 'dress' && ON_THE_SKY.has(p.what)) m.at([p.at.x, p.base ?? 0, p.at.z], p.turn, () => drawDress(m, p.what, i, p.size ?? 1))
    else if (p.k === 'prop' && p.what === 'palm') m.at([p.at.x, 0, p.at.z], p.turn, () => drawProp(m, p.what, i))
  })
  const mesh = m.finish(false) as Mesh
  // What it is drawn from has a colour of its own; here it has none.
  const paint = mesh.geometry.getAttribute('paint')
  for (let i = 0; i < paint.count; i++) if (paint.getX(i) > 0.15 || paint.getW(i) !== tile.skyline) paint.setXYZW(i, 0, 0, 0, tile.skyline)
  mesh.frustumCulled = false
  return instance(mesh)
})
