/**
 * Near and far (R442): over the pens near by every name stands on its board. From over the whole park only what needs him wears one, and the name of any other is on the
 * pointer.
 */
import type { FbPark, FbPen } from '../../core/frontback/park.ts'
import { gateSigns } from '../../core/frontback/view.ts'
import { NEAR_HALF } from './seam.ts'

/** Where a board hangs, metres of its ground. */
export interface Hangs { readonly x: number; readonly z: number }

const wants = new WeakMap<FbPark, ReadonlySet<number>>()
/** The pens whose board says that something is missing there, or that its fence is down. */
export function wanting(park: FbPark): ReadonlySet<number> {
  let all = wants.get(park)
  if (!all) wants.set(park, (all = new Set([...gateSigns(park).filter((s) => s.lack).map((s) => s.pen), ...park.broken])))
  return all
}

/** The pens whose board is not drawn. `half`: half the height of the view, metres; `seen`: those he points at or has a window of open. */
export const quietPens = (park: FbPark, half: number, seen: readonly (number | null | undefined)[]): readonly FbPen[] => (half <= NEAR_HALF ? [] : park.pens.filter((p) => !wanting(park).has(p.id) && !seen.includes(p.id)))

/** Whether a board hangs at one of these places. */
export const isQuiet = (quiet: readonly Hangs[], at: Hangs): boolean => quiet.some((q) => Math.abs(q.x - at.x) < 0.5 && Math.abs(q.z - at.z) < 0.5)
