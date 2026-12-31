/**
 * Whose the plots are that lie in a zone's frame and are not that zone's. What he has in his hand is for one zone, the one he points at (game/areas/handZone.ts); over the line into the next
 * of his it does not reach, and of a plot there the page had said "Not your land yet." (the strangers' pictures 62 and 66, 2026-12-29).
 */
import type { HeartId } from '../data/areas.ts'
import type { FbPark } from '../frontback/park.ts'
import { blockOf, blockSquares, holders } from '../squares/zones.ts'
import { zoneOn, type Isle } from './state.ts'

/** By plot of the frame of `id`: `says` where another zone of his has it, or null. */
export function othersOf(isle: Pick<Isle, 'areas'>, id: HeartId, says: string): readonly (string | null)[] {
  const has = holders(isle.areas.map(zoneOn))
  return blockSquares(blockOf(id)).map((q) => { const whose = has.get(q); return whose === undefined || whose === id ? null : says })
}
/** The ground a zone lends its rides and its garden (site.ts `lent`), which then know of them. */
/** `called`: what the page calls a thing of its own. */
export const amongOthers = (isle: Pick<Isle, 'areas'>, id: HeartId, park: FbPark, says: string, called?: (owner: number) => string | null): FbPark => (park.about ? { ...park, about: { ...park.about, others: othersOf(isle, id, says), ...(called ? { called } : {}) } } : park)
