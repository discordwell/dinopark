import { square } from '../geom/exactMath.ts'
import { HEART, SQUARE_M, zoneOf, type HeartId, type Kind } from './areas.ts'
/** The roads as they run on the island, round the areas and up to each one's halt, metres: the day's picture has them (game/areas/areasScene.ts) and so has the night's second sheet (paper/isle.ts). */
export const ISLE_ROADS: readonly (readonly (readonly [x: number, z: number])[])[] = [
  [[120, 560], [120, 505], [800, 505], [1000, 555], [1675, 555], [1675, 800], [1746, 800]],
  [[800, 505], [800, 832], [876, 832]],
  [[800, 832], [800, 1120], [348, 1120], [348, 1186]],
  [[800, 1120], [905, 1190], [1675, 1190], [1675, 800]],
  [[1400, 1190], [1400, 1258]],
  [[600, 505], [600, 444]],
  [[1450, 555], [1450, 484]],
  [[1675, 555], [1760, 490], [2290, 490], [2290, 424]],
  [[1675, 1100], [2520, 1100], [2520, 880], [2690, 880]],
  [[2240, 1100], [2240, 1166]],
]

/** Where each area's halt is on them, by its entrance as the sheet prints it. */
export const ISLE_HALTS: Readonly<Record<Kind, readonly [x: number, z: number]>> = {
  landing: [120, 560], aviary: [600, 444], high: [1450, 484], woods: [2290, 424], stables: [876, 832], hatchery: [1746, 800], safari: [348, 1186], townroad: [2240, 1166],
}
const CELL_M = 24, OFF = 10
/** The halt of an area on its road: the plan's, or before the entrance of a zone with a place of its own. */
export function haltAt(id: HeartId): readonly [x: number, z: number] {
  const { kind, at } = zoneOf(id)
  if (at === null) return ISLE_HALTS[kind]
  const { x, y, turn } = HEART[kind].halt, mid = { x: at.x * SQUARE_M + (x + 1) * CELL_M, z: at.y * SQUARE_M + (y + 1) * CELL_M }, out = CELL_M + OFF
  return [mid.x + (turn === 'east' ? -out : turn === 'west' ? out : 0), mid.z + (turn === 'south' ? -out : turn === 'north' ? out : 0)]
}
/** The plan's roads, and for each of these zones that has a place of its own one more, from its halt straight to the nearest of the plan's. */
export function isleRoads(ids: readonly (HeartId | 'town')[]): readonly (readonly (readonly [x: number, z: number])[])[] {
  const more = ids.flatMap((id) => {
    if (id === 'town' || zoneOf(id).at === null) return []
    const [x, z] = haltAt(id)
    let best = { d: Infinity, x, z }
    for (const l of ISLE_ROADS) for (let i = 1; i < l.length; i++) {
      const [ax, az] = l[i - 1]!, [bx, bz] = l[i]!, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (square(bx - ax) + square(bz - az)))), p = { x: ax + (bx - ax) * k, z: az + (bz - az) * k }, d = square(p.x - x) + square(p.z - z)
      if (d < best.d) best = { d, ...p }
    }
    return [[[x, z], [best.x, best.z]] as const]
  })
  return more.length === 0 ? ISLE_ROADS : [...ISLE_ROADS, ...more]
}
