import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { groundAt } from '../../src/core/ground/world.ts'
const isle = playIsle(3, landingZoo(3), 'sensible', 22, { desk: 'good' }).isle, j0 = startJourney(isle)
const act = layLeg(isle, { ...j0, seen: ['landing', 'hatchery'], done: ['landing'], leg: { kind: 'area', area: 'hatchery' } } as never)
for (const e of breachView({ ...act, breach: { ...act.breach, opening: null } }, []).entities.filter((x) => x.key.startsWith('find:') || x.key.startsWith('loose:'))) console.log(e.key, e.asset, e.at, 'ground', groundAt(act.level, e.at).toFixed(2), e.clip, e.variant, e.scale)
for (const l of breachView({ ...act, breach: { ...act.breach, opening: null } }, []).lamps.filter((x) => x.key.startsWith('lamp:find:'))) console.log(l.key, l.at, l.lightY, l.on, l.light)
