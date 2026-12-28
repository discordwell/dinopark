/**
 * R434, 650 (playtest day-7, of the hall under the stables: "one trestle has no saddle, a girth hangs over it, scrapes in the straw lead away: somebody took that saddle in a hurry and rode. Nobody says a word of it ... Cared about: the rider
 * and the beast he took (unknown)"): the beast is met once in the night, and is home in the morning.
 */
import { expect, it } from 'vitest'
import { rodeHome, withDeeds } from '../areas/deeds.ts'
import { saddlesOf } from '../areas/ride.ts'
import { playIsle } from '../areas/play.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { kindOf } from '../data/areas.ts'
import { startJourney } from './areas.ts'
import { nightDeeds } from './deeds.ts'
import { leftAs } from './gates.ts'
import { layLeg, legAfter } from './legs.ts'

it('one of his that the grooms can saddle is gone from its pen in the stables, stands on the road out of them with the saddle on, and is home in the morning', () => {
  // An island of squares: from 2026-12-27 to 28 nobody rode away on one, for the stables were asked for by their kind (`areaOf(isle, 'stables')`).
  const isle = [5, 6, 7, 8, 9, 10, 11, 12].map((n) => () => playIsle(n, landingZoo(n), 'squares', 18).isle).reduce<Isle | null>((found, play) => { if (found) return found; const i = play(), { rode, areas } = startJourney(i); return rode !== undefined && areas.includes(rode.area) ? i : null }, null)!
  const j = startJourney(isle), rode = j.rode!, id = rode.area, stables = areaOf(isle, id)!
  expect(kindOf(id)).toBe('stables')
  expect(saddlesOf(stables).pens).toContain(rode.pen)
  expect(stables.site.pens.find((p) => p.id === rode.pen)!.name).toBe(rode.name)
  const seen = [...j.areas.filter((a) => a !== id).slice(0, 1), id], there = { ...j, seen, done: seen.slice(0, 1), leg: { kind: 'area' as const, area: id, had: j.hunters! } }
  const act = layLeg(isle, there), its = act.level.animals.find((a) => (a.pen as number) === rode.pen)!
  expect(its.away).toBe(true)
  expect(act.breach.actors.some((a) => (a.pen as number | null) === rode.pen)).toBe(false)
  // Somebody rode it out by its gate: the morning has no fence of it to mend.
  const left = leftAs(act, id)
  expect(left.broken).not.toContain(rode.pen)
  const road = legAfter(isle, { ...there, done: seen, past: [left] }, 'road'), on = road.leg.kind === 'road' ? road.leg.road.field!.his : []
  expect(on.filter((h) => h.saddled)).toEqual([{ ...rode }])
  expect(layLeg(isle, road).level.road!.field!.his.some((h) => h.saddled && h.name === rode.name)).toBe(true)
  // Only on that road; and the head groom has something to say of it only where he met it.
  const next = legAfter(isle, { ...road, seen: [...seen, 'landing'], past: [left] }, 'road')
  expect(next.leg.kind === 'road' && next.leg.road.field!.his.some((h) => h.saddled)).toBe(false)
  const card = { fates: [], there: [] }, day = isle.day
  expect(rodeHome(withDeeds(isle, nightDeeds(isle, road, card, day)))).toBeNull()
  expect(rodeHome(withDeeds(isle, nightDeeds(isle, { ...road, rode: { ...rode, met: true } }, card, day)))).toEqual({ area: id, pen: rode.pen, name: rode.name })
}, 300_000)
