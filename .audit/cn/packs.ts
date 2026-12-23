import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
for (const n of process.argv.slice(2).map(Number)) {
  const [who, days] = n === 5 ? ['careful', 11] as const : ([['careful', 11], ['optimiser', 14], ['follower', 16]] as const)[n % 3]!
  const { park } = playRunning(n, who, { days, leaves: true, coasters: 'good', lines: 'good' }).run
  const cut = atTheDoor(nightOf(park, n as never).act), t = performance.now(), act = withOneNight(cut), l = act.level
  const own = cut.park.coasters?.[0]
  console.log('seed', n, who, 'laid in', Math.round(performance.now() - t), 'ms; answers', own?.answers.map((a) => `${a.pen}:${a.species}:${a.does}`).join(' '))
  for (const p of l.packs) { const r = l.prowl?.rounds.find((r) => r.pack === p.id); console.log('  pack', p.id, p.species, p.count, 'cause', JSON.stringify(p.cause), r?.habit, r?.pen ? `kept in zone ${r.pen.zone} hatch ${r.pen.hatch} pen ${l.rooms![r.pen.zone]!.hatches[r.pen.hatch]!.pen}` : 'free', own?.answers.some((a) => p.cause.kind === 'fence' && a.pen === p.cause.pen) ? 'ANSWERED' : '') }
  for (const a of l.animals) console.log('  animal pen', a.pen, a.species, a.state, a.night ?? '', l.bigOne?.pen === a.pen ? 'BIG' : '', l.rooms?.flatMap((z) => z.hatches).find((h) => h.pen === a.pen)?.hold ?? 'no hatch', own?.answers.some((x) => x.pen === a.pen) ? 'ANSWERED' : '')
}
