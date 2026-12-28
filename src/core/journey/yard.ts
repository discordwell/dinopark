/** R433: the young one of the hatchery's hall is somebody: one of the player's own yard, by its name and in its colours, where he has one there that is not grown. Pure. */
import type { BreachLevel } from '../../contract/level.ts'
import { cryingOne } from '../areas/crying.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { kindOf, type HeartId } from '../data/areas.ts'

export function yardIn(isle: Pick<Isle, 'areas'>, area: HeartId): Pick<BreachLevel, 'yard'> {
  const y = kindOf(area) === 'hatchery' ? cryingOne(areaOf(isle, area)?.brood) : undefined
  return y === undefined ? {} : { yard: { species: y.species, name: y.name, who: y.who, genes: y.genes, ...(y.coat ? { coat: y.coat } : {}) } }
}
