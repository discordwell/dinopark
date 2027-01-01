/**
 * What he points at on his land: what the pointer is over in the picture, and not what lies on the ground behind it (2026-12-29: of five people new to the game two clicked on a stable, a hall, a round house of
 * glass, a tower and an animal of the zone next door, and nothing answered). Everything that stands up is a box here, as high as the day draws it; the plan is seen along one line, so the box that
 * line meets first is what he sees there. But a box is larger than what is drawn in it: a hall without its roof, a round silo, a rock. So where something small lies behind a large one's box, the picture itself is asked
 * which of them is there (the mouse test of 301: a lamp behind the breeding hall, in plain sight, could not be taken up again).
 */
import type { ParkStand } from '../../contract/park.ts'
import { areaSpec, heartOf, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { SPOT } from '../../core/data/scenery.ts'
import { crateStands, dayHouses, standsOf } from '../../core/areas/night.ts'
import type { Area, Crate } from '../../core/areas/state.ts'
import { penEnds, xOf, yOf } from '../../core/frontback/park.ts'
import { spanOf, sxOf, syOf } from '../../core/frontback/pieces.ts'
import { TALL } from '../../core/view/gardenView.ts'
import type { Inspect } from './areasUi.ts'
import { houseWindow } from './houseCard.ts'
import { BACK, met, rideUnder } from '../running/ridesUnder.ts'

/** A window that opens on a click, a piece of the garden, somebody in a crate, the hall guests come in by, or a ride. */
export type Stands = Inspect | { readonly kind: 'piece'; readonly id: number } | { readonly kind: 'crate'; readonly id: number } | { readonly kind: 'gate' } | { readonly kind: 'ride'; readonly id: number }
export interface Pointed { readonly on: HeartId; readonly is: Stands }
interface Box { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly high: number; readonly is: Stands; /** A piece of the garden, an animal or a crate. */ readonly small?: true }
/** Where the line of sight meets what is drawn in a zone, in its metres, the nearest to the eye first. */
export type Drawing = (on: HeartId) => readonly { readonly x: number; readonly y: number; readonly z: number }[]
/** An animal as it is drawn now, in the metres of its zone. */
export interface Drawn { readonly pen: number; readonly x: number; readonly z: number; readonly long: number; readonly tall: number }

/** Of a roof's height so much is met: its ridge is narrower than its walls. */
const ROOF = 0.85
/** How high the day draws them, metres (contract/asset-names.ts): the zoo's own houses, a platform guests look from, and a tower. */
const HOUSE_M = 13, PLATFORM_M = 8, TOWER_M = 18, CRATE_M = 5, ROCK_M = 20

const box = (x: number, y: number, w: number, d: number, high: number, is: Stands): Box => ({ x0: x * M, z0: y * M, x1: (x + w) * M, z1: (y + d) * M, high, is })
/** The window of one of the things that stand in a zone besides its pens; null: it is ground, or is looked through. */
function windowOf(area: Area, p: ParkStand): Stands | null {
  switch (p.what) {
    // The net hangs over everything; a bare rock of the cliffs is ground like any other; the gorge is under it.
    case 'net': case 'crag': case 'gorge': case 'strip': return null
    case 'resort': return { kind: 'resort', id: Number(p.key.slice('resort'.length)) }
    case 'lampHouse': return { kind: 'nursery', id: area.nursery!.id }
    case 'mast': return { kind: 'mast', id: p.cells[0]! }
    case 'lookout': return { kind: 'lookout', id: Number(p.key.slice('lookout'.length)) }
    default: return houseWindow(area, p.key)
  }
}
const boxes = new WeakMap<Area, readonly Box[]>()
/** Everything that stands in a zone but its animals and who waits in a crate. */
function boxesOf(area: Area): readonly Box[] {
  const kept = boxes.get(area)
  if (kept) return kept
  const { site } = area, out: Box[] = []
  for (const p of standsOf(area)) {
    const is = windowOf(area, p)
    if (!is) continue
    // Of a mast the rock under it fills the square, and over that there is a pole.
    if (is.kind === 'mast') out.push(box(p.x, p.y, 1, 1, ROCK_M, is), box(p.x + 0.4, p.y + 0.4, 0.2, 0.2, p.highM, is))
    else out.push(box(p.x, p.y, p.w, p.d, p.highM * ROOF, is))
  }
  for (const b of site.buildings) out.push(box(xOf(b.corner), yOf(b.corner), 2, 2, HOUSE_M * ROOF, b.kind === 'visitorCenter' ? { kind: 'gate' } : { kind: 'building', id: b.id }))
  for (const h of dayHouses(area)) if (h.what === 'rideGate' && area.ride) out.push({ x0: h.at.x - 8, x1: h.at.x + 8, z0: h.at.z - 2, z1: h.at.z + 2, high: 9, is: { kind: 'loop' } })
  for (const p of site.pens) { const { front } = penEnds(p); if (front >= 0) out.push({ x0: (xOf(front) + 0.15) * M, x1: (xOf(front) + 0.85) * M, z0: (yOf(front) + 0.15) * M, z1: (yOf(front) + 0.85) * M, high: p.tower ? TOWER_M : PLATFORM_M, is: { kind: 'pen', id: p.id } }) }
  for (const p of site.decor ?? []) {
    const [w, d] = spanOf(p.kind, p.turn), x0 = sxOf(p.spot) * SPOT.metres, z0 = syOf(p.spot) * SPOT.metres
    out.push({ x0, z0, x1: x0 + w * SPOT.metres, z1: z0 + d * SPOT.metres, high: TALL[p.kind], is: { kind: 'piece', id: p.id }, small: true })
  }
  boxes.set(area, out)
  return out
}

/** What lies lower than this is ground, or paint on it. */
const GROUND_M = 0.4
const within = (b: Box, p: { readonly x: number; readonly y: number; readonly z: number }, by: number): boolean => p.x > b.x0 - by && p.x < b.x1 + by && p.z > b.z0 - by && p.z < b.z1 + by && p.y < b.high + by

/**
 * What stands under a place of the picture, whose ground is `at` (the island's metres), in whichever of his zones; null: it is bare ground, and what lies there is asked of its square.
 * `drawn`: the animals of a zone as they stand now; `pieces`: only the garden's, whatever stands before them; `picture`: asked only where something small may be in sight behind a large box; `mpp`: metres to a pixel.
 */
export function standsUnder(areas: readonly Area[], at: { readonly x: number; readonly z: number }, drawn: (id: HeartId) => readonly Drawn[] = () => [], crates: readonly Crate[] = [], pieces = false, picture: Drawing | null = null, mpp = 0): Pointed | null {
  const under: { readonly on: HeartId; readonly b: Box; readonly up: number }[] = []
  for (const area of areas) {
    const s = areaSpec(area.id), x = at.x - s.x, z = at.z - s.z
    const alive = pieces ? [] : [
      ...drawn(area.id).map((a): Box => { const half = Math.max(1.5, a.long * 0.3); return { x0: a.x - half, x1: a.x + half, z0: a.z - half, z1: a.z + half, high: a.tall, is: { kind: 'pen', id: a.pen }, small: true } }),
      ...crateStands(area, crates).map((c): Box => ({ x0: c.x - 4, x1: c.x + 4, z0: c.z - 4, z1: c.z + 4, high: CRATE_M, is: { kind: 'crate', id: c.crate.key }, small: true })),
    ]
    for (const b of [...boxesOf(area), ...alive]) {
      if (pieces && b.is.kind !== 'piece') continue
      const y = met(b, x, z)
      if (y !== null) under.push({ on: area.id, b, up: y })
    }
  }
  under.sort((p, q) => q.up - p.up)
  const first = under[0], small = under.find((u) => u.b.small)
  let there = first
  if (first && !first.b.small && small && picture) {
    const hit = picture(first.on).find((p) => p.y > GROUND_M), of = (u: typeof first): boolean => u.on === first.on && within(u.b, hit!, 0.5)
    // Its own picture, or nobody's but the ground's: it is the small one. With another thing drawn there it is that one's.
    there = hit ? under.find((u) => u.b.small && of(u)) ?? under.find(of) ?? small : small
  }
  // A ride by what is drawn of it, where nothing stands before that (running/ridesUnder.ts).
  const rides = pieces ? [] : areas.flatMap((area) => { const s = areaSpec(area.id), r = rideUnder(area.site, { x: at.x - s.x, z: at.z - s.z }, mpp); return r ? [{ on: area.id, ...r }] : [] }).sort((p, q) => q.up - p.up)
  if (rides[0] && rides[0].up > (first?.up ?? -1)) return { on: rides[0].on, is: { kind: 'ride', id: rides[0].id } }
  return there ? { on: there.on, is: there.b.is } : null
}

/** The window of the house a zone came with whose ground this square is: its yards lie flat, and are asked for by their squares. */
export function houseOn(area: Area, cell: number): Inspect | null {
  const x = xOf(cell), y = yOf(cell), p = heartOf(area).pieces.find((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.d)
  return p ? houseWindow(area, p.key) : null
}
