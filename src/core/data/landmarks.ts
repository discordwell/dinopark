/**
 * What stands by the island's roads by day and by night (R394). "Bought THE TOWN ROAD ... Nothing of that night to be seen, no bridge, no letters ... I had half expected one stone I
 * knew" (day-4, D221). So the last tall thing on every arm of the night's roads, and the first as he comes out of an area's gate, is the one that stands by that area's own road by
 * day: he goes by it on the first morning as by any wind pump. The bridges and the town's gate stand on the day's roads as well. Nothing here says what any of it is for. Where each
 * stands follows from the roads (squares/marks.ts).
 */
import type { LandCharacter } from '../../contract/land.ts'
import type { Goal } from '../../contract/journey.ts'
import { kindOf, type Kind } from './areas.ts'

/** Those a road's marks are made of (journey.ts ROAD_LIES.marks.makes). The ribs stand over the way into the town. */
export const LANDMARK: Readonly<Record<Kind | 'town', LandCharacter>> = {
  landing: 'works', aviary: 'quarry', high: 'wood', woods: 'heaps', stables: 'water', hatchery: 'works', safari: 'wood', townroad: 'quarry', resort: 'garden', town: 'garden',
}
export const landmarkOf = (to: Goal): LandCharacter => LANDMARK[to === 'town' ? to : kindOf(to)]
/** Round the place where somebody sits of an evening no tree of the island stands, metres to its trunk: he may build there (areas/roadThings.ts), and is to see it. */
export const NO_TREE = 34
