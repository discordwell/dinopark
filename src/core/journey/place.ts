/** Where a goal of the night lies on the island, and the roads there. On its own, for the night's rules read it (roadLies.ts) and must not bring the day's with it. */
import type { Goal, RoadSpec } from '../../contract/journey.ts'
import { SQUARE_M, TOWN, type HeartId } from '../data/areas.ts'
import { SHUT_GATE } from '../data/dear.ts'
import { colOf, rowOf } from '../data/squares.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { waysOf, type IsleWays } from '../squares/ways.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'

/** What of a road says which island it is on. */
export type OnIsleSpec = Pick<RoadSpec, 'from' | 'to' | 'zones' | 'shut'>
/** The roads of the island a road of the night is on: his zones' as the night began. */
export const waysFor = (spec: OnIsleSpec): IsleWays => waysOf(spec.zones)
/** The way by the island's roads from the area a road leaves to one of the places it goes to. */
export const wayBetween = (spec: OnIsleSpec, to: Goal): readonly Vec2[] => waysFor(spec).between(spec.from, to)

/** Where on its printed way an arm of a road goes by the entrance of an area: the place itself, how far along the way, and to which hand of it the entrance lies. */
export interface GoesBy { readonly arm: number; readonly at: Vec2; readonly along: number; readonly hand: 1 | -1 }
/** R381: the arms of a road of the night that go by the entrance of an area on the map, and not at either end of theirs. */
export const goesBy = (spec: OnIsleSpec, area: HeartId): readonly GoesBy[] => spec.to.flatMap((to, arm) => {
  const way = wayBetween(spec, to), { d, along, hand } = offLine(way, waysFor(spec).halt(area))
  return d > SHUT_GATE.passes || along < SHUT_GATE.clearIsle || metresOf(way) - along < SHUT_GATE.clearIsle ? [] : [{ arm, at: pointAlong(way, along).at, along, hand }]
})

/** A place on the island, metres: the middle of an area's squares, or the town. */
export function placeOnIsle(ways: Pick<IsleWays, 'zones'>, g: Goal): Vec2 {
  if (g === 'town') return { x: TOWN.x, z: TOWN.z }
  const { squares } = ways.zones.find((z) => z.id === g)!, mean = (of: (q: number) => number): number => ((squares.reduce((n, q) => n + of(q), 0) / squares.length) + 0.5) * SQUARE_M
  return { x: mean(colOf), z: mean(rowOf) }
}
