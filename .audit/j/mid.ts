// What is drawn on the middle of the first road of an island's night: node .audit/j/mid.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { offLine } from '../../src/core/journey/roadLine.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { topAt } from '../../src/core/ground/world.ts'
const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle, j = cutJourney(isle)!.act.journey!
const act = layLeg(isle, legAfter(isle, { ...j, done: ['landing'] }, 'road')), road = act.level.road!
console.log(road.ends.map((e) => `${e.to} ${e.at.x.toFixed(0)},${e.at.z.toFixed(0)}`).join('  '), 'blocks', road.blocks.map((b) => `${b.what} ${b.along.toFixed(0)}`).join())
for (const e of breachScenery(act.level, act.park, act.risk).entities) for (const [arm, l] of road.lines.entries()) {
  const o = offLine(l, e.at)
  if (o.d < 2.6 && !/^(ground|land:run|deck|land:road|tile)/.test(e.key) && !/tuft|puddle|leaves|grass|crack/.test(e.asset)) console.log(arm, o.along.toFixed(0), (o.d * o.hand).toFixed(1), e.key, e.asset, e.at.y.toFixed(2), 'top', topAt(act.level, e.at).toFixed(2), `s${e.scale}`)
}
for (const c of act.level.geometry.colliders) if (c.blocksMove) { const s = c.shape, p = s.kind === 'circle' ? s.center : s.kind === 'wall' ? { x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 } : { x: (s.min.x + s.max.x) / 2, z: (s.min.z + s.max.z) / 2 }; for (const [arm, l] of road.lines.entries()) { const o = offLine(l, p); if (o.d < 2.3 && !/^(edge|deck)/.test(c.id)) console.log('SOLID', arm, o.along.toFixed(0), (o.d * o.hand).toFixed(1), c.id) } }
