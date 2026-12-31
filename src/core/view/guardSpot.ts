/**
 * Where a further security station has guards at an animal of the zoo soonest (2026-12-31: beside "The first escape always comes" stood a fence, which does nothing against it, and nobody named the station that does). By
 * the control screen's own seconds (control/soon.ts), and fetched with it: nothing here comes with the page. The island looks for its own (areas/soonOn.ts `stationHelps`, areas/places.ts).
 */
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { cellMiddle, squareAt } from '../control/ground.ts'
import { guardsIn, guardsWith, roadsTo, type Comes } from '../control/soon.ts'
import { N, TURNS, endsOf, type FbPark, type Turn } from '../frontback/park.ts'
import { richOf } from './bestTurn.ts'
import { heldThere, type Held } from './fbView.ts'

export interface GuardSpot { readonly corner: number; readonly turn: Turn; readonly priceM: number; /** Seconds till guards are there, as it is and with the station here. */ readonly now: number; readonly then: number }
const STATION: Held = { kind: 'part', part: { type: 'building', kind: 'station' } }
/** Places that take one, by the shortest road, that are worked out whole; and the seconds it has to save. */
const WHOLE = 8, SOONER = 5

const kept = new WeakMap<FbPark['kind'], Map<string, GuardSpot | null>>()
/** Null where none has them there a good deal sooner. `by`: the next alarm, as the control screen will have it. The purse is not asked. */
export function guardSpot(park: FbPark, pen: number, by: Comes): GuardSpot | null {
  let of = kept.get(park.kind)
  if (!of) kept.set(park.kind, (of = new Map()))
  const key = `${pen}:${park.pens.length}:${park.buildings.length}:${park.round}:${by.seed}`
  let out = of.get(key)
  if (out === undefined) of.set(key, (out = find(richOf(park), pen, by)))
  return out
}
function find(rich: FbPark, pen: number, by: Comes): GuardSpot | null {
  const now = guardsIn(rich, pen, by).seconds, from = roadsTo(rich, pen, by), places: { readonly corner: number; readonly turn: Turn; readonly road: number }[] = []
  for (const turn of TURNS) for (let corner = 0; corner < N; corner++) {
    const door = endsOf(corner, BUILDING_SIDE, turn).front, road = door < 0 ? Infinity : from[squareAt(cellMiddle(door))]!
    if (now - road > SOONER) places.push({ corner, turn, road })
  }
  let top: GuardSpot | null = null, whole = 0
  for (const { corner, turn } of places.sort((a, b) => a.road - b.road || a.corner - b.corner)) {
    const { preview } = heldThere(rich, STATION, corner, turn)
    if (!preview.ok) continue
    const then = guardsWith(rich, preview.after, pen, by).seconds
    if (now - then > SOONER && (!top || then < top.then - 1 || (then < top.then + 1 && preview.priceM < top.priceM))) top = { corner, turn, priceM: preview.priceM, now, then }
    if (++whole >= WHOLE) break
  }
  return top
}
/** Seconds till guards are at each pen that a station set down so changes, the most first. */
export const soonerWith = (park: FbPark, after: FbPark, by: Comes): readonly { readonly pen: number; readonly now: number; readonly then: number }[] =>
  park.pens.flatMap(({ id }) => { const now = guardsIn(park, id, by).seconds, then = guardsWith(park, after, id, by).seconds; return Math.round(now) === Math.round(then) ? [] : [{ pen: id, now, then }] }).sort((a, b) => (b.now - b.then) - (a.now - a.then))
