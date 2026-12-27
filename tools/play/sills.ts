/**
 * The openings in the houses' walls that begin over a man's knee: windows without glass, a kitchen's hatch, a half door (555; day-6, 2026-12-27: "a wide open doorway that lets nobody through",
 * twelve knocks at a sill he did not see). For each plan, each such opening that stands open: how wide, its sill and head over the floor on either side, and what stands against it.
 *
 *   node tools/play/sills.ts [--all (with those filled by glass, bars or a door)]
 */
import { PLANS } from '../../src/core/data/houses/plans.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import type { Part } from '../../src/contract/houses.ts'

const all = process.argv.includes('--all')
const floorAt = (parts: readonly Part[], x: number, z: number, under: number): number => Math.max(0, ...parts.flatMap((p) => (p.k === 'slab' && p.walk && x >= p.min.x && x <= p.max.x && z >= p.min.z && z <= p.max.z && p.top <= under ? [p.top] : [])))
let n = 0
for (const [name, { parts }] of Object.entries(PLANS)) for (const [i, w] of parts.entries()) {
  if (w.k !== 'wall') continue
  const long = Math.hypot(w.b.x - w.a.x, w.b.z - w.a.z), u = { x: (w.b.x - w.a.x) / long, z: (w.b.z - w.a.z) / long }
  for (const o of w.open ?? []) {
    if (o.from <= HEIGHTS.step || (!all && o.fill !== 'open' && o.fill !== 'broken')) continue
    const at = { x: w.a.x + u.x * o.at, z: w.a.z + u.z * o.at }, sill = w.from + o.from, off = w.thick / 2 + 0.5
    const floors = [1, -1].map((s) => floorAt(parts, at.x - u.z * off * s, at.z + u.x * off * s, sill + 0.01))
    const by = parts.flatMap((p) => (p.k === 'box' && p.min.x < at.x + Math.abs(u.x) * (o.width / 2) + 0.8 && p.max.x > at.x - Math.abs(u.x) * (o.width / 2) - 0.8 && p.min.z < at.z + Math.abs(u.z) * (o.width / 2) + 0.8 && p.max.z > at.z - Math.abs(u.z) * (o.width / 2) - 0.8 && p.from < sill + 1 && p.to > w.from ? [`${p.skin} ${p.to}`] : []))
    n++
    console.log(`${name} #${i} ${w.skin} (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) ${o.fill} ${o.width} wide, sill ${floors.map((f) => (sill - f).toFixed(2)).join('/')}, room ${(o.to - o.from).toFixed(2)}, floors ${floors.join('/')}, thick ${w.thick}${by.length > 0 ? `; by it ${by.join(', ')}` : ''}`)
  }
}
console.log(`${n} openings`)
