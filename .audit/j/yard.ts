import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { shutOff } from '../../src/core/breach/wayThrough.ts'
const isle = playIsle(1, landingZoo(1), 'sensible', 24, { desk: 'good' }).isle, j = cutJourney(isle)!.act.journey!, road = legAfter(isle, { ...j, done: ['landing'] }, 'road'), act = layLeg(isle, legAfter(isle, road, goalsOf(road)[0]!))
const s = shutOff(act.level); console.log(goalsOf(road)[0], 'lab solids', act.level.geometry.colliders.filter((c) => c.id.startsWith('lab:')).length, 'lost', s.lost.map((g) => g.name), 'held', s.held.map((h) => `${h.square} at ${h.at.x},${h.at.z}`))
