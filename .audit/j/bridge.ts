import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { groundAt, topAt } from '../../src/core/ground/world.ts'
import { metresOf, pointAlong } from '../../src/core/journey/roadLine.ts'
import type { Goal } from '../../src/contract/journey.ts'
const TO: readonly (readonly Goal[])[] = [['stables', 'aviary', 'hatchery'], ['safari', 'hatchery'], ['town']]
const from = oneNight('compact')
for (let seed = 2; seed < 14; seed++) {
  const level = roadNight({ seed, from: 'landing', to: [...TO[seed % 3]!], late: 0, bad: [], hunters: ['velociraptor'], wild: 'triceratops', strays: [] } as never, from).level, road = level.road!
  console.log(seed, road.lines.map((l, i) => { let at = 0; for (let m = 2; m < metresOf(l) - 2; m += 1) { const p = pointAlong(l, m).at; if (topAt(level, p) - groundAt(level, p) > 1) { at = m; break } } const c = road.blocks[i]!.crosses, p = pointAlong(l, c).at; return `bridge ${at}, crosses ${c.toFixed(0)}${topAt(level, p) - groundAt(level, p) > 0.1 ? ' ON IT' : ''}, block ${road.blocks[i]!.along.toFixed(0)}` }).join(' | '))
}
