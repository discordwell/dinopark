/** Where a goal of the night lies on the island, and the roads there. On its own, for the night's rules read it (roadLies.ts) and must not bring the day's with it. */
import type { Goal, RoadSpec } from '../../contract/journey.ts'
import { SQUARE_M, TOWN } from '../data/areas.ts'
import { colOf, rowOf } from '../data/squares.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { waysAmong, waysOf, type IsleWays } from '../squares/ways.ts'
import { wholeZone } from '../squares/zones.ts'

/** What of a road says which island it is on. */
export type OnIsleSpec = Pick<RoadSpec, 'from' | 'to' | 'zones' | 'shut'>
/** The roads of the island a road of the night is on: his zones' as the night began, or, of a road from before that was told, those of whole blocks for the areas it names. */
export const waysFor = (spec: OnIsleSpec): IsleWays => (spec.zones === undefined ? waysAmong([spec.from, ...spec.to, ...(spec.shut ?? []).map((s) => s.area)]) : waysOf(spec.zones))
/** The way by the island's roads from the area a road leaves to one of the places it goes to. */
export const wayBetween = (spec: OnIsleSpec, to: Goal): readonly Vec2[] => waysFor(spec).between(spec.from, to)

/** A place on the island, metres: the middle of an area's squares, or the town. */
export function placeOnIsle(ways: Pick<IsleWays, 'zones'>, g: Goal): Vec2 {
  if (g === 'town') return { x: TOWN.x, z: TOWN.z }
  const { squares } = ways.zones.find((z) => z.id === g) ?? wholeZone(g), mean = (of: (q: number) => number): number => ((squares.reduce((n, q) => n + of(q), 0) / squares.length) + 0.5) * SQUARE_M
  return { x: mean(colOf), z: mean(rowOf) }
}
