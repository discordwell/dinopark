/**
 * What comes to the zoo's garden, one kind a morning (R309): a new one each day, in the order of SHED.then, but for those
 * that wait until something calls for them. The assistant says it, once, and the tile stands in the Garden tab.
 */
import { SHED, type SceneryKind } from '../data/scenery.ts'
import { readLines } from '../frontback/line.ts'
import type { FbPark } from '../frontback/park.ts'
import { STAR_ROUND } from '../frontback/rules.ts'

/** What a kind waits for: the rack for keepers to fill it, the wall for guests who mind the works, the roof for a gondola that shows them. */
const CALLED_FOR: Readonly<Partial<Record<SceneryKind, (park: FbPark) => boolean>>> = {
  rack: (park) => park.round >= STAR_ROUND.kept,
  wall: (park) => park.round >= STAR_ROUND.unspoilt,
  roof: (park) => (park.lines ?? []).some((l) => l.open && readLines(park).get(l.id)!.marks.some((m) => m.mark === 'works')),
}

/**
 * What comes at once, the moment it is called for, and waits for no morning: the roof, as the first cabin looks down on a lane. A
 * player tried hedges and blossoms against that for an hour of the zoo's day, and three days later the roof came (day-1, 2026-12-23).
 */
export const shedNow = (park: FbPark): SceneryKind | null => (park.shed && park.pens.length && !park.shed.includes('roof') && CALLED_FOR.roof!(park) ? 'roof' : null)

/** What comes with a kind on the same morning: with the swing the rest of a playground (R439). */
export const comesWith = (kind: SceneryKind): readonly SceneryKind[] => (SHED.along as Readonly<Partial<Record<SceneryKind, readonly SceneryKind[]>>>)[kind] ?? []

/** The kind this morning brings, or null: there is no animal yet, or everything has come. A roof nothing called for comes last. */
export function shedBrings(park: FbPark): SceneryKind | null {
  const { shed } = park
  if (!shed || !park.pens.length) return null
  const left = SHED.then.filter((k) => !shed.includes(k))
  return left.find((k) => CALLED_FOR[k]?.(park) ?? true) ?? (left.length === 1 && left[0] === 'roof' ? 'roof' : null)
}
