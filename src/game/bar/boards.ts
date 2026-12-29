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

/** The garden's tray is open: its pieces are what he has come for, and are pressed before all that stands or hangs before them. */
export const furnishes = (): boolean => document.body.dataset.sign === 'garden'
/**
 * The boards not drawn while he may point at a `piece` of the garden (2026-12-29: MABEL came out over the rack in her pen as he pointed at it, and took his click, twice). `over`: the pens he points at, whose
 * names would come for it: not while it is a piece he points at. `before`: whose sign hangs before the piece now; with the garden's tray open that one goes, till he points at something else.
 */
export function createQuiet(): (park: FbPark, half: number, at: { readonly piece: number | null; readonly over: readonly (number | null | undefined)[]; readonly open: number | null; before(): number | null | undefined }) => readonly FbPen[] {
  let aside: { readonly piece: number; readonly pen: number } | null = null
  return (park, half, { piece, over, open, before }) => {
    const pen = piece !== null && furnishes() ? before() : null
    aside = piece !== null && typeof pen === 'number' ? { piece, pen } : aside?.piece === piece && furnishes() ? aside : null
    const quiet = quietPens(park, half, piece === null ? [...over, open] : [open]), gone = aside && !quiet.some((p) => p.id === aside!.pen) ? park.pens.filter((p) => p.id === aside!.pen) : []
    return [...quiet, ...gone]
  }
}

/** Whether a board hangs at one of these places. */
export const isQuiet = (quiet: readonly Hangs[], at: Hangs): boolean => quiet.some((q) => Math.abs(q.x - at.x) < 0.5 && Math.abs(q.z - at.z) < 0.5)
