// Where the four are on the morning plan-crew.ts opens: node .audit/where.ts
import { memorials, whereIs } from '../src/core/areas/crew.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { tickIsle } from '../src/core/areas/run.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { hourAt } from '../src/core/running/clock.ts'
import { wokenAfter } from '../src/core/testing/wokenAfter.ts'

const { run } = wokenAfter(playIsle(5, landingZoo(5), 'sensible', 9).isle, ['Reyes', 'Dana', 'Marsh', 'Abara'])
for (let i = 0; i < 620; i++) tickIsle(run)
console.log('day', run.isle.day, 'crew of', run.isle.crew!.day, 'hour', hourAt(run.tick), JSON.stringify(memorials(run.isle)))
run.isle.crew!.men.forEach((m, i) => console.log(m.name, JSON.stringify(m.post), JSON.stringify(whereIs(run.isle, i, hourAt(run.tick)))))
