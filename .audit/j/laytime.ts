// How long an area after the first takes to lay: node .audit/j/laytime.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle, j = cutJourney(isle)!.act.journey!
const road = legAfter(isle, { ...j, done: ['landing'] }, 'road'), to = goalsOf(road)[0]!
for (const leg of [road, legAfter(isle, road, to)]) { const t = performance.now(); layLeg(isle, leg); console.log(seed, days, leg.leg.kind, to, `${((performance.now() - t) / 1000).toFixed(1)} s`) }
