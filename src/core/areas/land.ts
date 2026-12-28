/**
 * The land of the landing, drawn by the island's seed round the ground its strip, its hotel and its command centre stand on, which stays clear: pools, woods and ridges.
 * The same seed draws the same land on every machine. Every other square's is the island's (squares/ground.ts).
 */
import type { Terrain } from '../../contract/park.ts'
import { HEART } from '../data/areas.ts'
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { H, N, W, cellOf, cheb, xOf, yOf } from '../frontback/park.ts'
import * as exact from '../geom/exactMath.ts'
import { createRng, type Rng } from '../rng.ts'

/** How many there are of each, at the least and at the most. */
const POOLS = [2, 3] as const, WOODS = [3, 4] as const, RIDGES = [1, 2] as const
const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + rng.int(hi - lo + 1)

/** Every cell its house stands on: its pieces, its three buildings, its paths and lanes. */
function houseCells(): ReadonlySet<number> {
  const h = HEART.landing, out = new Set<number>()
  const box = (x: number, y: number, w: number, d: number): void => { for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) out.add(cellOf(x + i, y + j)) }
  for (const p of h.pieces) box(p.x, p.y, p.w, p.d)
  for (const b of [h.halt, h.keepers, h.control!]) box(b.x, b.y, BUILDING_SIDE, BUILDING_SIDE)
  for (const run of [...h.paths, ...h.lanes]) for (const [x, y] of run) out.add(cellOf(x, y))
  return out
}

/** Its 30 by 20 cells: open ground, woods, water and ridges, none of them within a cell of the house. */
export function landingLand(seed: number): Terrain[] {
  const out: Terrain[] = Array.from({ length: N }, () => 'open'), near = new Set<number>()
  for (const c of houseCells()) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near.add(cellOf(xOf(c) + dx, yOf(c) + dy))
  const put = (c: number, t: Terrain): void => { if (c >= 0 && !near.has(c) && out[c] === 'open') out[c] = t }
  const root = createRng(seed).fork('area:landing')
  const blob = (rng: Rng, t: Terrain, radius: number, squash: number): void => {
    // The middle of a blob stands clear of the house, so that no wood or pool is a sliver at its edge.
    let at = -1
    for (let i = 0; i < 40 && at < 0; i++) {
      const c = cellOf(2 + rng.int(W - 4), 2 + rng.int(H - 4))
      if (![...near].some((n) => n >= 0 && cheb(n, c) < radius)) at = c
    }
    if (at < 0) return
    const r = Math.ceil(radius) + 1
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (exact.hypot2(dx, dy * squash) + rng.next() * 0.5 <= radius) put(cellOf(xOf(at) + dx, yOf(at) + dy), t)
  }
  const pools = root.fork('pools')
  for (let i = between(pools, POOLS); i > 0; i--) blob(pools, 'water', 1.4 + pools.next() * 1.1, 1.3)
  const ridges = root.fork('ridges')
  for (let i = between(ridges, RIDGES); i > 0; i--) {
    const n = 3 + ridges.int(4), across = ridges.next() < 0.5
    const x = 3 + ridges.int(W - 6 - (across ? n : 0)), y = 6 + ridges.int(H - 7 - (across ? 0 : n))
    for (let k = 0; k < n; k++) put(cellOf(across ? x + k : x, across ? y : y + k), 'ridge')
  }
  const woods = root.fork('woods')
  for (let i = between(woods, WOODS); i > 0; i--) blob(woods, 'forest', 1.5 + woods.next() * 1.5, 1)
  return out
}
