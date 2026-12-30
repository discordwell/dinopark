/** An island of squares with two stables and three zoos from its first day, built up by a scripted player (R449: as many of a kind as he likes). */
import { areaAct, landIsle } from '../areas/acts.ts'
import { playOn } from '../areas/play.ts'
import { startIsle } from '../areas/run.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { SQUARE_M, type HeartId } from '../data/areas.ts'
import { GRID, colOf, rowOf, squareAt, squareIs, type Use } from '../data/squares.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { offLine } from '../journey/roadLine.ts'
import type { Rng } from '../rng.ts'
import type { IsleWays } from '../squares/ways.ts'

const FIRST: readonly (readonly [use: Use, squares: readonly (readonly [x: number, y: number])[], name?: string])[] = [
  ['stables', [[3, 2], [4, 2], [5, 2]]], ['stables', [[0, 5], [1, 5], [2, 5]]], ['zoo', [[6, 6], [7, 6]]], ['zoo', [[3, 6], [4, 6], [5, 6]], 'Oak Hill'], ['zoo', [[7, 4], [8, 4], [9, 4]]],
]

/** Those bought on an island, and nothing yet built on them; with as much in hand, whatever land costs, as leaves a player something to do. */
export function manyBought(isle: Isle): Isle {
  let now = { ...isle, cashM: 5000 }
  for (const [use, squares, name] of FIRST) {
    const out = areaAct(now, { do: 'zone', use, squares: squares.map(([x, y]) => squareAt(x, y)), ...(name === undefined ? {} : { name }) })
    if (!out.ok) throw new Error(`no ${use} there on island ${isle.seed}: ${JSON.stringify(out.refusal)}`)
    now = out.isle
  }
  return { ...now, cashM: 250 }
}
/** Islands with those zones on four grounds, for whatever has to hold wherever he builds. */
export const MANY_ISLES: readonly Isle[] = [1, 2, 3, 4].map((seed) => manyBought(landIsle(seed, { cashM: 0, crates: [] })))
/** An island with so many zones, zoos of one square or two thrown on what is for sale. */
export function manyMore(isle: Isle, zones: number, rng: Rng): Isle {
  let now: Isle = { ...isle, cashM: 5000 }
  for (let tries = 0; now.areas.length < zones; tries++) {
    if (tries > 600) throw new Error(`no room for ${zones} zones on island ${isle.seed}`)
    const x = rng.int(GRID.w), y = rng.int(GRID.h), squares = [squareAt(x, y), ...(rng.next() < 0.5 ? [squareAt(x + 1, y)] : [])]
    if (squares.some((q) => squareIs(q) !== 'land')) continue
    const out = areaAct(now, { do: 'zone', use: 'zoo', squares })
    if (out.ok) now = out.isle
  }
  return now
}
/** Whether a place is on a zone's ground, or within so many metres of it. */
export const onZones = (ways: Pick<IsleWays, 'zones'>, p: Vec2, by = 0): boolean => ways.zones.some((z) => z.squares.some((q) => { const x = colOf(q) * SQUARE_M, y = rowOf(q) * SQUARE_M; return p.x > x - by && p.x < x + SQUARE_M + by && p.z > y - by && p.z < y + SQUARE_M + by }))
/** Those whose road comes over land that is nobody's: the halt of one shut in by its neighbours has none to stand anything by. */
export const byOpenRoad = (ways: IsleWays): readonly HeartId[] => ways.zones.map((z) => z.id).filter((id) => ways.roads.some((r) => !r.hidden && offLine(r.line, ways.halt(id)).d < 1))
/** The first five of its zones after the landing are those, in this order. */
export const manyOfAKind = (seed: number, days: number, keepers: 'tunnel' | 'back' = 'back'): Isle => playOn(startIsle(manyBought(landIsle(seed, landingZoo(seed)))), 'squares', days, { desk: 'good', keepers }).isle
export const manyIds = (isle: Isle): readonly HeartId[] => isle.areas.slice(1, 1 + FIRST.length).map((a) => a.id)
