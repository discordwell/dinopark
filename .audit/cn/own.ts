import { playRunning } from '../../src/core/running/play.ts'
import { ownCoastersOf } from '../../src/core/frontback/ownPark.ts'
for (const n of process.argv.slice(2).map(Number)) {
  const t = performance.now()
  const [who, days] = n === 5 ? ['careful', 11] as const : ([['careful', 11], ['optimiser', 14], ['follower', 16]] as const)[n % 3]!
  const { park } = playRunning(n, who, { days, leaves: true, coasters: 'good' }).run
  const cs = ownCoastersOf(park)
  console.log('seed', n, who, days, Math.round(performance.now() - t), 'ms; pens', park.pens.map((p) => `${p.id}:${p.species}${park.broken.includes(p.id) ? '!' : ''}`).join(' '))
  for (const c of cs ?? []) {
    const top = c.path.reduce((a, b) => (b.y > a.y ? b : a)), low = Math.min(...c.path.map((p) => p.y))
    console.log(`  ${c.name} ${c.look} long ${c.long.toFixed(0)} top ${top.y} at ${top.m} low ${low} station ${c.station.x},${c.station.z} ${c.station.turn} y ${c.path[0]!.y}; chains ${c.chains.map(([a, b]) => `${a.toFixed(0)}-${b.toFixed(0)} (y ${c.path.find((p) => p.m >= a - 0.1)!.y}->${c.path.find((p) => p.m >= b - 0.1)?.y})`).join(' ')}; posts ${c.posts.length}; trains ${c.trains.map((x) => x.toFixed(0))}; head ${c.head?.species}`)
    for (const a of c.answers) console.log(`    pen ${a.pen} ${a.species} ${a.does} ${a.from.toFixed(0)}-${a.to.toFixed(0)}`)
  }
}
