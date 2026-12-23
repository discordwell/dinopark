import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
for (const n of process.argv.slice(2).map(Number)) {
  const [who, days] = ([['careful', 11], ['optimiser', 14], ['follower', 16]] as const)[n % 3]!
  const { park } = playRunning(n, who, { days, leaves: true, coasters: 'good', lines: 'good' }).run
  if (!park.coasters?.length) continue
  const { level } = withOneNight(atTheDoor(nightOf(park, n as never).act)), big = level.bigOne
  console.log(n, 'big', big?.species, big?.pen, 'answered', level.own!.coasters![0]!.of.answers.find((a) => a.pen === big?.pen)?.does ?? '-')
}
