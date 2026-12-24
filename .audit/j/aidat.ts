import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { aidPoint } from '../../src/core/breach/power.ts'
const isle = playIsle(3, landingZoo(3), 'sensible', 22, { desk: 'good' }).isle
let j = cutJourney(isle)!.act.journey!
j = legAfter(isle, { ...j, done: ['landing'] } as never, 'road'); j = legAfter(isle, j, goalsOf(j)[0]!)
const { level } = layLeg(isle, j), g = level.way!.town.gate.at
console.log(j.seen, g, level.finds)
console.log(level.stations.filter((s) => s.aid).map((s) => { const p = aidPoint(level, s.cell); return { x: +p.x.toFixed(1), y: p.y, z: +p.z.toFixed(1), d: +Math.hypot(p.x - g.x, p.z - g.z).toFixed(0) } }).sort((a, b) => a.d - b.d))
