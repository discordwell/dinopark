/** Where a thing in hand could stand on an area's ground, before any way is laid to it: what the screen lights. */
import { RESORT } from '../data/areas.ts'
import { BUILDING_SIDE, FB_SPECIES } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { KIND, N, endsOf, groundTakes, isSolid, ringOf, squareCells, type Turn } from '../frontback/park.ts'
import { gateCells } from './site.ts'
import type { Area } from './state.ts'

export type Part = { readonly pen: SpeciesId } | { readonly resort: true } | { readonly building: true }
export const partSide = (p: Part): number => ('pen' in p ? FB_SPECIES[p.pen].side : 'resort' in p ? RESORT.side : BUILDING_SIDE)

/** The corners the part fits at, turned this way; `ignore` is the id of a thing being moved. */
export function fitCorners(area: Area, part: Part, turn: Turn, ignore = -1): number[] {
  const { site } = area
  const side = partSide(part), isPen = 'pen' in part
  const shut = new Set([...(area.ride ?? []), ...gateCells(area)])
  const free = (c: number): boolean => !shut.has(c) && (site.kind[c] === KIND.free || (ignore >= 0 && site.owner[c] === ignore)) && ('resort' in part ? site.terrain[c] === 'open' : groundTakes(site.terrain[c]!, isPen))
  const end = (c: number, own: ReadonlySet<number>): boolean => c >= 0 && !own.has(c) && !shut.has(c) && site.terrain[c] !== 'ridge' && (!isSolid(site.kind[c]!) || (ignore >= 0 && site.owner[c] === ignore))
  const out: number[] = []
  for (let corner = 0; corner < N; corner++) {
    const cells = squareCells(corner, side)
    if (!cells || !cells.every(free)) continue
    if (isPen && ringOf(corner, side).some((c) => site.kind[c] === KIND.pen && !(ignore >= 0 && site.owner[c] === ignore))) continue
    const own = new Set(cells), { front, back } = endsOf(corner, side, turn)
    if (!end(front, own) || (isPen && !end(back, own))) continue
    out.push(corner)
  }
  return out
}

/** Every cell some place it fits at covers. */
export const fitCells = (corners: readonly number[], side: number): number[] => {
  const out = new Set<number>()
  for (const c of corners) for (const q of squareCells(c, side)!) out.add(q)
  return [...out]
}
