/** What a corner (R350) puts on the ground beside its walk, by day and by night: the same plants at the same places (corner.plant, drawn in assets/looks/brochure/corner). */
import type { EntityView, Vec3 } from '../../contract/view.ts'
import { readWear, wearCode } from '../data/corners.ts'

/** How a corner's plant can grow: 0 to 3 low, 4 a bush or a small tree. */
export const PLANT_FORMS = 5
/** What grows at one place of the walk's edge. `k`: which of the square's eight places it is. `low`: nothing there is taller than a step (the night's, where a bush would have to be something to run into). */
export function cornerPlant(key: string, wears: number, at: Vec3, k: number, cell: number, low = false): EntityView[] {
  // Only what shows on a plant is in its variant, so that two corners of one planting share it.
  const shows = wearCode({ ...readWear(wears)!, fence: 0, sign: 0, ink: 0 }), n = (cell * 7 + k * 5) % 11, tall = n === 3 || n === 8, form = tall ? 4 : n % 4
  if (n === 5 || (tall && low)) return []
  return [{ key: `${key}:${shows}:${form}`, asset: 'corner.plant', at, facing: (n * 1.7) % 6.28, clip: null, clipTime: 0, scale: tall ? 0.9 + (n % 3) * 0.08 : 1 + (n % 3) * 0.12, length: null, tint: 'none', variant: shows * PLANT_FORMS + form }]
}
