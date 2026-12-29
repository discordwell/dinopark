/**
 * Which of his zones take the animal in his hand: with ground for its pen that keepers reach, with a pen of its size that stands empty, or with a field it may live in; and the best place for a pen of its
 * own among them. On 2026-12-29 one who had pressed "Move to another zone" was shown the best place in the zone it came from, and found another by looking for one himself. The same of a house in his hand:
 * the zones with ground for it.
 */
import type { HeartId } from '../data/areas.ts'
import { better } from '../frontback/facing.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { emptyPens } from './empty.ts'
import { bestOf, fitsFed, type InHand, type Place } from './places.ts'
import { LENT_M } from './site.ts'
import type { Isle } from './state.ts'

export interface Takers {
  readonly zones: readonly HeartId[]
  readonly best: { readonly area: HeartId; readonly place: Place } | null
}
/** What is in the hand over each zone; and the acts that put it into a field or an empty pen there, null where it can be put into none. */
export interface Carried {
  readonly over: (area: HeartId) => InHand
  readonly field: (area: HeartId, range: number) => AreaAct | null
  readonly empty: (area: HeartId, pen: number) => AreaAct | null
}
/** Places looked at whole in each zone, and in the one that has the best. */
const LOOKS = { each: 6, best: 40 } as const

/** `not`: the zone it is to leave. In small steps, as the search for a place is (places.ts). */
export function* takersOf(poor: Isle, not: HeartId | null, { over, field, empty }: Carried): Generator<void, Takers> {
  const isle: Isle = { ...poor, cashM: LENT_M }, zones: HeartId[] = [], ok = (a: AreaAct | null): boolean => a !== null && areaAct(isle, a).ok
  let top: { readonly area: HeartId; readonly place: Place } | null = null
  for (const a of isle.areas) {
    if (a.id === not) continue
    const hand = over(a.id), lives = 'pen' in hand.part, ground = !lives || fitsFed(isle, a, hand)
    yield
    const place = ground ? yield* bestOf(isle, a.id, hand, LOOKS.each) : null
    if (lives ? ground || emptyPens(a.site).some((g) => ok(empty(a.id, g.id))) || a.ranges.some((r) => ok(field(a.id, r.id))) : place) zones.push(a.id)
    if (place && (!lives || place.way.fed > 0) && (!top || better(place.way, top.place.way) > 0)) top = { area: a.id, place }
  }
  const more = top && (yield* bestOf(isle, top.area, over(top.area), LOOKS.best))
  return { zones, best: top && more && better(more.way, top.place.way) > 0 ? { area: top.area, place: more } : top }
}
