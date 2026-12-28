/** What stands by the day's roads (data/landmarks.ts), each at its place on an island with these zones. Metres of the island. Pure. */
import type { LandCharacter, RoadsideLook } from '../../contract/land.ts'
import { TOWN } from '../data/areas.ts'
import { LANDMARK, landmarkOf } from '../data/landmarks.ts'
import { SQUARE_CELLS } from '../data/squares.ts'
import * as exact from '../geom/exactMath.ts'
import { areaOf } from '../journey/roadside.ts'
import { DEEP, WIDE, type IsleGround } from './ground.ts'
import type { IsleWays } from './ways.ts'

/** `of`: whose it is: it wears that area's own shape (journey/roadside.ts, R370), as it does before that gate at night. `turn`: the way the road runs there, radians. */
export interface Landmark { readonly what: LandCharacter | 'bridge' | 'gate'; readonly of?: RoadsideLook['of']; readonly x: number; readonly z: number; readonly turn: number }

const EAST = exact.atan2(1, 0), CELL_M = 240 / SQUARE_CELLS
/** The town's gate, at the end of the road into it. */
export const TOWN_GATE = { x: TOWN.x - 186, z: TOWN.z, turn: EAST } as const

/** `ground`: the island's own, whose streams the roads cross on bridges; absent: none are looked for. */
export function landmarksOn(ways: IsleWays, ground?: Pick<IsleGround, 'cells'>): readonly Landmark[] {
  const tall = ways.zones.map((z): Landmark => { const p = ways.mark(z.id); return { what: landmarkOf(z.id), of: areaOf(z.id), x: p.x, z: p.z, turn: 0.4 } })
  const bridges: Landmark[] = []
  if (ground !== undefined) for (const { line, hidden } of ways.roads) if (!hidden) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!], long = exact.hypot2(b.x - a.x, b.z - a.z), turn = exact.atan2(b.x - a.x, b.z - a.z)
    let wet: number | null = null
    for (let s = 0; s <= long + 4; s += 4) {
      const k = Math.min(1, s / long), x = Math.floor((a.x + (b.x - a.x) * k) / CELL_M), y = Math.floor((a.z + (b.z - a.z) * k) / CELL_M)
      const water = s <= long && x >= 0 && y >= 0 && x < WIDE && y < DEEP && ground.cells[y * WIDE + x] === 'water'
      if (water) { wet ??= s; continue }
      if (wet === null) continue
      const mid = (wet + s) / 2 / long
      // One bridge to a brook: where the road goes along beside the water it needs no second.
      if (!bridges.some((o) => exact.hypot2(o.x - a.x - (b.x - a.x) * mid, o.z - a.z - (b.z - a.z) * mid) < 60)) bridges.push({ what: 'bridge', x: a.x + (b.x - a.x) * mid, z: a.z + (b.z - a.z) * mid, turn })
      wet = null
    }
  }
  return [...tall, { what: LANDMARK.town, x: TOWN.x - 226, z: TOWN.z, turn: EAST }, { what: 'gate', ...TOWN_GATE }, ...bridges]
}
