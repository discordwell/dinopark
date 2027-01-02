/** What lies shut off the night's roads (roadStubs.ts), road by road as he goes, on islands played by day. */
import { expect, it } from 'vitest'
import type { Journey, RoadSpec, RoadStub } from '../../contract/journey.ts'
import { distance, lerp, type Vec2 } from '../geom/vec2.ts'
import { isleWith, untilSeen } from '../testing/isleWith.ts'
import { goalsOf } from './areas.ts'
import { cutJourney, legAfter } from './legs.ts'
import { waysFor } from './place.ts'
import { offLine } from './roadLine.ts'
import { roadLies } from './roadLies.ts'

/** The roads of a night in which he takes the first arm each time. */
function roadsOf(j0: Journey, isle: Parameters<typeof legAfter>[0]): RoadSpec[] {
  const out: RoadSpec[] = []
  for (let j: Journey | undefined = j0; j !== undefined;) {
    const on: Journey = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] }, 'road'), [to] = goalsOf(on)
    if (on.leg.kind === 'road') out.push(on.leg.road)
    j = to === undefined || to === 'town' ? undefined : legAfter(isle, on, to)
  }
  return out
}
/** Whether a printed way goes along what is shut, from the junction on. */
const goesAlong = (way: readonly Vec2[], { printed: { from, to } }: RoadStub): boolean => [5, 15].every((m) => offLine(way, lerp(from, to, m / distance(from, to))).d < 0.5)

// Newcomer B, 2027-01-02: a mast and wire across the arm with the board TOWN GATE, the road struck out on his map; and on the last road, along the same piece, nothing lay there.
it('shuts on no road what leads to the town or to an area he has still to see to, and leaves to his pen nothing he came along', () => {
  let shut = 0, struck = 0, behind = 0
  untilSeen(5, (n) => {
    const isle = isleWith((i) => i.areas.length >= 4, 14, n), roads = roadsOf(cutJourney(isle)!.act.journey!, isle)
    roads.forEach((spec, k) => {
      const ways = waysFor(spec), ahead = roads.slice(k + 1).map((r) => ways.between(r.from, r.to[0]!)), came = spec.came!.slice(1).map((a, i) => ways.between(spec.came![i]!, a))
      for (const s of roadLies(spec).stubs) {
        shut++
        expect(ahead.filter((w) => goesAlong(w, s)), `island ${isle.seed}, road ${k + 1}: shut toward ${s.to}, and a later road goes along it`).toEqual([])
        const his = came.some((w) => goesAlong(w, s))
        expect(s.came === true, `island ${isle.seed}, road ${k + 1}: what is shut toward ${s.to} is ${his ? '' : 'not '}a road he came along`).toBe(his)
        if (his) behind++; else struck++
      }
    })
  }, () => shut >= 6 && behind > 0 && struck > 0, 'six shut roads, one of them behind him and one not', 12)
}, 120_000)
