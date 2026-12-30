/**
 * How restless an animal is goes with it, into its crate and out of it, within a zone and into another one (the coordinating session, 2026-12-29). A move had set it back to nothing, so that $1M and a new
 * pen did for a strong fence. What the new pen makes better counts from there on, as for any pen (running/unrest.ts).
 */
import type { HeartId } from '../data/areas.ts'
import type { Isle } from './state.ts'

/** `at`: its unrest; `named`: for how many ticks the Threat window has named it; `first`: it is the one that is owed him as the island's first. */
export interface ItsUnrest { readonly at: number; readonly named?: number | undefined; readonly first?: true | undefined }

const its = (area: HeartId, pen: number) => (u: { readonly area: HeartId; readonly pen: number }): boolean => u.area === area && u.pen === pen

/** That of the animal in a pen; null where it has none, and is owed to nobody. */
export function itsUnrest(isle: Isle, area: HeartId, pen: number, tick: number): ItsUnrest | null {
  const u = isle.unrest?.find(its(area, pen)), first = isle.first !== undefined && its(area, pen)(isle.first)
  return u || first ? { at: u?.at ?? 0, ...(u?.since === undefined ? {} : { named: tick - u.since }), ...(first ? { first: true as const } : {}) } : null
}

/** No pen's id: the one that is owed him sits in a crate, and nobody else is chosen for it meanwhile. */
const IN_A_CRATE = -1
/** The island with this for whoever lives in the pen from now on, in place of what was there. */
export function withItsUnrest(isle: Isle, area: HeartId, pen: number, u: ItsUnrest | null | undefined, tick: number): Isle {
  const here = its(area, pen), rest = isle.unrest?.filter((x) => !here(x)) ?? [], now = u && u.at > 0 ? [...rest, { area, pen, at: u.at, ...(u.named === undefined ? {} : { since: tick - u.named }) }] : rest
  const first = u?.first ? { area, pen } : isle.first && here(isle.first) ? { area, pen: IN_A_CRATE } : isle.first
  return { ...isle, ...(isle.unrest || now.length ? { unrest: now } : {}), ...(first ? { first } : {}) }
}
