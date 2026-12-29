/**
 * What he points at on his land: what the pointer is over in the picture, and not what lies on the ground behind it (2026-12-29: of five people new to the game two clicked on a stable, a hall, a round house of
 * glass, a tower and an animal of the zone next door, and nothing answered). Everything that stands up is a box here, as high as the day draws it; the plan is seen along one line, so the box that
 * line meets first is what he sees there.
 */
import type { ParkStand } from '../../contract/park.ts'
import { areaSpec, heartOf, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { SPOT } from '../../core/data/scenery.ts'
import { dayHouses, standsOf } from '../../core/areas/night.ts'
import type { Area, Crate } from '../../core/areas/state.ts'
import { penEnds, xOf, yOf } from '../../core/frontback/park.ts'
import { spanOf, sxOf, syOf } from '../../core/frontback/pieces.ts'
import { TALL } from '../../core/view/gardenView.ts'
import { crateStands } from './areaEntities.ts'
import type { Inspect } from './areasUi.ts'
import { houseWindow } from './houseCard.ts'

/** A window that opens on a click, a piece of the garden, somebody in a crate, or the hall guests come in by. */
export type Stands = Inspect | { readonly kind: 'piece'; readonly id: number } | { readonly kind: 'crate'; readonly id: number } | { readonly kind: 'gate' }
export interface Pointed { readonly on: HeartId; readonly is: Stands }
interface Box { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly high: number; readonly is: Stands }
/** An animal as it is drawn now, in the metres of its zone. */
export interface Drawn { readonly pen: number; readonly x: number; readonly z: number; readonly long: number; readonly tall: number }

/** The eye is thirty degrees up in the south-east: what stands y metres up covers the ground this many times y behind it, west and north. */
const BACK = 1.2247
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
    out.push({ x0, z0, x1: x0 + w * SPOT.metres, z1: z0 + d * SPOT.metres, high: TALL[p.kind], is: { kind: 'piece', id: p.id } })
  }
  boxes.set(area, out)
  return out
}

/** How high up on the line to the eye a box is met, from the ground at `x`, `z`; null: the line goes by it. */
function met(b: Box, x: number, z: number): number | null {
  const from = Math.max(0, (b.x0 - x) / BACK, (b.z0 - z) / BACK), to = Math.min(b.high, (b.x1 - x) / BACK, (b.z1 - z) / BACK)
  return from <= to ? to : null
}

/**
 * What stands under a place of the picture, whose ground is `at` (the island's metres), in whichever of his zones; null: it is bare ground, and what lies there is asked of its square.
 * `drawn`: the animals of a zone as they stand now; `pieces`: only the garden's, whatever stands before them.
 */
export function standsUnder(areas: readonly Area[], at: { readonly x: number; readonly z: number }, drawn: (id: HeartId) => readonly Drawn[] = () => [], crates: readonly Crate[] = [], pieces = false): Pointed | null {
  let best: Pointed | null = null, up = -1
  for (const area of areas) {
    const s = areaSpec(area.id), x = at.x - s.x, z = at.z - s.z
    const alive = pieces ? [] : [
      ...drawn(area.id).map((a): Box => { const half = Math.max(1.5, a.long * 0.3); return { x0: a.x - half, x1: a.x + half, z0: a.z - half, z1: a.z + half, high: a.tall, is: { kind: 'pen', id: a.pen } } }),
      ...crateStands(area, crates).map((c): Box => ({ x0: c.x - 4, x1: c.x + 4, z0: c.z - 4, z1: c.z + 4, high: CRATE_M, is: { kind: 'crate', id: c.crate.key } })),
    ]
    for (const b of [...boxesOf(area), ...alive]) {
      if (pieces && b.is.kind !== 'piece') continue
      const y = met(b, x, z)
      if (y !== null && y > up) { up = y; best = { on: area.id, is: b.is } }
    }
  }
  return best
}

/** The window of the house a zone came with whose ground this square is: its yards lie flat, and are asked for by their squares. */
export function houseOn(area: Area, cell: number): Inspect | null {
  const x = xOf(cell), y = yOf(cell), p = heartOf(area).pieces.find((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.d)
  return p ? houseWindow(area, p.key) : null
}
