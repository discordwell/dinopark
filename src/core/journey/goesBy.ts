/**
 * R371: in which area of the night its largest animal goes by before him, to be seen (breach/felt.ts, breach/animals/bigShown.ts). Until 2026-12-28 the lot fell on one of the areas he comes to by road whoever lived there,
 * and only a tyrannosaur went by: on 1 of 40 scripted islands he saw it in his own night. Now it falls among those where one lives that can be shown: the first kind of `FELT.goesBy` that any of them has. Once in a
 * night, and in the first area by road only if no other to come has one; where the ground had no place for it, it is for the next. Decided as the area is laid, from the island and the journey alone.
 */
import type { Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import { FELT, type GoesBy } from '../data/felt.ts'
import { createRng } from '../rng.ts'

/** Whom of those that can be shown an area will have out: the first kind in a pen that no moat keeps. The one somebody rode away on (R434) is not there. */
function willBeOut(isle: Pick<Isle, 'areas'>, area: HeartId, rode: Journey['rode']): GoesBy | undefined {
  const pens = areaOf(isle, area)?.site.pens.filter((p) => p.fence !== 'moat' && !(rode?.area === area && rode.pen === p.id)) ?? []
  return FELT.goesBy.find((s) => pens.some((p) => p.species === s))
}

/** Whether it goes by in the area this leg is, `level` as it is laid. */
export function goesByHere(isle: Pick<Isle, 'areas'>, j: Pick<Journey, 'areas' | 'seen' | 'goneBy' | 'rode'>, level: Pick<BreachLevel, 'byRoad' | 'bigOne' | 'seed'>): boolean {
  if (level.byRoad !== true || j.goneBy === true) return false
  const toCome = j.areas.filter((a) => !j.seen.includes(a)).map((a) => willBeOut(isle, a, j.rode)), its = FELT.goesBy.find((s) => s === level.bigOne?.species || toCome.includes(s))
  if (its === undefined || its !== level.bigOne?.species) return false
  const others = toCome.filter((s) => s === its).length
  if (others === 0) return true
  return j.seen.length > 2 && createRng(level.seed).fork('goesBy').next() < 1 / (others + 1)
}
