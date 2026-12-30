/**
 * Which of his zones take the animal in his hand: with ground for its pen that keepers reach, with a pen of its size that stands empty, or with a field it may live in; and the best place for a pen of its
 * own among them. On 2026-12-29 one who had pressed "Move to another zone" was shown the best place in the zone it came from, and found another by looking for one himself.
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
/** Places looked at whole in each zone, and in the one that has the best; and while that has something to complain of, in the others as well (places.ts `bestOf`). */
const LOOKS = { each: 6, best: 40 } as const

/** `not`: the zone it is to leave. In small steps, as the search for a place is (places.ts). */
export function* takersOf(poor: Isle, not: HeartId | null, { over, field, empty }: Carried): Generator<void, Takers> {
  const isle: Isle = { ...poor, cashM: LENT_M }, zones: HeartId[] = [], ok = (a: AreaAct | null): boolean => a !== null && areaAct(isle, a).ok
  let top: Takers['best'] = null
  const fits: HeartId[] = [], look = function* (id: HeartId, n: number, had: Takers['best']): Generator<void, Takers['best']> {
    const place = yield* bestOf(isle, id, over(id), n, null, n > LOOKS.each)
    return place && place.way.fed > 0 && (!had || better(place.way, had.place.way) > 0) ? { area: id, place } : had
  }
  for (const a of isle.areas) {
    if (a.id === not) continue
    const ground = fitsFed(isle, a, over(a.id))
    yield
    if (ground || emptyPens(a.site).some((g) => ok(empty(a.id, g.id))) || a.ranges.some((r) => ok(field(a.id, r.id)))) zones.push(a.id)
    if (ground) { fits.push(a.id); top = yield* look(a.id, LOOKS.each, top) }
  }
  const first = top?.area
  for (const id of [...fits.filter((x) => x === first), ...fits.filter((x) => x !== first)]) { top = yield* look(id, LOOKS.best, top); if (top?.place.way.faults === 0) break }
  return { zones, best: top }
}
