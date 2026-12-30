/** Of the zones whose hall has a way of its own (data/waysIn.ts): metres from the zone's yard to that way's mouth, beside what the way is to be long, for a hall that is to lie under the yard. node tools/areas/ownWays.ts 1-24 */
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { kindOf } from '../../src/core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import { WAY_LAID, WAY_OF } from '../../src/core/data/waysIn.ts'
import { TROLLEY } from '../../src/core/data/trolley.ts'
import { xOf, yOf } from '../../src/core/frontback/park.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'

const [from, to] = (process.argv[2] ?? '1-24').split('-').map(Number) as [number, number], had = new Map<string, number[]>()
for (let seed = from; seed <= to; seed++) {
  const isle = playIsle(seed, landingZoo(seed), 'squares', 20, { desk: 'good' }).isle, j = startJourney(isle)
  for (const [n, id] of j.areas.entries()) {
    const way = WAY_OF[kindOf(id)]
    if (way === undefined) continue
    const site = isle.areas.find((a) => a.id === id)!.site, yard = site.buildings.find((b) => b.kind === 'lab')!, { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } })
    const mouth = level.rooms?.[0]?.pens.find((h) => h.own !== undefined)?.gate.inside ?? (way === 'cable' ? level.rooms?.[0]?.room.at : undefined)
    if (mouth === undefined) continue
    had.set(way, [...(had.get(way) ?? []), Math.round(distance(mouth, { x: (xOf(yard.corner) + 1) * M, z: (yOf(yard.corner) + 1) * M }))])
  }
}
for (const [way, all] of had) console.log(`${way}: ${all.length} zones, metres from the yard ${all.sort((a, b) => a - b).join(' ')}${way === 'cable' ? '; the hall lies under the cable\'s end' : `; its way is to be ${WAY_LAID.long[way as keyof typeof WAY_LAID.long].join(' to ')} m`}`)
console.log(`trolley from ${TROLLEY.least} m`)
