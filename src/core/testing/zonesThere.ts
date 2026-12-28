/**
 * An island of squares with a zone of every kind, bought as a scripted player buys them and with nothing on it: for a test that lays a road between two of his zones, or needs one's id, and no pens in it.
 * Until 2026-12-28 the tests of the night's roads named the areas of before 270 (`from: 'stables'`), and played roads between places no island has.
 */
import { areaAct, landIsle } from '../areas/acts.ts'
import { nextLand } from '../areas/landPlayers.ts'
import { zonesOn, type Isle } from '../areas/state.ts'
import { KINDS, kindOf, type HeartId, type Kind } from '../data/areas.ts'
import type { ZoneOn } from '../squares/zones.ts'
import { withKind } from './isleWith.ts'

function bought(): Isle {
  let isle: Isle = { ...landIsle(2, { cashM: 1e5, crates: [] }) }
  for (let next = nextLand(isle, 'squares'); next !== null && isle.areas.length < 7; next = nextLand(isle, 'squares')) {
    const out = areaAct(isle, next.act)
    if (!out.ok) throw new Error(`the scripted player cannot buy ${JSON.stringify(next.act)}`)
    isle = out.isle
  }
  for (const kind of KINDS) if (!isle.areas.some((a) => kindOf(a.id) === kind)) isle = withKind(isle, kind, 0).isle
  return isle
}
export const LAND: Isle = bought()
export const ZONES: readonly ZoneOn[] = zonesOn(LAND)
/** The first zone of each kind on it. */
export const AT = Object.fromEntries(KINDS.map((k) => [k, LAND.areas.find((a) => kindOf(a.id) === k)!.id])) as Readonly<Record<Kind, HeartId>>
