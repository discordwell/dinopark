import { readFileSync } from 'node:fs'
import { offLine } from '../../src/core/journey/roadLine.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { topAt } from '../../src/core/ground/world.ts'
const j = JSON.parse(readFileSync(process.argv[2]!, 'utf8')), act = j.act?.level ? j.act : j, road = act.level.road!
console.log(road.ends.map((e: any) => `${e.to} ${e.at.x.toFixed(0)},${e.at.z.toFixed(0)}`).join('  '), 'blocks', road.blocks.map((b: any) => `${b.what} ${b.along.toFixed(0)}`).join())
const out = new Set<string>()
for (const e of breachScenery(act.level, act.park, act.risk).entities) for (const [arm, l] of road.lines.entries()) {
  const o = offLine(l, e.at)
  if (o.d < 3 && !/^(ground|land:run|deck|land:road|tile)/.test(e.key) && !/tuft|puddle|leaves|grass|crack/.test(e.asset)) out.add(`${arm} ${o.along.toFixed(0).padStart(4)} ${(o.d * o.hand).toFixed(1)} ${e.key} ${e.asset} s${e.scale}`)
}
for (const c of act.level.geometry.colliders) if (c.blocksMove) { const s = c.shape, p = s.kind === 'circle' ? s.center : s.kind === 'wall' ? { x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 } : { x: (s.min.x + s.max.x) / 2, z: (s.min.z + s.max.z) / 2 }; for (const [arm, l] of road.lines.entries()) { const o = offLine(l, p); if (o.d < 3 && !/^(edge|deck)/.test(c.id)) out.add(`SOLID ${arm} ${o.along.toFixed(0).padStart(4)} ${(o.d * o.hand).toFixed(1)} ${c.id} ${JSON.stringify(c.band ?? '')}`) } }
for (const s of act.level.land.stands) for (const [arm, l] of road.lines.entries()) { const o = offLine(l, s.at); if (o.d < 4) out.add(`STAND ${arm} ${o.along.toFixed(0).padStart(4)} ${(o.d * o.hand).toFixed(1)} ${s.id} ${s.kind} r${s.radius} top ${s.top}`) }
console.log([...out].sort().join('\n'), '\nmarks', JSON.stringify(act.level.land.marks ?? null)?.slice(0, 300), Object.keys(act.level.land).join())
