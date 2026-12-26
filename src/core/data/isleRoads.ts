import type { HeartId } from './areas.ts'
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
export const ISLE_HALTS: Readonly<Record<HeartId, readonly [x: number, z: number]>> = {
  landing: [120, 560], aviary: [600, 444], high: [1450, 484], woods: [2290, 424], stables: [876, 832], hatchery: [1746, 800], safari: [348, 1186], townroad: [2240, 1166],
}
