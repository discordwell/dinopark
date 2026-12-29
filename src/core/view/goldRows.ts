/**
 * The squares in gold where a hedge, a wall or trees would hide the works from a pen's guests: all that are wanted, from the first, and the same ones till they are filled. The best row was
 * looked for anew after every hedge, so that other squares were gold each time, and nobody could tell how many it takes (2026-12-29).
 */
import type { Put } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import type { FbPark } from '../frontback/park.ts'
import { laidOn, refusedAt } from '../frontback/pieces.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { railOf } from '../frontback/scenery.ts'
import { screenFor } from '../frontback/screen.ts'
import { hypot2 } from '../geom/exactMath.ts'

/** Whose guests it is for, and what is still to be laid of it. */
export interface GoldRow { readonly pen: number; readonly name: string; readonly put: readonly Put[] }
export interface GoldRows {
  /** The row for the pen he has asked for, as long as its guests see the works; else for the one nearest this point. */
  at(park: FbPark, point: { readonly x: number; readonly z: number }, asked?: number | null): GoldRow | null
}

export function createGoldRows(): GoldRows {
  const rows = new Map<number, { readonly whole: readonly Put[]; readonly sees: ReadonlySet<number>; of: FbPark; left: GoldRow }>()
  const rowOf = (park: FbPark, pen: number, name: string, sees: readonly number[]): GoldRow | null => {
    const was = rows.get(pen)
    if (was?.of === park) return was.left
    if (was && sees.every((c) => was.sees.has(c))) {
      const stands = laidOn(park.decor, false), left = was.whole.filter((p) => stands.get(p.spot)?.kind !== p.kind)
      if (left.length && left.every((p) => !refusedAt(park, p))) {
        // The same list while it is the same: what is worked out for it is kept by it.
        rows.set(pen, { ...was, of: park, left: left.length === was.left.put.length && name === was.left.name ? was.left : { pen, name, put: left } })
        return rows.get(pen)!.left
      }
    }
    const row = screenFor(park, pen)
    if (!row) { rows.delete(pen); return null }
    const left = { pen, name, put: row.put }
    rows.set(pen, { whole: row.put, sees: new Set(sees), of: park, left })
    return left
  }
  return {
    at(park, point, asked = null) {
      if (park.round < STAR_ROUND.unspoilt) return null
      const seen = reading(park).pens.filter((p) => p.kept && p.spoiledBy.length)
      const far = (p: (typeof seen)[number]): number => { const r = railOf(p.pen); return hypot2(r.x - point.x, r.z - point.z) }
      for (const p of seen.map((p) => ({ p, d: p.pen.id === asked ? -1 : far(p) })).sort((a, b) => a.d - b.d)) { const row = rowOf(park, p.p.pen.id, p.p.pen.name, p.p.spoiledBy); if (row) return row }
      return null
    },
  }
}
/** Whether this is a piece such a row may be of. */
export const fillsGold = (kind: string): kind is 'hedge' | 'wall' | 'trees' => kind === 'hedge' || kind === 'wall' || kind === 'trees'
