/** Whether what is on an area's list has any ground there (D112), money aside: where none of it fits, the area of ours that has some, or what the next one costs. */
import { TURNS } from '../frontback/park.ts'
import { fitCorners, type Part } from './fits.ts'
import { moreLandM, nextLandM } from './landActs.ts'
import type { Area, Isle } from './state.ts'
import type { HeartId } from '../data/areas.ts'

export type NoRoomHere = { readonly in: HeartId } | { readonly nextM: number } | { readonly in: null }

const kept = new WeakMap<Uint8Array, Map<string, boolean>>()
const fits = (area: Area, part: Part): boolean => {
  let of = kept.get(area.site.kind)
  if (!of) kept.set(area.site.kind, (of = new Map()))
  const key = `${JSON.stringify(part)}:${area.ride?.length ?? 0}:${area.sky?.masts.length ?? 0}`
  let out = of.get(key)
  if (out === undefined) of.set(key, (out = TURNS.some((t) => fitCorners(area, part, t).length > 0)))
  return out
}
/** Null while there is room for it here. A keeper yard and a security station do nothing for another zone than their own: for them it is more land for this one, where it can be had. */
export function roomHere(isle: Isle, area: Area, part: Part): NoRoomHere | null {
  if (fits(area, part)) return null
  const own = 'building' in part ? moreLandM(isle, area) : null
  if (own !== null) return { nextM: own }
  const other = 'lookout' in part ? undefined : isle.areas.find((a) => a !== area && fits(a, part)), nextM = nextLandM(isle)
  return other ? { in: other.id } : nextM !== null && !('lookout' in part) ? { nextM } : { in: null }
}
