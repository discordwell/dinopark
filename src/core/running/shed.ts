/**
 * What comes to the zoo's garden, one kind a morning (R309): a new one each day, in the order of SHED.then, but for those
 * that wait until something calls for them. The assistant says it, once, and the tile stands in the Garden tab.
 */
import { SHED, type SceneryKind } from '../data/scenery.ts'
import type { FbPark } from '../frontback/park.ts'
import { STAR_ROUND } from '../frontback/rules.ts'

/** What a kind waits for: the rack for keepers to fill it, the wall for guests who mind the works. */
const CALLED_FOR: Readonly<Partial<Record<SceneryKind, (park: FbPark) => boolean>>> = {
  rack: (park) => park.round >= STAR_ROUND.kept,
  wall: (park) => park.round >= STAR_ROUND.unspoilt,
}

/** The kind this morning brings, or null: there is no animal yet, or everything has come. */
export function shedBrings(park: FbPark): SceneryKind | null {
  const { shed } = park
  if (!shed || !park.pens.length) return null
  return SHED.then.find((k) => !shed.includes(k) && (CALLED_FOR[k]?.(park) ?? true)) ?? null
}
