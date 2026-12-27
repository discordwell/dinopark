/**
 * What of an area's ground a house hides from the view, which looks at it from one side only (areasScene.ts): whoever has a name and runs loose keeps to where it can be seen
 * (day-7, D378: "Robin and later Rusty stand behind or inside the feed store, only the name shows"). Nothing but the plan is drawn by it.
 */
import { standsOf } from '../../core/areas/night.ts'
import type { Area } from '../../core/areas/state.ts'
import { BUILDING_SIDE } from '../../core/data/frontBack.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { xOf, yOf } from '../../core/frontback/park.ts'

/** The ground a house stands on, metres of the area, and how high it is drawn. */
export interface House { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly high: number }
/** Metres to the roof of a keepers' yard, a station and what else is two squares by two; what is lower than `least` hides nobody. */
const HIGH = { building: 24, least: 9 } as const
/** The view comes down at thirty degrees along the diagonal: so many metres east and south of a place a house one metre higher still covers it. */
export const COVERS = Math.sqrt(3) / Math.SQRT2

const kept = new WeakMap<Area, readonly House[]>()
export function housesOf(area: Area): readonly House[] {
  let out = kept.get(area)
  if (!out) kept.set(area, (out = [
    ...area.site.buildings.map((b): House => ({ x0: xOf(b.corner) * M, z0: yOf(b.corner) * M, x1: (xOf(b.corner) + BUILDING_SIDE) * M, z1: (yOf(b.corner) + BUILDING_SIDE) * M, high: HIGH.building })),
    ...standsOf(area).filter((s) => s.highM >= HIGH.least && s.what !== 'net' && s.what !== 'strip').map((s): House => ({ x0: s.x * M, z0: s.y * M, x1: (s.x + s.w) * M, z1: (s.y + s.d) * M, high: s.highM })),
  ]))
  return out
}
/** Whether the middle of something so tall is hidden there by one of them. */
export const isBehind = (houses: readonly House[], x: number, z: number, tall: number): boolean =>
  houses.some((h) => { const from = Math.max(0, h.x0 - x, h.z0 - z), to = Math.min(h.x1 - x, h.z1 - z); return from <= to && from <= (h.high - tall / 2) * COVERS })
