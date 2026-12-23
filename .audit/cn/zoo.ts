import { playRunning } from '../../src/core/running/play.ts'
import { ropeOf } from '../../src/core/frontback/line.ts'
const t0 = performance.now()
const [seed, who, days] = [Number(process.argv[2] ?? 5), process.argv[3] ?? 'careful', Number(process.argv[4] ?? 9)]
const g = playRunning(seed, who as never, { days, leaves: true, lines: 'good' })
const p = g.run.park
console.log(seed, who, days, 'ms', Math.round(performance.now() - t0), 'stage', g.run.stage, 'round', p.round, 'pens', p.pens.map((x) => `${x.id}:${x.species}:${x.name}`).join(' '))
const n: Record<string, number> = {}
for (const d of p.decor ?? []) n[d.kind] = (n[d.kind] ?? 0) + 1
console.log('decor', n)
for (const l of p.lines ?? []) console.log(l.name, l.ring, l.cabin, l.cabins, 'long', ropeOf(p, l).long.toFixed(1), l.posts.map((q) => q.what === 'station' ? `S${q.corner}(${q.corner % 30},${(q.corner / 30) | 0})${q.turn}` : `${q.high ? 'H' : 'L'}(${q.cell % 30},${(q.cell / 30) | 0})`).join(' '))
