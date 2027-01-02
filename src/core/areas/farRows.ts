/**
 * What the gondolas from zone to zone do for the zones they join (notes/design/13, "From zone to zone"): who goes on from one to the other, and who comes to ride. Those who come to ride are counted in
 * the zones it has a station in, the same number in each, and so is what it costs to run: nothing of it is counted twice. Pure.
 */
import { PEN, ROAD, type HeartId } from '../data/areas.ts'
import { lineUpkeepM } from '../frontback/rides.ts'
import type { RideReading } from '../frontback/rideSight.ts'
import { reachShare, wordShare } from '../running/sights.ts'
import { farName } from './farGround.ts'
import { readFar } from './farRead.ts'
import type { LineRow } from './reading.ts'
import type { FarLine, Isle } from './state.ts'

/** The zones a line has a station in, each once, in the order it comes to them. */
export const stopsIn = (l: Pick<FarLine, 'posts'>): readonly HeartId[] => [...new Set(l.posts.flatMap((p) => (p.post.what === 'station' ? [p.zone] : [])))]

/** The share of guests who go on from one zone to another by lines alone, by as few of them as lead there: ROAD.line for each; absent where none do. */
function byLines(open: readonly FarLine[]): ReadonlyMap<HeartId, ReadonlyMap<HeartId, number>> {
  const beside = new Map<HeartId, Set<HeartId>>(), out = new Map<HeartId, ReadonlyMap<HeartId, number>>()
  for (const l of open) { const zones = stopsIn(l); for (const z of zones) beside.set(z, new Set([...(beside.get(z) ?? []), ...zones])) }
  for (const from of beside.keys()) {
    const far = new Map([[from, 1]]), queue = [from]
    for (const z of queue) for (const n of beside.get(z) ?? []) if (!far.has(n)) { far.set(n, far.get(z)! * ROAD.line); queue.push(n) }
    out.set(from, far)
  }
  return out
}
/** The share of guests who go on from one zone to another as the lines stand: by the road, or by one line or several (ROAD.line each), with the road to its station and from it where they sleep or go beside it. */
export function sharesOn({ far }: Pick<Isle, 'far'>, road: (from: HeartId, to: HeartId) => number): (from: HeartId, to: HeartId) => number {
  const open = (far ?? []).filter((l) => l.open)
  if (!open.length) return road
  const between = byLines(open)
  return (from, to) => {
    let best = road(from, to)
    if (from !== to) for (const [x, on] of between) for (const [y, share] of on) if (x !== y) best = Math.max(best, road(from, x) * share * road(y, to))
    return best
  }
}

/** One zone's part of one of them: who comes to ride it from there, and what of its upkeep is that zone's. */
export interface FarRow { readonly row: LineRow | null; readonly name: string; readonly costM: number; readonly read: RideReading }
/** What they are to a zone, from whose beds its paths go so many `steps`. */
export function farRows(isle: Isle, zone: HeartId, steps: Int16Array): readonly FarRow[] {
  return (isle.far ?? []).flatMap((l): FarRow[] => {
    const zones = stopsIn(l)
    if (!zones.includes(zone)) return []
    const read = readFar(isle, l), front = l.posts.flatMap((p) => (p.zone === zone && p.post.what === 'station' && steps[p.post.door]! >= 0 ? [p.post.door] : [])).sort((a, b) => steps[a]! - steps[b]!)[0] ?? -1, walk = front >= 0 ? reachShare(steps[front]!) : 0
    return [{ row: l.open ? { id: l.id, front, walk, guests: front >= 0 ? (read.guests / PEN.per / zones.length) * wordShare(walk) : 0, feeM: read.fareM * PEN.per } : null, name: farName(isle, l), costM: lineUpkeepM(l.cabins, true) / zones.length, read }]
  })
}
