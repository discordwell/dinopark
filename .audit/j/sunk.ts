// Every loose round of a laid area: how high it is drawn, and the floors over that spot. node .audit/j/sunk.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { heightOn, surfacesOf } from '../../src/level/built.ts'
const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle, j0 = startJourney(isle)
for (const a of j0.areas) {
  const order = j0.areas.filter((x) => x !== a).slice(0, 1), { level } = layLeg(isle, a === 'landing' ? j0 : { ...j0, seen: [...order, a], done: order, leg: { kind: 'area', area: a } } as never)
  const floors = surfacesOf(level.houses?.houses ?? [])
  for (const r of level.loose ?? []) {
    const on = floors.filter((s) => r.at.x >= s.box.min.x && r.at.x <= s.box.max.x && r.at.z >= s.box.min.z && r.at.z <= s.box.max.z).map((s) => heightOn(s, r.at).toFixed(2))
    console.log(a, r.what, r.rounds, 'at', r.at.x.toFixed(1), r.at.z.toFixed(1), 'drawn at', groundAt(level, r.at).toFixed(2), 'floors', on.join(' ') || '-')
  }
}
