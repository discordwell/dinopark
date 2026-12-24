import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { metresOf } from '../../src/core/journey/roadLine.ts'
import type { Goal } from '../../src/contract/journey.ts'
const from = oneNight('compact')
for (const to of [['stables'], ['stables', 'aviary'], ['stables', 'aviary', 'hatchery'], ['town']] as Goal[][]) for (const late of [0, 1, 2, 3]) {
  const act = roadNight({ seed: 5, from: 'landing', to, late, bad: to.map(() => 1), hunters: ['velociraptor', 'dilophosaurus'], wild: 'triceratops', strays: [] } as never, from)
  console.log(to.length, to[0], late, Math.round(act.level.road!.lines.reduce((s, l) => s + metresOf(l), 0)), 'pairs', new Set(act.breach.actors.map((a) => a.pack).filter((p) => p !== null)).size)
}
