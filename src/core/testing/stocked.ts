/** Tests and tools only: an area the scripted player has not opened, as it is when one has: with a pen of his in it or some, for a hall that has no house over it (the woods, the town road) is his pens' alone. */
import type { HeartId } from '../data/areas.ts'
import { TURNS, W, H } from '../frontback/park.ts'
import { onSite, newArea } from '../areas/site.ts'
import type { Area } from '../areas/state.ts'

export function stocked(seed: number, id: HeartId, pens = 1): Area {
  let area = newArea(seed, id, 0)
  for (let corner = W * 6; corner < W * H && pens > 0; corner++) for (const turn of TURNS) {
    const out = onSite(area, { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' }, 0)
    if (out.ok) { area = out.area; pens--; break }
  }
  if (pens > 0) throw new Error(`${pens} more pens do not stand in ${id}`)
  return area
}
