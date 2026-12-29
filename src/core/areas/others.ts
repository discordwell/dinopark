/**
 * Whose the plots are that lie in a zone's frame and are not that zone's. What he builds goes into the zone he is in, and nowhere else; of a plot of his next zone the page said "Not your land
 * yet.", under his own net (the strangers' pictures 62 and 66, 2026-12-29).
 */
import type { HeartId } from '../data/areas.ts'
import type { FbPark } from '../frontback/park.ts'
import { blockOf, blockSquares, holders } from '../squares/zones.ts'
import { areaName, zoneOn, type Isle } from './state.ts'

/** By plot of the frame of `id`: what is said (`says`) of the other zone of his that has it, or null. */
export function othersOf(isle: Pick<Isle, 'areas'>, id: HeartId, says: (zone: string) => string): readonly (string | null)[] {
  const has = holders(isle.areas.map(zoneOn))
  return blockSquares(blockOf(id)).map((q) => { const whose = has.get(q); return whose === undefined || whose === id ? null : says(areaName(isle, whose)) })
}
/** The ground a zone lends its rides and its garden (site.ts `lent`), which then can name them. */
export const amongOthers = (isle: Pick<Isle, 'areas'>, id: HeartId, park: FbPark, says: (zone: string) => string): FbPark => (park.about ? { ...park, about: { ...park.about, others: othersOf(isle, id, says) } } : park)
