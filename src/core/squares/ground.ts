/**
 * The ground of the whole island, drawn once by its seed (data/squares.ts DRAWN, LIES): each square rock, wood, plain, meadow or shore, and on it the woods, pools, rocks and the streams,
 * cell by cell, before anybody buys any of it. A zone's site is cut out of this, so what he saw is what he gets, and two zones that touch have one ground. Pure.
 */
import type { Terrain } from '../../contract/park.ts'
import { areaLand } from '../areas/land.ts'
import { BLOCK, DRAWN, GRID, LIES, SQUARES, SQUARE_CELLS as S, colOf, rowOf, squareAt, squareIs, type SquareLand } from '../data/squares.ts'
import * as exact from '../geom/exactMath.ts'
import { createRng, type Rng } from '../rng.ts'
import { besides, blockOf, fromTown } from './zones.ts'

export const WIDE = GRID.w * S
export const DEEP = GRID.h * S

export interface IsleGround {
  /** What each square is; null for the sea, the lake and the town. */
  readonly squares: readonly (SquareLand | null)[]
  /** WIDE by DEEP cells of 24 m, row by row from the north-west. The sea is water. */
  readonly cells: readonly Terrain[]
}

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + rng.int(hi - lo + 1)

/** Each square's ground. */
function squaresOf(root: Rng): (SquareLand | null)[] {
  const rng = root.fork('squares'), land = SQUARES.filter((q) => squareIs(q) === 'land'), out: (SquareLand | null)[] = SQUARES.map((q) => (squareIs(q) === 'landing' ? 'shore' : null))
  const bySea = (q: number): boolean => besides(q).some((n) => n < 0 || squareIs(n) === 'sea')
  for (const q of land) {
    const { grounds } = DRAWN.byDistance.find((b) => fromTown(q) >= b.from)!, r = rng.next(), rim = rng.next()
    out[q] = bySea(q) && rim < DRAWN.rim ? 'shore' : grounds.find(([, upTo]) => r < upTo)![0]
  }
  // Woods with woods and plains with plains: one after another, some take the ground of one beside them.
  for (const q of land) {
    const near = besides(q).filter((n) => n >= 0 && squareIs(n) === 'land'), alike = rng.next(), which = near[rng.int(near.length)]!
    if (alike < DRAWN.alike && out[which] !== 'shore' && out[q] !== 'shore') out[q] = out[which]!
  }
  // The high land: patches of squares that touch, in the middle of the island.
  const [from, to] = DRAWN.rock.columns
  for (const n of DRAWN.rock.patches) {
    const can = land.filter((q) => out[q] !== 'high' && colOf(q) >= from && colOf(q) <= to && !besides(q).some((b) => b >= 0 && out[b] === 'high')), patch = [can[rng.int(can.length)]!]
    while (patch.length < n) {
      const next = [...new Set(patch.flatMap(besides))].filter((q) => can.includes(q) && !patch.includes(q))
      if (next.length === 0) break
      patch.push(next[rng.int(next.length)]!)
    }
    for (const q of patch) out[q] = 'high'
  }
  // A fair start: open land beside the landing, for a zoo.
  const first = SQUARES.filter((q) => squareIs(q) === 'landing').flatMap(besides).filter((q) => q >= 0 && squareIs(q) === 'land')
  if (!first.some((q) => out[q] === 'meadow')) out[first[rng.int(first.length)]!] = 'meadow'
  return out
}

function draw(seed: number): IsleGround {
  const root = createRng(seed).fork('isle'), squares = squaresOf(root), cells: Terrain[] = Array.from({ length: WIDE * DEEP }, () => 'open')
  const cell = (x: number, y: number): number => (x < 0 || y < 0 || x >= WIDE || y >= DEEP ? -1 : y * WIDE + x)
  const squareOf = (x: number, y: number): number => squareAt(Math.floor(x / S), Math.floor(y / S))
  const put = (x: number, y: number, t: Terrain): void => { const c = cell(x, y); if (c >= 0 && cells[c] === 'open' && squares[squareOf(x, y)] !== null) cells[c] = t }
  // The lake, round in its squares, and the streams: down from the high land into it, and out of it to the sea.
  const lake = SQUARES.filter((q) => squareIs(q) === 'lake')
  for (let y = 0; y < DEEP; y++) for (let x = 0; x < WIDE; x++) {
    const q = squareOf(x, y), is = squareIs(q)
    if (is === 'sea') cells[cell(x, y)] = 'water'
    // As far from its middle as the farthest of its shore allows: 3.6 cells round every point of the line between its squares' middles.
    else if (is === 'lake') {
      const near = Math.min(...lake.map((k) => { const mx = (colOf(k) + 0.5) * S, my = (rowOf(k) + 0.5) * S; return exact.hypot2(x + 0.5 - mx, y + 0.5 - my) })), bridged = lake.some((k) => lake.includes(squareAt(colOf(k) + 1, rowOf(k))) && Math.abs(y + 0.5 - (rowOf(k) + 0.5) * S) < 3 && x >= (colOf(k) + 0.5) * S && x < (colOf(k) + 1.5) * S)
        || lake.some((k) => lake.includes(squareAt(colOf(k), rowOf(k) + 1)) && Math.abs(x + 0.5 - (colOf(k) + 0.5) * S) < 3 && y >= (rowOf(k) + 0.5) * S && y < (rowOf(k) + 1.5) * S)
      if (near < 4.4 || bridged) cells[cell(x, y)] = 'water'
    }
  }
  const stream = (rng: Rng, x0: number, y0: number, y1: number): void => {
    let x = x0
    for (let y = y0; y < y1; y++) {
      put(x, y, 'water')
      if (rng.next() < 0.45) { x = Math.max(1, Math.min(WIDE - 2, x + (rng.next() < 0.5 ? -1 : 1))); put(x, y, 'water') }
    }
  }
  const low = Math.max(...lake.map(rowOf)), high = Math.min(...lake.map(rowOf)), south = lake.find((q) => rowOf(q) === low)!, north = lake.find((q) => rowOf(q) === high)!
  stream(root.fork('stream:south'), colOf(south) * S + 5, (low + 1) * S - 2, DEEP)
  const rising = root.fork('stream:north')
  stream(rising, colOf(north) * S + 5, S + rising.int(S), high * S + 2)
  // The landing's own ground, which its strip, its hotel and its command centre are laid on.
  const home = blockOf('landing'), its = areaLand(seed, 'landing')
  its.forEach((t, i) => { const w = BLOCK.w * S; cells[cell(home.x * S + (i % w), home.y * S + Math.floor(i / w))] = t })
  const rocks: (readonly [number, number])[] = []
  for (const q of SQUARES) {
    const ground = squares[q]
    if (ground == null || squareIs(q) !== 'land') continue
    const rng = root.fork(`square:${q}`), lies = LIES[ground], x0 = colOf(q) * S, y0 = rowOf(q) * S
    // Rocks a mast can stand on: of a few places the one farthest from those there are, never so near another that the two are one choice.
    for (let i = between(rng, lies.rocks); i > 0; i--) {
      let best: readonly [number, number] | null = null, far = 3.9
      for (let k = 0; k < 14; k++) {
        const x = x0 + rng.int(S), y = y0 + rng.int(S)
        if (cells[cell(x, y)] !== 'open') continue
        const d = Math.min(99, ...rocks.map(([a, b]) => exact.hypot2(a - x, b - y)))
        if (d > far && (best === null || d < 7)) { best = [x, y]; far = d }
      }
      if (best === null) continue
      rocks.push(best)
      put(best[0], best[1], 'ridge')
      for (let m = rng.int(3); m > 0; m--) put(best[0] + (rng.next() < 0.5 ? 1 : 0), best[1] + (rng.next() < 0.5 ? 1 : 0), 'ridge')
    }
    const blob = (t: Terrain, radius: number, squash: number): void => {
      const cx = x0 + rng.int(S), cy = y0 + rng.int(S), r = Math.ceil(radius) + 1
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (exact.hypot2(dx, dy * squash) + rng.next() * 0.5 <= radius && squareIs(squareOf(cx + dx, cy + dy)) === 'land') put(cx + dx, cy + dy, t)
      }
    }
    for (let i = between(rng, lies.pools); i > 0; i--) blob('water', 1.2 + rng.next() * 0.9, 1.3)
    for (let i = between(rng, lies.woods); i > 0; i--) blob('forest', 1.6 + rng.next() * 1.5, 1)
  }
  return { squares, cells }
}

const drawn = new Map<number, IsleGround>()
export function groundOf(seed: number): IsleGround {
  let g = drawn.get(seed)
  if (g === undefined) {
    if (drawn.size > 40) drawn.clear()
    drawn.set(seed, (g = draw(seed)))
  }
  return g
}
/** The island's ground under a block's 30 by 20 cells; what lies off the grid is sea. */
export function siteGround(seed: number, block: { readonly x: number; readonly y: number }): Terrain[] {
  const { cells } = groundOf(seed), w = BLOCK.w * S
  return Array.from({ length: w * BLOCK.h * S }, (_, i) => {
    const x = block.x * S + (i % w), y = block.y * S + Math.floor(i / w)
    return x < 0 || y < 0 || x >= WIDE || y >= DEEP ? 'water' : cells[y * WIDE + x]!
  })
}
/** What some squares are. */
export const groundsOf = (seed: number, squares: readonly number[]): readonly SquareLand[] => { const all = groundOf(seed).squares; return squares.flatMap((q) => all[q] ?? []) }
