/**
 * Which of his zones take the animal in his hand: with ground for its pen that keepers reach, with a pen of its size that stands empty, or with a field it may live in; and the best place for a pen of its
 * own among them. On 2026-12-29 one who had pressed "Move to another zone" was shown the best place in the zone it came from, and found another by looking for one himself. The same of a house in his hand:
 * the zones with ground for it, or of a keeper yard for somebody who is hungry its own zone.
 */
import type { HeartId } from '../data/areas.ts'
import { better } from '../frontback/facing.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { emptyPens } from './empty.ts'
import { bestOf, does, fitsFed, type InHand, type Place } from './places.ts'
import { LENT_M } from './site.ts'
import type { Isle } from './state.ts'

export interface Takers {
  readonly zones: readonly HeartId[]
  readonly best: { readonly area: HeartId; readonly place: Place } | null
}
/** What is in the hand over each zone, null over one it is not for; and the acts that put it into a field or an empty pen there, null where it can be put into none. */
export interface Carried {
  readonly over: (area: HeartId) => InHand | null
  readonly field: (area: HeartId, range: number) => AreaAct | null
  readonly empty: (area: HeartId, pen: number) => AreaAct | null
}
/** Places looked at whole in each zone, and in the one that has the best; and while that has something to complain of, in the others as well (places.ts `bestOf`). */
const LOOKS = { each: 6, best: 40 } as const

/** `not`: the zone it is to leave. In small steps, as the search for a place is (places.ts). */
export function* takersOf(poor: Isle, not: HeartId | null, { over, field, empty }: Carried): Generator<void, Takers> {
  const isle: Isle = { ...poor, cashM: LENT_M }, zones: HeartId[] = [], fits: { readonly id: HeartId; readonly hand: InHand }[] = [], ok = (a: AreaAct | null): boolean => a !== null && areaAct(isle, a).ok
  let top: Takers['best'] = null
  const tops = (area: HeartId, hand: InHand, place: Place | null): void => { if (does(hand, place) && (!top || better(place.way, top.place.way) > 0)) top = { area, place } }
  for (const a of isle.areas) {
    const hand = a.id === not ? null : over(a.id)
    if (!hand) continue
    const lives = 'pen' in hand.part, ground = !lives || fitsFed(isle, a, hand)
    yield
    const place = ground ? yield* bestOf(isle, a.id, hand, LOOKS.each) : null
    // A house has ground there only where one can be built at all.
    const fit = lives ? ground : place !== null
    if (fit || (lives && (emptyPens(a.site).some((g) => ok(empty(a.id, g.id))) || a.ranges.some((r) => ok(field(a.id, r.id)))))) zones.push(a.id)
    if (fit) fits.push({ id: a.id, hand })
    tops(a.id, hand, place)
  }
  const first = (top as Takers['best'])?.area
  for (const { id, hand } of [...fits.filter((x) => x.id === first), ...fits.filter((x) => x.id !== first)]) {
    tops(id, hand, yield* bestOf(isle, id, hand, LOOKS.best, null, true))
    if ((top as Takers['best'])?.place.way.faults === 0) break
  }
  return { zones, best: top }
}
