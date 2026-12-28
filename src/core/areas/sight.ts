/**
 * Who can see whom over an area's ground (R277, the hatchery's question): the zoo's own rule (frontback/looksOver.ts) with the heart's houses and the
 * nursery among what stops a look. An animal sees HATCHERY.sight squares from its pen.
 */
import { HATCHERY } from '../data/hatchery.ts'
import { heartOf } from '../data/areas.ts'
import { screensOf, sees, type Screens } from '../frontback/looksOver.ts'
import { N, cellOf, xOf, yOf } from '../frontback/park.ts'
import { PIECE_ID, nurseryCells } from './site.ts'
import type { Area } from './state.ts'

export { clearLine, sees, type Screens } from '../frontback/looksOver.ts'

export function screens(area: Pick<Area, 'id' | 'site' | 'nursery'>): Screens {
  const { pieces } = heartOf(area)
  // A yard with a rail and a strip are looked over.
  const out = screensOf(area.site, (owner) => { const piece = owner >= PIECE_ID ? pieces[owner - PIECE_ID] : undefined; return piece !== undefined && (piece.walls === 'rail' || piece.walls === 'open') })
  // A nursery's lamp room is a house; its yard has a rail.
  if (area.nursery) for (const c of nurseryCells(area.nursery).yard) out.shut[c] = 0
  return out
}

/** Every square seen from these. */
export function seenFrom(by: Screens, from: readonly number[]): Uint8Array {
  const out = new Uint8Array(N), r = HATCHERY.sight
  if (!from.length) return out
  const x0 = Math.min(...from.map(xOf)) - r, x1 = Math.max(...from.map(xOf)) + r, y0 = Math.min(...from.map(yOf)) - r, y1 = Math.max(...from.map(yOf)) + r
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = cellOf(x, y)
    if (c >= 0 && sees(by, from, [c])) out[c] = 1
  }
  return out
}
