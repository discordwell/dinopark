import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { onJeep } from '../../src/core/journey/jeep.ts'
const isle = playIsle(1, landingZoo(1), 'sensible', 22, { desk: 'good' }).isle
let j = cutJourney(isle)!.act.journey!
j = legAfter(isle, { ...j, done: ['landing'] } as never, 'road'); void goalsOf
const r = layLeg(isle, j).level.road!
for (const n of r.jeeps) console.log(JSON.stringify({ at: n.at, yaw: n.yaw, wants: n.wants?.what, door: onJeep(n, { ahead: 0, right: -2 }) }))
console.log(JSON.stringify(r.ends), JSON.stringify(r.blocks))
