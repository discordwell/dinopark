import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { layFinds } from '../../src/core/journey/finds.ts'
const isle = playIsle(3, landingZoo(3), 'sensible', 22, { desk: 'good' }).isle, j0 = startJourney(isle)
for (const a of j0.areas) {
  let t = performance.now()
  const { level } = layLeg(isle, a === 'landing' ? j0 : { ...j0, seen: ['landing', a], done: ['landing'], leg: { kind: 'area', area: a } } as never)
  const all = performance.now() - t
  t = performance.now(); layFinds(level, ['lamp']); const one = performance.now() - t
  t = performance.now(); layFinds(level, ['lamp', 'radio']); console.log(a, 'laid', (all / 1000).toFixed(1), 's; the finds', (one / 1000).toFixed(2), 's, two of them', ((performance.now() - t) / 1000).toFixed(2), 's; hatches', level.rooms!.flatMap((r) => r.hatches).length)
}
