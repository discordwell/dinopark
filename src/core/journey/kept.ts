/** R413: whom of his men each of an area's animals has to look after it by day (areas/carers.ts), those that got away too. One nobody looks after is not among them. Pure. */
import type { LovedPen } from '../../contract/journey.ts'
import { emptyPens } from '../areas/empty.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import { penId } from '../ids.ts'

export function keptIn(isle: Pick<Isle, 'areas'>, area: HeartId): readonly LovedPen[] {
  const site = areaOf(isle, area)?.site
  return site === undefined ? [] : [...site.pens, ...emptyPens(site).map((g) => g.empty.pen)].flatMap((p) => (p.carer === undefined ? [] : [{ pen: penId(p.id), species: p.species, name: p.name, carer: p.carer }]))
}
