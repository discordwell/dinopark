/**
 * Whether something stands between a rider and what he looks at: trees, a house, a ridge. A stand-in with the shape of
 * `hides.ts` (11 section 9), which takes its place once the scenery's builder has pushed it.
 */
import { ROOF_M } from '../data/gondola.ts'
import { H, KIND, W, buildingById, type FbPark } from './park.ts'

/** A point in squares on the plan, `h` metres up. */
export interface Point { readonly x: number; readonly y: number; readonly h: number }
type Box = readonly [number, number, number, number]

/** Metres to the top of what stands on a cell; 0 for what one sees over. */
const TREES_M = 7, RIDGE_M = 6
function topOf(park: FbPark, c: number): number {
  const k = park.kind[c]!
  if (k === KIND.building) { const b = buildingById(park, park.owner[c]!); return b ? ROOF_M[b.kind] : 0 }
  if (k !== KIND.free) return 0
  return park.terrain[c] === 'forest' ? TREES_M : park.terrain[c] === 'ridge' ? RIDGE_M : 0
}

/** Whether anything hides `to` from `from`. `own`: the ground of the thing looked at, which does not hide it. */
export function hides(park: FbPark, from: Point, to: Point, own: Box): boolean {
  const dx = to.x - from.x, dy = to.y - from.y
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 4)
  let through = 0
  for (let i = 1; i < n; i++) {
    const t = i / n, x = from.x + dx * t, y = from.y + dy * t
    if (x >= own[0] && x <= own[2] && y >= own[1] && y <= own[3]) break
    const cx = Math.floor(x), cy = Math.floor(y)
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue
    // One looks through the edge of a wood, not through the wood.
    if (from.h + (to.h - from.h) * t < topOf(park, cy * W + cx) && ++through >= 2) return true
  }
  return false
}
