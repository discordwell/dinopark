// The sixteen lamps nearest an eye in a house: node .audit/j/slots.ts SEED DAYS AREA PLAN X Z
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { placed } from '../../src/level/built.ts'
import { groundAt } from '../../src/core/ground/world.ts'
const [seed, days, a, plan, x, z] = process.argv.slice(2)
const isle = playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', Number(days), { desk: 'good' }).isle, j0 = startJourney(isle)
const act = layLeg(isle, { ...j0, seen: ['landing', a], done: ['landing'], leg: { kind: 'area', area: a } } as never), { level } = act
const h = level.houses!.houses.find((q) => q.plan === plan)!, e = placed(h, { x: Number(x), z: Number(z) })
const v = breachView({ ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, underground: null, inside: null } } }, [])
const near = v.lamps.filter((l) => l.on).map((l) => ({ k: l.key, d: Math.hypot(l.at.x - e.x, l.at.z - e.z), y: l.lightY, g: groundAt(level, l.at), p: l.light?.power, pool: l.light?.pool })).sort((p, q) => p.d - q.d)
console.log('lamps on', near.length)
for (const l of near.slice(0, 22)) console.log(l.d.toFixed(1), l.k, 'y', l.y?.toFixed(1), 'ground', l.g.toFixed(1), l.p, l.pool ?? '')
