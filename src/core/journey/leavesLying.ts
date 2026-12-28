/** What lies about on a leg of the night as he leaves it (R409), at its place on the island's own map: the wrecked helicopters of the airfield, the smashed jeeps by a road and across it, a tree that lies there, and the jeep he left. Pure. */
import type { BreachAct } from '../../contract/game.ts'
import type { LitterThing } from '../../contract/journey.ts'
import { areaSpec } from '../data/areas.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { atan2, cos, sin } from '../geom/exactMath.ts'
import { armsOnIsle, placeOnIsle } from '../paper/onIsle.ts'
import { roadLies } from './roadLies.ts'
import { wayBetween } from './isleWays.ts'

/** A thing's front along +Z, from the way it looks (as PlayerState.yaw). */
const facingOf = (yaw: number): number => atan2(-sin(yaw), -cos(yaw))
/** A jeep that stands so near to where the road had it was not his. */
const SAME = 2
export function leavesLying({ level, breach, journey }: Pick<BreachAct, 'level' | 'breach' | 'journey'>): readonly LitterThing[] {
  const leg = journey?.leg
  if (!leg) return []
  if (leg.kind === 'area') {
    // Only where the airfield is: an area he comes to by road has none of its own (byRoad.ts).
    const s = areaSpec(leg.area)
    return level.byRoad === true ? [] : (level.way?.airfield.wrecks ?? []).map((w) => ({ what: 'helicopter' as const, x: s.x + w.at.x, z: s.z + w.at.z, turn: facingOf(w.yaw) }))
  }
  const spec = leg.road, lies = level.road ?? roadLies(spec), arms = armsOnIsle(lies.lines, lies.fork, spec.to.map((to) => wayBetween(spec.from, to)), lies.prints)
  /** Its place on the island, and the way it points there: the map bends a road, and what lies on it with it. */
  const placed = (what: LitterThing['what'], at: Vec2, turn: number): LitterThing => {
    const a = placeOnIsle(arms, at).at, b = placeOnIsle(arms, { x: at.x + sin(turn) * 4, z: at.z + cos(turn) * 4 }).at
    return { what, x: Math.round(a.x * 10) / 10, z: Math.round(a.z * 10) / 10, turn: atan2(b.x - a.x, b.z - a.z) }
  }
  const smashed = (level.land?.things ?? []).filter((t) => t.asset === 'prop.jeep').map((t) => placed('jeep', t.at, t.facing))
  const his = (breach.jeeps ?? []).filter((j, i) => { const was = level.road?.jeeps[i]; return j.dead !== undefined || (was !== undefined && distance(was.at, j.at) > SAME) }).map((j) => placed('jeep', j.at, facingOf(j.yaw)))
  const trees = (level.land?.stands ?? []).filter((s) => /^block:\d+:trunk$/.test(s.id)).map((s) => placed('tree', s.at, s.yaw ?? 0))
  return [...smashed, ...his, ...trees]
}
