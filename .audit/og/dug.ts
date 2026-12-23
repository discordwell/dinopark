import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { ownOpened } from '../../src/core/breach/ownScenery.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
const [a, b] = process.argv[2]!.split('-').map(Number)
for (let s = a!; s <= b!; s++) for (const who of ['careful', 'optimiser'] as const) {
  const { level } = withOneNight(nightOf(furnished(playRunning(s, who, { days: 9, leaves: true, lines: 'good' }).run.park), s as never).act)
  const p = level.own!.pieces
  console.log(s, who, 'traps', ownOpened(level).traps.length, 'dug', p.filter((q) => q.dug).length, 'broken', p.filter((q) => q.broken).length, 'of', p.length)
}
