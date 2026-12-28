/**
 * What stands by the island's roads by day and by night (R394). "Bought THE TOWN ROAD ... Nothing of that night to be seen, no bridge, no letters ... I had half expected one stone I
 * knew" (day-4, D221). So the last tall thing on every arm of the night's roads, and the first as he comes out of an area's gate, is the one that stands by that area's own road by
 * day: he goes by it on the first morning as by any wind pump. The bridges and the town's gate stand on the day's roads as well. Nothing here says what any of it is for.
 */
import type { LandCharacter } from '../../contract/land.ts'
import type { Goal } from '../../contract/journey.ts'
import { KINDS, kindOf, zoneOf, type Kind } from './areas.ts'
import { haltAt } from './isleRoads.ts'

/** Those a road's marks are made of (journey.ts ROAD_LIES.marks.makes): no two areas next to each other on the roads have the same. The ribs stand over the way into the town. */
export const LANDMARK: Readonly<Record<Kind | 'town', LandCharacter>> = {
  landing: 'works', aviary: 'quarry', high: 'wood', woods: 'heaps', stables: 'water', hatchery: 'works', safari: 'wood', townroad: 'quarry', town: 'garden',
}

/** A thing beside a road of the day's island, metres of the island; `turn`: the way the road runs there, radians. */
export interface Landmark { readonly what: LandCharacter | 'bridge' | 'gate'; /** Whose it is: it wears that area's own shape (journey/roadside.ts, R370), as it does before that gate at night. */ readonly of?: Kind; readonly x: number; readonly z: number; readonly turn: number }
/** Where the road into the town ends: its gate. */
const GATE = { x: 2664, z: 880 } as const
const EAST = Math.PI / 2
/** Beside each halt's road, so far from its middle that a train of jeeps goes by; and over the road the ribs. Read off ISLE_ROADS, clear of every area's ground (landmarks.test.ts). */
const BESIDE: Readonly<Record<Kind, readonly [number, number]>> = {
  landing: [150, 532], aviary: [628, 476], high: [1478, 520], woods: [2262, 460], stables: [828, 806], hatchery: [1702, 832], safari: [376, 1150], townroad: [2268, 1132],
}
/** R432: between each of them and its road, on the side it does not hide from the view, the place where somebody sits of an evening (areas/campsOut.ts). */
export const SITS: Readonly<Record<Kind | 'town', readonly [x: number, z: number]>> = {
  landing: [134, 546], aviary: [614, 490], high: [1464, 534], woods: [2275, 474], stables: [842, 818], hatchery: [1716, 816], safari: [362, 1164], townroad: [2254, 1146], town: [2600, 896],
}
/** The tall thing before a gate, and where somebody sits by it of an evening: before a zone with a place of its own, as far from its halt as before the plan's. */
export const landmarkOf = (to: Goal): LandCharacter => LANDMARK[to === 'town' ? to : kindOf(to)]
export function sitsAt(by: Goal): readonly [x: number, z: number] {
  if (by === 'town' || zoneOf(by).at === null) return SITS[by === 'town' ? by : kindOf(by)]
  const kind = kindOf(by), [x, z] = haltAt(by), [px, pz] = haltAt(kind), [sx, sz] = SITS[kind]
  return [x + sx - px, z + sz - pz]
}
/** Round such a place no tree of the island stands, metres to its trunk: he may build there (areas/roadThings.ts), and is to see it. */
export const NO_TREE = 34
export const LANDMARKS: readonly Landmark[] = [
  ...KINDS.map((id): Landmark => ({ what: LANDMARK[id], of: id, x: BESIDE[id][0], z: BESIDE[id][1], turn: 0.4 })),
  { what: LANDMARK.town, x: 2588, z: 880, turn: EAST },
  { what: 'gate', ...GATE, turn: EAST },
  // Each way between two areas crosses water once.
  { what: 'bridge', x: 450, z: 505, turn: EAST }, { what: 'bridge', x: 900, z: 530, turn: 1.326 }, { what: 'bridge', x: 800, z: 1000, turn: 0 }, { what: 'bridge', x: 1220, z: 1190, turn: EAST },
  { what: 'bridge', x: 1675, z: 690, turn: 0 }, { what: 'bridge', x: 2030, z: 490, turn: EAST }, { what: 'bridge', x: 2380, z: 1100, turn: EAST }, { what: 'bridge', x: 1240, z: 555, turn: EAST },
]
