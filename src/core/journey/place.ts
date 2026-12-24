/** Where a goal of the night lies on the island. On its own, for the night's rules read it (roadLies.ts) and must not bring the day's with it. */
import type { Goal } from '../../contract/journey.ts'
import { TOWN, areaSpec } from '../data/areas.ts'
import type { Vec2 } from '../geom/vec2.ts'

/** A place on the island, metres: an area's middle, or the town. */
export const placeOnIsle = (g: Goal): Vec2 => {
  if (g === 'town') return { x: TOWN.x, z: TOWN.z }
  const s = areaSpec(g)
  return { x: s.x + 360, z: s.z + 240 }
}
