/**
 * What he set for the people by the road, till 2026-12-28 (R432; playtest day-6: "I want lamps, huts and somebody's kettle there when it is day again"): a bench, a lamp, a small roof over them, a bed of flowers, of the garden's own things and at
 * the garden's own price, one of each at each place of theirs. No road has the squares an area has, so each thing has its one spot there, found once, off the road and off whatever stands by it. It is his as anything in the garden is:
 * taken up on the turn he set it (data/camps.ts `turnNow`) it brings all of its price back, later what the garden brings. It draws no guest. What he builds for them now stands on his
 * land (data/folk.ts); the page sets nothing new here (game/areas/roadHand.ts). On a road of the night it stands beside what they left (journey/roadThings.ts). Functions of the island alone.
 */
import type { Goal, RoadKind, RoadThing } from '../../contract/journey.ts'
import { SQUARE_M } from '../data/areas.ts'
import { turnNow } from '../data/camps.ts'
import { SCENERY, SCENERY_SELLS } from '../data/scenery.ts'
import { colOf, rowOf } from '../data/squares.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { offLine } from '../journey/roadLine.ts'
import { landmarksOn } from '../squares/marks.ts'
import type { IsleWays } from '../squares/ways.ts'
import { areaOf, type Isle } from './state.ts'

export const ROAD_KINDS: readonly RoadKind[] = ['bench', 'lamp', 'roof', 'flowers']
export const isRoadKind = (k: string): k is RoadKind => (ROAD_KINDS as readonly string[]).includes(k)
/** How large each is drawn there by day, where the people are drawn over their size as well; half as wide as it is then; and how far from the middle of the place it would be, metres of the island. */
export const ROAD_DRAWN: Readonly<Record<RoadKind, { readonly scale: number; readonly half: number; readonly off: number }>> = {
  bench: { scale: 1.5, half: 4.4, off: 10.5 }, lamp: { scale: 1.5, half: 1, off: 7.5 }, roof: { scale: 2.2, half: 4.4, off: 0 }, flowers: { scale: 1.5, half: 5, off: 11.5 },
}
/** Metres: the road's own half and its verge; what a tall thing stands on; the room round the people themselves. */
const ROAD = 8.5, FOOT = 6.5, THEIRS = 5.6
/** From how near the middle of a place what is in his hand is for them. */
export const ROAD_REACH = 24

const found = new WeakMap<IsleWays, Map<Goal, Readonly<Record<RoadKind, Vec2>>>>()
/** Where each thing has its spot by a place of theirs, on an island with these roads. */
export function roadSpots(ways: IsleWays, by: Goal): Readonly<Record<RoadKind, Vec2>> {
  let all = found.get(ways)
  if (!all) found.set(ways, (all = new Map()))
  const had = all.get(by)
  if (had) return had
  const mid = ways.sits(by), out: Partial<Record<RoadKind, Vec2>> = { roof: mid }, marks = landmarksOn(ways)
  const lines = ways.roads.map((r) => r.line), grounds = ways.zones.flatMap((z) => z.squares.map((q) => ({ x: colOf(q) * SQUARE_M, z: rowOf(q) * SQUARE_M }))), taken: { readonly at: Vec2; readonly half: number }[] = []
  for (const kind of ['bench', 'flowers', 'lamp'] as const) {
    const { half, off } = ROAD_DRAWN[kind]
    const fits = (p: Vec2): boolean => lines.every((l) => offLine(l, p).d > ROAD + half) && marks.every((l) => distance(l, p) > (l.what === 'bridge' || l.what === 'gate' ? 16 : FOOT) + half) && distance(p, mid) > THEIRS + half
      && taken.every((t) => distance(t.at, p) > t.half + half + 0.5) && grounds.every((s) => p.x < s.x - half || p.x > s.x + SQUARE_M + half || p.z < s.z - half || p.z > s.z + SQUARE_M + half)
    // Nearest to where it would be first, and to the left on the page before the right.
    // The lamp is as high as the roof and stands beside them or behind: before them on the page it stood in their faces (looked at, 2026-12-27).
    const clear = (p: Vec2): boolean => kind !== 'lamp' || p.x - mid.x + (p.z - mid.z) < 0.4 * distance(p, mid)
    const at = Array.from({ length: 24 * 14 }, (_, i) => { const a = ((i % 24) * Math.PI) / 12, d = off + Math.floor(i / 24); return { x: mid.x - d * exact.cos(a), z: mid.z + d * exact.sin(a) } }).find((p) => fits(p) && clear(p))
    // Where zones stand on every side there may be none that is clear of them all: then as near as it would be first.
    const spot = at ?? { x: mid.x - off, z: mid.z }
    out[kind] = spot
    taken.push({ at: spot, half })
  }
  const spots = out as Record<RoadKind, Vec2>
  all.set(by, spots)
  return spots
}

export const thingsBy = (isle: Pick<Isle, 'byRoad'>, by: Goal): readonly RoadThing[] => (isle.byRoad ?? []).filter((t) => t.by === by)
export const thingAt = (isle: Pick<Isle, 'byRoad'>, by: Goal, kind: RoadKind): RoadThing | undefined => isle.byRoad?.find((t) => t.by === by && t.kind === kind)
/** What it brings back, $M. */
export const roadWorthM = (isle: Pick<Isle, 'day'>, t: RoadThing): number => SCENERY[t.kind].priceM * (t.day === turnNow(isle) ? 1 : SCENERY_SELLS)

/** `ink`: in which colour it is set there, in place of one in another; null: it is taken up. */
export interface RoadAct { readonly do: 'byRoad'; readonly by: Goal; readonly kind: RoadKind; readonly ink: number | null }
/** The island after it and what it costs, $M; null where nothing would change. */
export function roadAfter(isle: Isle, { by, kind, ink }: RoadAct): { readonly isle: Isle; readonly priceM: number } | null {
  const was = thingAt(isle, by, kind), rest = (isle.byRoad ?? []).filter((t) => t !== was), backM = was ? roadWorthM(isle, was) : 0
  if (ink === null ? !was : !(by === 'town' || areaOf(isle, by) !== undefined) || was?.ink === ink || !(ink >= 0 && ink < SCENERY[kind].inks)) return null
  const all = ink === null ? rest : [...rest, { by, kind, ink, day: turnNow(isle) }], { byRoad: _, ...bare } = isle
  return { isle: all.length ? { ...bare, byRoad: all } : bare, priceM: (ink === null ? 0 : SCENERY[kind].priceM) - backM }
}
