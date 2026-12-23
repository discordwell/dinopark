import { playRunning } from '../../src/core/running/play.ts'
import { ownCoastersOf } from '../../src/core/frontback/ownPark.ts'
for (const n of process.argv.slice(2).map(Number)) for (const [who, days] of [[['careful', 11], ['optimiser', 14], ['follower', 16]][n % 3]!] as [string, number][]) {
  const { park } = playRunning(n, who as never, { days, leaves: true, coasters: 'good', lines: 'good' }).run
  for (const c of ownCoastersOf(park) ?? []) console.log(n, who, days, c.long.toFixed(0), 'top', Math.max(...c.path.map((p) => p.y)), c.answers.map((a) => `${a.species}${a.pen}`).join(' '), 'raptor pens', park.pens.filter((p) => p.species === 'velociraptor').map((p) => p.id).join())
}
