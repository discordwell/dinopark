import { wayParks } from '../src/core/testing/wayParks.ts'
import { blockerKindOf } from '../src/level/geometry.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
let n = 0, parks = 0; const bad: string[] = []
for (const p of wayParks(60)) { const cs = p.act.level.geometry.colliders.filter((c) => c.blocksMove); const o = p.act.level.way!.opened ?? []; n += o.length; if (o.length) parks++
  if (['compact', 'sprawling', 'exposed'].includes(p.name)) console.log(p.name, o.map((x) => `${x.id} ${x.at.x},${x.at.z}`).join(' | '))
  for (const x of o) { const hit = cs.filter((c) => signedDistance(c.shape, x.at).distance < 2); if (hit.length) bad.push(`${p.name} ${x.at.x},${x.at.z} ${[...new Set(hit.map((c) => `${blockerKindOf(c)?.kind} ${c.id} ${signedDistance(c.shape, x.at).distance.toFixed(1)}`))].join(', ')}`) } }
console.log('gates', n, 'on', parks, 'parks; something within 2 m of the middle of', bad.length); console.log(bad.join('\n'))
