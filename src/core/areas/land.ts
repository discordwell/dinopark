/**
 * The land of an area with a heart, drawn by the island's seed round the ground the heart stands on, which stays clear:
 * a stream, pools, woods and ridges as LAND gives them. The same seed draws the same land on every machine.
 */
import type { Terrain } from '../../contract/park.ts'
import { LAND, heartOf, kindOf, type HeartId } from '../data/areas.ts'
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { H, N, W, cellOf, cheb, xOf, yOf } from '../frontback/park.ts'
import * as exact from '../geom/exactMath.ts'
import { createRng, type Rng } from '../rng.ts'

/** Every cell the heart stands on: its pieces, its three buildings, its paths, its gates and its own pens. */
export function heartCells(heart: HeartId): number[] {
  const h = heartOf({ id: heart })
  const out = new Set<number>()
  const box = (x: number, y: number, w: number, d: number): void => {
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) out.add(cellOf(x + i, y + j))
  }
  for (const p of h.pieces) box(p.x, p.y, p.w, p.d)
  for (const b of [h.halt, h.keepers, ...(h.control ? [h.control] : [])]) box(b.x, b.y, BUILDING_SIDE, BUILDING_SIDE)
  for (const run of [...h.paths, ...h.lanes]) for (const [x, y] of run) out.add(cellOf(x, y))
  for (const [x, y] of [...(h.ride ? [h.ride.out, h.ride.in] : []), ...(h.jeepGate ?? [])]) out.add(cellOf(x, y))
  for (const p of h.pens) box(p.x, p.y, 3, 3)
  for (const [x, y] of h.net?.rocks ?? []) out.add(cellOf(x, y))
  out.delete(-1)
  return [...out].sort((a, b) => a - b)
}

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + rng.int(hi - lo + 1)

/** The area's 30 by 20 cells: open ground, woods, water and ridges, none of them within a cell of the heart. */
export function areaLand(seed: number, heart: HeartId): Terrain[] {
  const out: Terrain[] = Array.from({ length: N }, () => 'open')
  const near = new Set<number>()
  for (const c of heartCells(heart)) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near.add(cellOf(xOf(c) + dx, yOf(c) + dy))
  }
  // Room in front of a gate that leads somewhere: a pool or a ridge there would shut the loop or the range in at once.
  const { ride, jeepGate, net } = heartOf({ id: heart }), gates = [...(ride ? [ride.out, ride.in] : []), ...(jeepGate ?? [])]
  for (const [x, y] of gates) for (let dy = 0; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) near.add(cellOf(x + dx, y + dy))
  const put = (c: number, t: Terrain, over: readonly Terrain[]): void => {
    if (c >= 0 && !near.has(c) && over.includes(out[c]!)) out[c] = t
  }
  const root = createRng(seed).fork(`area:${heart}`)
  const land = LAND[kindOf(heart)]
  const blob = (rng: Rng, t: Terrain, radius: number, squash: number, over: readonly Terrain[]): void => {
    // The middle of a blob stands clear of the heart, so that no wood or pool is a sliver at its edge.
    let at = -1
    for (let i = 0; i < 40 && at < 0; i++) {
      const c = cellOf(2 + rng.int(W - 4), 2 + rng.int(H - 4))
      if (![...near].some((n) => n >= 0 && cheb(n, c) < radius)) at = c
    }
    if (at < 0) return
    const r = Math.ceil(radius) + 1
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (exact.hypot2(dx, dy * squash) + rng.next() * 0.5 <= radius) put(cellOf(xOf(at) + dx, yOf(at) + dy), t, over)
      }
    }
  }
  if (land.stream) {
    // Down the site from the north edge to the south, in its eastern two thirds, bending as it goes.
    const rng = root.fork('stream')
    let x = 17 + rng.int(9)
    for (let y = 0; y < H; y++) {
      put(cellOf(x, y), 'water', ['open'])
      if (rng.next() < 0.4) {
        const next = Math.min(W - 2, Math.max(15, x + (rng.next() < 0.5 ? -1 : 1)))
        put(cellOf(next, y), 'water', ['open'])
        x = next
      }
    }
  }
  // The cliffs' rocks stand before the rest of the land is laid, so that pools and woods come round them.
  for (const [x, y] of net?.rocks ?? []) out[cellOf(x, y)] = 'ridge'
  if (land.crags) crags(root.fork('crags'), between(root.fork('crags:n'), land.crags), out, near, heart)
  const pools = root.fork('pools')
  for (let i = between(pools, land.pools); i > 0; i--) blob(pools, 'water', 1.4 + pools.next() * 1.1, 1.3, ['open'])
  const ridges = root.fork('ridges')
  for (let i = between(ridges, land.ridges); i > 0; i--) {
    const n = 3 + ridges.int(4), across = ridges.next() < 0.5
    const x = 3 + ridges.int(W - 6 - (across ? n : 0)), y = 6 + ridges.int(H - 7 - (across ? 0 : n))
    for (let k = 0; k < n; k++) put(cellOf(across ? x + k : x, across ? y : y + k), 'ridge', ['open'])
  }
  const woods = root.fork('woods')
  for (let i = between(woods, land.woods); i > 0; i--) blob(woods, 'forest', 1.5 + woods.next() * 1.5, 1, ['open'])
  return out
}

/**
 * Rocks for masts (R275): one to three squares each, spread over the site so that from any mast there are others within
 * the rope's reach on several sides, and none so near another that the two are one choice.
 */
function crags(rng: Rng, n: number, out: Terrain[], near: ReadonlySet<number>, heart: HeartId): void {
  const at: number[] = (heartOf({ id: heart }).net?.rocks ?? []).map(([x, y]) => cellOf(x, y))
  for (let i = 0; i < n; i++) {
    // Of a handful of places, the one that stands furthest from the rocks there are already.
    let best = -1, far = 3.9
    for (let k = 0; k < 14; k++) {
      const c = cellOf(1 + rng.int(W - 2), 1 + rng.int(H - 2))
      if (near.has(c) || out[c] !== 'open') continue
      const d = Math.min(...at.map((a) => exact.hypot2(xOf(a) - xOf(c), yOf(a) - yOf(c))))
      if (d > far && (best < 0 || d < 8)) { best = c; far = d }
    }
    if (best < 0) continue
    at.push(best)
    out[best] = 'ridge'
    for (let m = rng.int(3); m > 0; m--) {
      const c = cellOf(xOf(best) + (rng.next() < 0.5 ? 1 : 0), yOf(best) + (rng.next() < 0.5 ? 1 : 0))
      if (c >= 0 && !near.has(c) && out[c] === 'open') out[c] = 'ridge'
    }
  }
}
