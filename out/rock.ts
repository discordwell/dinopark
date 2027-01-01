import { distance, add, scale, forward, type Vec2 } from '../src/core/geom/vec2.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { MAP_LIE } from '../src/core/data/mapNight.ts'
import { partsOfGrowth } from '../src/core/frontback/growth.ts'
import { cellCentreWorld } from '../src/core/ids.ts'
import { cutJourney } from '../src/core/journey/legs.ts'
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const [from, step] = process.argv.slice(2).map(Number) as [number, number]
for (let n = from; n < 160; n += step) for (const k of [0.8, 1.3]) {
  const zoo = landingZoo(n), { isle } = playIsle(n, { ...zoo, cashM: zoo.cashM * k }, 'zoos', 6, { desk: 'good' }), cut = cutJourney(isle)
  if (cut === null) continue
  const l = cut.act.level, [pad, st] = [l.strongpoint, l.strongpointStep].map((c: never) => cellCentreWorld(c, l.cellWorldMetres)) as [Vec2, Vec2], at = add(st, scale(forward(yawTo(st, pad)), -MAP_LIE.radioOutMetres))
  if ((cut.act.park.laid?.growth ?? []).flatMap(partsOfGrowth).some((p) => p.kind === 'rock' && distance(p, at) < p.radius)) console.log('ROCK', n, k)
}
console.log('END', from)
