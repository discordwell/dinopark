import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
for (const [seed, days] of [[5,16],[2,16],[2,36],[3,22],[4,22]] as const) {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', days).isle
  for (const a of isle.areas) {
    try {
    const c = cutArea(isle, a.id as never); if (!c) { console.log(seed, days, a.id, 'no cut'); continue }
    const n = withOneNight(c.act, { built: c.park })
    const r = n.level.rooms ?? []
    console.log(seed, days, a.id, 'pens', a.site.pens.length, 'ranges', a.ranges.length, 'packs', n.level.packs.length, 'zones', r.length, r.map((z) => z.hatches.map((h) => (h.stall ? 'STALL:' : '') + h.hold).join('/')).join(' | '), 'houses', n.level.houses?.houses.length ?? 0)
    } catch (e) { console.log(seed, days, a.id, 'THROWS', String((e as Error).stack).slice(0, 600)) }
  }
}
