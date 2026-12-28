/** A party that has walked on from one zone's ground on to the next's (areas/crossOver.ts): who it was there, and how the one zone's corner lies from the other's. Whoever draws it draws the same people going on. */
import type { Party } from './state.ts'

export interface CameOver { readonly as: Party; /** Metres to add to a place of the zone it comes from for the same place in the one it is in now. */ readonly dx: number; readonly dz: number }
const over = new WeakMap<Party, CameOver>()
export const cameOver = (p: Party): CameOver | undefined => over.get(p)
export const goesOver = (from: Party, to: Party, dx: number, dz: number): void => void over.set(to, { as: from, dx, dz })
