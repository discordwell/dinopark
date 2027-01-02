/**
 * The ride he points at: whatever of it is drawn there, its roof, its track, its towers and what holds them up, and not only the square its platform stands on. Of a coaster's roof and raised track a press did nothing, for both
 * are drawn over squares behind (two newcomers, 2027-01-01: "the roof doesn't open the card, the wooden platform does"). In the zoo and on the island (areas/underPointer.ts).
 */
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { LINE } from '../../core/data/gondola.ts'
import { runFor } from '../../core/frontback/coaster.ts'
import { elsewhere, headM, postAt } from '../../core/frontback/line.ts'
import { linesHere, penEnds, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { STATION_YAW, propsOf } from '../builder/coasterScene.ts'

interface Ground { readonly x: number; readonly z: number }
/** A ride, and how high up on the line to the eye it is met: of two things there the higher is the nearer. */
export interface RideUnder { readonly id: number; readonly up: number }

/** The eye is thirty degrees up in the south-east: what stands y metres up covers the ground this many times y behind it, west and north. */
export const BACK = 1.2247
/** Metres on the page between a stretch of it and the ground pointed at, along the eye's line half of what lies on the ground is seen; and how far along that stretch, 0 to 1. */
const apart = (ax: number, az: number, bx: number, bz: number, p: Ground): { readonly m: number; readonly t: number } => {
  const u = (x: number, z: number): number => (x - z) * Math.SQRT1_2, v = (x: number, z: number): number => (x + z) * Math.SQRT1_2 * 0.5
  const x0 = u(ax, az), y0 = v(ax, az), dx = u(bx, bz) - x0, dy = v(bx, bz) - y0, px = u(p.x, p.z) - x0, py = v(p.x, p.z) - y0, long = dx * dx + dy * dy, t = long > 0 ? Math.max(0, Math.min(1, (px * dx + py * dy) / long)) : 0
  return { m: Math.hypot(px - dx * t, py - dy * t), t }
}
/** How high up a box is met from the ground at a place; null where the line goes by it. */
export function met(b: { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly high: number }, x: number, z: number): number | null {
  const from = Math.max(0, (b.x0 - x) / BACK, (b.z0 - z) / BACK), to = Math.min(b.high, (b.x1 - x) / BACK, (b.z1 - z) / BACK)
  return from <= to ? to : null
}

/** Half the breadth of a track and of a leg as they are drawn, metres; and pixels beside one that still mean it. A cable is none of it: it hangs over the animals it was laid for. */
const WIDE = { track: 2, leg: 1 } as const, BESIDE = 6
/** A coaster's station, in metres from its middle as it is drawn: the roof with what stands under it, and its platform. A gondola's. */
const ROOF = { x: 19.6, z0: -21, z1: 1.5, high: 20 } as const, DECK_M = 5, HUT_M = 12
/** How high the day draws a house of the zoo's, a platform guests look from and a tower, metres: what stands before a ride hides it. */
const HOUSE_M = 11, PLATFORM_M = 8, TOWER_M = 18

/** `at`: the ground under the pointer, metres; `mpp`: metres to a pixel. Null where none of his rides is what he sees there. */
export function rideUnder(park: FbPark, at: Ground, mpp: number): RideUnder | null {
  let best: RideUnder | null = null
  const on = (id: number, up: number | null): void => { if (up !== null && (!best || up > best.up)) best = { id, up } }
  const along = (id: number, a: { readonly x: number; readonly y: number; readonly h: number }, b: { readonly x: number; readonly y: number; readonly h: number }, wide: number): void => {
    const { m, t } = apart(a.x * M - BACK * a.h, a.y * M - BACK * a.h, b.x * M - BACK * b.h, b.y * M - BACK * b.h, at)
    if (m <= Math.max(wide, BESIDE * mpp)) on(id, a.h + (b.h - a.h) * t)
  }
  for (const c of park.coasters ?? []) {
    const { corner, turn } = c.station, x = (xOf(corner) + 1) * M, z = (yOf(corner) + 1) * M, cos = Math.cos(STATION_YAW[turn]), sin = Math.sin(STATION_YAW[turn])
    const ends = [[-ROOF.x, ROOF.z0], [ROOF.x, ROOF.z1]].map(([a, b]) => [x + a! * cos + b! * sin, z - a! * sin + b! * cos] as const), xs = ends.map((e) => e[0]), zs = ends.map((e) => e[1])
    on(c.id, met({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), high: ROOF.high }, at.x, at.z))
    on(c.id, met({ x0: x - M, x1: x + M, z0: z - M, z1: z + M, high: DECK_M }, at.x, at.z))
    const run = runFor(c)
    if (!run) continue
    for (let i = 1; i < run.points.length; i++) along(c.id, run.points[i - 1]!, run.points[i]!, WIDE.track)
    for (const i of propsOf(park, c.id, c.station, run.points, c.look)) { const p = run.points[i]!; along(c.id, p, { ...p, h: 0 }, WIDE.leg) }
  }
  for (const l of linesHere(park)) for (const p of l.posts) {
    if (p.what === 'mouth' || elsewhere(p)) continue
    const q = postAt(p)
    if (p.what === 'station') on(l.id, met({ x0: xOf(p.corner) * M, x1: (xOf(p.corner) + LINE.side) * M, z0: yOf(p.corner) * M, z1: (yOf(p.corner) + LINE.side) * M, high: HUT_M }, at.x, at.z))
    else along(l.id, { ...q, h: headM(park, p) }, { ...q, h: 0 }, WIDE.leg)
  }
  return best
}
/** Whose platform or viewing tower he sees there, and how high up he sees it. */
export function standUnder(park: FbPark, at: Ground): RideUnder | null {
  let best: RideUnder | null = null
  for (const p of park.pens) {
    const { front } = penEnds(p), x = xOf(front) + 0.15, y = yOf(front) + 0.15, up = front < 0 ? null : met({ x0: x * M, x1: (x + 0.7) * M, z0: y * M, z1: (y + 0.7) * M, high: p.tower ? TOWER_M : PLATFORM_M }, at.x, at.z)
    if (up !== null && (!best || up > best.up)) best = { id: p.id, up }
  }
  return best
}
/** The same of the zoo, where no house and no platform stands before it there. */
export function zooRideUnder(park: FbPark, at: Ground, mpp: number): RideUnder | null {
  const ride = rideUnder(park, at, mpp)
  if (!ride) return null
  const hides = (x: number, y: number, side: number, high: number): boolean => (met({ x0: x * M, x1: (x + side) * M, z0: y * M, z1: (y + side) * M, high }, at.x, at.z) ?? -1) > ride.up
  return park.buildings.some((b) => hides(xOf(b.corner), yOf(b.corner), 2, HOUSE_M)) || (standUnder(park, at)?.up ?? -1) > ride.up ? null : ride
}
