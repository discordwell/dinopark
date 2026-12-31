/**
 * Where a guests' path goes over a staff path, and where it lies on boards over water: how each square of walk goes on, and which of those that are both have a bridge. One answer for the day's picture, the night's ground, the hand that lays
 * a path, and whoever lays a ride over it. It is asked from within the rules of the rides: nothing here is worked out as the file is read.
 */
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { lowForBridge } from './overhead.ts'
import { KIND, cellOf, doorOf, isLane, isPath, penEnds, squareCells, xOf, yOf, type FbPark } from './park.ts'
import { JOIN, across } from './pieces.ts'
import { stationsIn } from './rides.ts'

const STEP: Readonly<Record<keyof typeof JOIN, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }
const SIDES = ['north', 'east', 'south', 'west'] as const satisfies readonly (keyof typeof JOIN)[]
/** Which of the four squares beside one it goes on in, as bits (`JOIN`). */
export function joinMask(c: number, joins: (n: number) => boolean): number {
  let mask = 0
  for (const side of SIDES) {
    const [dx, dy] = STEP[side], n = cellOf(xOf(c) + dx, yOf(c) + dy)
    if (n >= 0 && joins(n)) mask |= JOIN[side]
  }
  return mask
}

/** Each square of the guests' walk and where its paving goes on: to its neighbours, the visitor center, a pen's front and the foot of a ride's stairs. */
export function pathMasks(park: FbPark): Map<number, number> {
  const vc = new Set(park.buildings.filter((b) => b.kind === 'visitorCenter').flatMap((b) => squareCells(b.corner, BUILDING_SIDE) ?? []))
  const fronts = new Map<number, number>(), onto = (c: number, bit: number): void => { if (c >= 0) fronts.set(c, (fronts.get(c) ?? 0) | bit) }
  for (const p of park.pens) onto(penEnds(p).front, JOIN[across(p.turn)])
  for (const p of stationsIn(park)) onto(p.door, JOIN[across(p.turn)])
  const out = new Map<number, number>()
  for (let c = 0; c < park.kind.length; c++) if (isPath(park.kind[c]!)) out.set(c, joinMask(c, (n) => isPath(park.kind[n]!) || vc.has(n)) | (fronts.get(c) ?? 0))
  return out
}

/**
 * A square on which the guests go over a staff path by a bridge: one answer for the day's picture (game/builder/walkBridge.ts), the night's ground (land/place/paths.ts) and the hand that lays a path (pulledWay.ts). "Bridge over a staff
 * path: $1.0M" was said, and a flat walk lay across the brown road, which ended before it and began again behind it (player c, 2026-12-30). Its sides as bits (`JOIN`).
 */
export interface Bridge {
  /** Where the guests go on; and where of those they stay up, for the next square is a bridge as well: elsewhere they come down to the ground at its edge. */
  readonly walk: number
  readonly on: number
  /** Where the staff path goes on, under it. */
  readonly lane: number
}
/** The squares of walk something stands on: a pen's platform, the foot of a ride's stairs, a door's step. */
const standsOnWalk = (park: FbPark): ReadonlySet<number> => new Set([...park.pens.map((p) => penEnds(p).front), ...park.grounds.map((g) => g.front), ...stationsIn(park).map((p) => p.door), ...park.buildings.map(doorOf)])
/** Whether a bridge has room on a square: nothing stands there already, it is not in the river, and no ride passes low over it. */
export function bridgeRoom(park: FbPark): (c: number) => boolean {
  const stood = standsOnWalk(park), low = lowForBridge(park)
  return (c) => !stood.has(c) && park.terrain[c] !== 'water' && park.terrain[c] !== 'ridge' && !low.has(c)
}
/** Where a staff path goes on from a square: to the squares of it beside, and in at a pen's gate. */
export function laneMask(park: Pick<FbPark, 'kind' | 'pens'>, c: number): number {
  return park.pens.reduce((mask, p) => (!p.tunnel && penEnds(p).back === c ? mask | JOIN[p.turn] : mask), joinMask(c, (n) => isLane(park.kind[n]!)))
}
const bridged = new WeakMap<FbPark, ReadonlyMap<number, Bridge>>()
/** The bridges of a park by their squares. Where the one of the two only ends on the other there is none; nor beside a square of both that has none, where both go on to it: there one walks on the ground, as ever. */
export function bridgesOf(park: FbPark): ReadonlyMap<number, Bridge> {
  let out = bridged.get(park)
  if (!out) bridged.set(park, (out = readBridges(park)))
  return out
}
function readBridges(park: FbPark): ReadonlyMap<number, Bridge> {
  const both = Array.from(park.kind.keys()).filter((c) => park.kind[c] === KIND.under), out = new Map<number, Bridge>()
  if (!both.length) return out
  const masks = pathMasks(park), room = bridgeRoom(park)
  const free = new Map(both.filter(room).map((c) => [c, { walk: masks.get(c)!, lane: laneMask(park, c) }]))
  for (const [c, { walk, lane }] of free) if (countSides(walk) < 2 || countSides(lane) < 2) free.delete(c)
  for (let left = -1; left !== free.size;) {
    left = free.size
    for (const [c, { walk, lane }] of free) if ((walk & lane & ~joinMask(c, (n) => free.has(n))) !== 0) free.delete(c)
  }
  for (const [c, of] of free) out.set(c, { ...of, on: of.walk & joinMask(c, (n) => free.has(n)) })
  return out
}
/** The squares of his walk that lie on boards over water, as by night: where they go on, and where of those to more of the kind. Before a pen's platform or a ride's stairs it is paved. */
export function boardwalks(park: FbPark): ReadonlyMap<number, Pick<Bridge, 'walk' | 'on'>> {
  const wet = Array.from(park.kind.keys()).filter((c) => park.terrain[c] === 'water' && park.kind[c] === KIND.path)
  if (!wet.length) return new Map()
  const masks = pathMasks(park), stood = standsOnWalk(park), laid = new Set(wet.filter((c) => !stood.has(c)))
  return new Map([...laid].map((c) => [c, { walk: masks.get(c)!, on: joinMask(c, (n) => laid.has(n)) }]))
}
/** The most squares of the other kind one way goes straight over, or under, at once. */
export const WIDEST = 3
/** The bit (`JOIN`) of each of the sides in the order of `BESIDE` (ways.ts): east, west, south, north. */
const BIT = [2, 8, 4, 1] as const
/** What of the other kind keeps to neither the side one goes on to over this square nor the one he came from: there it comes out from under the bridge. */
const besides = (mask: number, side: number): number => mask & ~(BIT[side]! | BIT[side ^ 1]!)
/** Where a way meets one of the other kind: a walk goes over a staff path, and a staff path under a walk. */
export interface Meets {
  /** Whether that alone lies on a square. */
  readonly over: (c: number) => boolean
  /** Whether a way that goes straight over it to that side (`BESIDE`) has a bridge there: it has room, and the other comes out from under it on the one hand or the other. */
  readonly bridges: (c: number, side: number) => boolean
  /** Whether it would lie along the other on a square, and not over it. */
  readonly along: (c: number, side: number) => boolean
}
export function meetsOf(park: FbPark, mode: 'path' | 'lane'): Meets {
  let room: ((c: number) => boolean) | null = null, walks: ReadonlyMap<number, number> | null = null
  const other = mode === 'path' ? KIND.lane : KIND.path, mask = (c: number): number => (mode === 'path' ? laneMask(park, c) : (walks ??= pathMasks(park)).get(c) ?? 0)
  return {
    over: (c) => park.kind[c] === other,
    bridges: (c, side) => { const m = mask(c); return besides(m, side) !== 0 && countSides(m) >= 2 && (room ??= bridgeRoom(park))(c) },
    along: (c, side) => besides(mask(c), side) === 0,
  }
}
/** On how many sides. */
export const countSides = (mask: number): number => [1, 2, 4, 8].filter((bit) => (mask & bit) !== 0).length
