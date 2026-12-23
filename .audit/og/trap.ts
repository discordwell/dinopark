import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { ownOpened } from '../../src/core/breach/ownScenery.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import { reachOf, unreached } from '../../src/core/testing/landReach.ts'
const [s, who, bare] = [Number(process.argv[2]), process.argv[3] as 'careful', process.argv[4]]
const zoo = playRunning(s, who, { days: 9, leaves: true, lines: 'good' }).run.park
const { level: L } = withOneNight(nightOf(bare ? zoo : furnished(zoo), s as never).act)
const land = L.land!, traps = ownOpened(L).traps
const reach = reachOf(L)
console.log('traps', JSON.stringify(traps), 'held', reach.held.length / 4, 'm2', JSON.stringify(reach.held.filter((_, i) => i % 60 === 0).slice(0, 8)), 'missed', unreached(L, reach))
for (const t of [...traps, ...reach.held.slice(0, 1)]) {
  const near = (b: { min: { x: number; z: number }; max: { x: number; z: number } }) => t.x > b.min.x - 20 && t.x < b.max.x + 20 && t.z > b.min.z - 20 && t.z < b.max.z + 20
  console.log('at', JSON.stringify(t)); console.log(' pits', land.pits.filter((p) => near(p.box)).map((p) => `${p.id} ${p.y} ${p.box.min.x.toFixed(0)},${p.box.min.z.toFixed(0)}..${p.box.max.x.toFixed(0)},${p.box.max.z.toFixed(0)}`).join(' | '))
  console.log(' ways', land.ways.filter((w) => w.kind !== 'stream' && w.at.some(([x, z]) => Math.hypot(x - t.x, z - t.z) < 26)).map((w) => `${w.id} ${w.half} ${w.at.filter(([x, z]) => Math.hypot(x - t.x, z - t.z) < 26).map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')}`).join('\n      '))
  console.log(' ramps', land.ramps.filter((r) => Math.hypot(r.head[0] - t.x, r.head[1] - t.z) < 60).map((r) => `${r.id} head ${r.head.map((v) => v.toFixed(0))}`).join(' | '))
  console.log(' crossings', land.crossings.filter((c) => Math.hypot(c.a.x - t.x, c.a.z - t.z) < 30).map((c) => `${c.id} ${c.kind} ${c.a.x.toFixed(1)},${c.a.z.toFixed(1)}>${c.b.x.toFixed(1)},${c.b.z.toFixed(1)}`).join(' | '))
  console.log(' his', L.own!.pieces.filter((p) => Math.hypot(p.at.x - t.x, p.at.z - t.z) < 14).map((p) => `${p.kind}@${p.at.x.toFixed(0)},${p.at.z.toFixed(0)}${p.dug ? ' dug' : ''}${p.broken ? ' broken' : ''}`).join(' '))
}
