/**
 * 04 3.2: the guest path and the keeper lane lay themselves. Each is the cheapest route, in money,
 * from the set it joins to the cell that needs it: "a path is never wrong, only long". The price is
 * known before the click because the hand runs the same function on a copy.
 */
import { LAY } from '../data/frontBack.ts'
import { cellOfSpot, laidOn } from './pieces.ts'
import { H, KIND, N, W, doorOf, isLane, isPath, isSolid, linesHere, maxXOf, penEnds, xOf, yOf, type Draft, type FbPark, type FbPiece, type ParcelOf } from './park.ts'

export type Mode = 'path' | 'lane'

export interface Field {
  /** $M to lay a route from the set to each cell (0 on the set, Infinity where none can go). */
  readonly dist: Float64Array
  /** The cell each cell's cheapest route comes from, -1 on the set. */
  readonly prev: Int32Array
}

const heapD = new Float64Array(N * 4)
const heapI = new Int32Array(N * 4)

/** What entering each cell costs a route of `mode`, Infinity where it cannot go. */
export function enterCosts(park: Pick<FbPark, 'kind' | 'terrain'> & ParcelOf, mode: Mode): Float64Array {
  const enterM = new Float64Array(N), { kind, terrain } = park, maxX = maxXOf(park), prices = LAY[mode], own = mode === 'path' ? KIND.path : KIND.lane
  for (let c = 0, x = 0; c < N; c++, x = x === W - 1 ? 0 : x + 1) {
    const k = kind[c]!, t = terrain[c]
    enterM[c] = x > maxX || t === 'ridge' || isSolid(k) ? Infinity
      : k === own || k === KIND.under ? 0
      : k !== KIND.free ? LAY.underpass
      : t === 'water' ? prices.water : t === 'forest' ? prices.forest : prices.open
  }
  return enterM
}

/**
 * What a way goes round rather than through a square where the player laid scenery: as if it cost so much more, though it
 * does not; five or six squares of either. (The lab's own lanes went through the middle of a flower bed laid the day before, by
 * nobody's click; the walk to a new pen cut a hedge in two, 2026-12-24.)
 */
const GOES_ROUND_M = { path: 1, lane: 0.6 } as const
const gardens = new WeakMap<readonly FbPiece[], Uint8Array>()
function gardened(decor: FbPark['decor']): Uint8Array | null {
  if (!decor?.length) return null
  let out = gardens.get(decor)
  if (!out) {
    out = new Uint8Array(N)
    for (const spot of laidOn(decor).keys()) out[cellOfSpot(spot)] = 1
    gardens.set(decor, out)
  }
  return out
}

type Laying = Pick<FbPark, 'kind' | 'terrain' | 'decor'> & ParcelOf
/** Squares a route goes round as if each cost `m` more (laneOff.ts). */
export interface Shy { readonly cells: Uint8Array; readonly m: number }
/** Cheapest routes from every cell of the set `mode` to every cell (Dijkstra, four neighbours). */
export function fieldOf(park: Laying, mode: Mode): Field {
  const field = { dist: new Float64Array(N), prev: new Int32Array(N) }
  search(park, mode, null, -1, field, new Float64Array(N))
  return field
}
const scratch = { dist: new Float64Array(N), prev: new Int32Array(N) }, scratchRank = new Float64Array(N)
/** The cheapest route to one cell: the one `fieldOf` has there, looked for no further than that. `costs`: `enterCosts` of the same ground, for who asks more than once. */
export function wayTo(park: Laying, mode: Mode, target: number, shy: Shy | null = null, costs?: Float64Array): Way | null {
  if (target < 0) return null
  search(park, mode, shy, target, scratch, scratchRank, costs)
  return routeTo(park, mode, scratch, target)
}
/** Fills a field; with `only`, as far as that one cell. */
function search(park: Laying, mode: Mode, shy: Shy | null, only: number, { dist, prev }: Field, ranks: Float64Array, costs = enterCosts(park, mode)): void {
  dist.fill(Infinity)
  prev.fill(-1)
  // What a route is chosen by: its price, and what it would tear up. The same as `dist` where nothing is laid.
  const garden = gardened(park.decor), rank = garden || shy ? ranks.fill(Infinity) : dist
  const roundM = GOES_ROUND_M[mode], shyCells = shy?.cells, shyM = shy?.m ?? 0
  // The nearest first, in a heap. Of two as near the heap says which comes first, and so by which of two ways as cheap a route goes: it is written out here, for the
  // assistant looks for hundreds of ways for one word (D217), and is not to be put in another order.
  let n = 0
  const own = mode === 'path' ? KIND.path : KIND.lane, { kind } = park
  for (let i = 0; i < N; i++) if (kind[i] === own || kind[i] === KIND.under) { rank[i] = dist[i] = 0; heapD[n] = 0; heapI[n++] = i }
  while (n > 0) {
    const d = heapD[0]!, i = heapI[0]!
    n--
    // The last one goes to the top, and down past what is nearer.
    const lastD = heapD[n]!, lastI = heapI[n]!
    let k = 0
    for (let c = 1; c < n; c = 2 * k + 1) {
      if (c + 1 < n && heapD[c + 1]! < heapD[c]!) c++
      const nearer = heapD[c]!
      if (lastD <= nearer) break
      heapD[k] = nearer; heapI[k] = heapI[c]!
      k = c
    }
    heapD[k] = lastD; heapI[k] = lastI
    if (d > rank[i]!) continue
    // Nothing further off changes the way to a cell that has been come to.
    if (i === only) break
    const far = dist[i]!
    for (let s = 4 * i, end = s + 4; s < end; s++) {
      const j = BESIDE[s]!
      if (j < 0) continue
      const cost = costs[j]!
      let nd = d + cost
      if (garden !== null && garden[j] !== 0) nd += roundM
      if (shyCells !== undefined && shyCells[j] !== 0) nd += shyM
      if (nd < rank[j]! - 1e-9) {
        rank[j] = nd; dist[j] = far + cost; prev[j] = i
        let q = n++
        while (q > 0) {
          const up = (q - 1) >> 1, upD = heapD[up]!
          if (upD <= nd) break
          heapD[q] = upD; heapI[q] = heapI[up]!
          q = up
        }
        heapD[q] = nd; heapI[q] = j
      }
    }
  }
}
/** The cells beside each: to the east, the west, the south and the north, -1 where the site ends. */
export const BESIDE = Int16Array.from({ length: 4 * N }, (_, s) => {
  const x = xOf(s >> 2), y = yOf(s >> 2), side = s & 3
  return side === 0 ? (x + 1 < W ? (s >> 2) + 1 : -1) : side === 1 ? (x > 0 ? (s >> 2) - 1 : -1) : side === 2 ? (y + 1 < H ? (s >> 2) + W : -1) : y > 0 ? (s >> 2) - W : -1
})

/** The new cells a route would lay, its target first; the cell of the set it comes from, and the price. */
export interface Way { readonly cells: number[]; readonly root: number; readonly priceM: number }
/** The route to `target`; null when none can reach it. */
export function routeTo(park: Pick<FbPark, 'kind' | 'terrain'> & ParcelOf, mode: Mode, field: Field, target: number): Way | null {
  if (target < 0 || field.dist[target] === Infinity) return null
  const own = mode === 'path' ? isPath : isLane, { kind } = park, { prev } = field
  const cells: number[] = []
  let c = target
  for (; c >= 0 && !own(kind[c]!); c = prev[c]!) cells.push(c)
  return { cells, root: c, priceM: field.dist[target]! }
}

/** Lays a route on the draft: each new cell joins the set with the cell it came from as its parent. */
export function layRoute(draft: Draft, mode: Mode, { cells, root }: Pick<Way, 'cells' | 'root'>): void {
  const parent = mode === 'path' ? draft.pathParent : draft.laneParent
  cells.forEach((c, i) => {
    const k = draft.kind[c]!
    draft.kind[c] = k === KIND.free ? (mode === 'path' ? KIND.path : KIND.lane) : KIND.under
    parent[c] = cells[i + 1] ?? root
  })
}

/**
 * After a move or a sale: drops every laid cell nothing still stands at the end of. What a cell
 * keeps is its chain of parents from a pen's front or back, a building's door, or a root.
 */
export function prune(draft: Draft): void {
  const keepPath = new Uint8Array(N), keepLane = new Uint8Array(N)
  const climb = (keep: Uint8Array, parent: Int16Array, from: number): void => {
    for (let c = from; c >= 0 && !keep[c] && parent[c] !== -2; c = parent[c]!) keep[c] = 1
  }
  for (let c = 0; c < N; c++) {
    if (draft.pathParent[c] === -1) keepPath[c] = 1
    if (draft.laneParent[c] === -1) keepLane[c] = 1
  }
  for (const p of draft.pens) {
    const { front, back } = penEnds(p)
    if (front >= 0) climb(keepPath, draft.pathParent, front)
    if (back >= 0) climb(keepLane, draft.laneParent, back)
  }
  for (const g of [...(draft.herd ? [draft.herd] : []), ...draft.grounds]) {
    if (g.front >= 0) climb(keepPath, draft.pathParent, g.front)
    if (g.back >= 0) climb(keepLane, draft.laneParent, g.back)
  }
  // A gondola's station keeps the path at its door, and a coaster's.
  for (const l of linesHere(draft)) for (const p of l.posts) if (p.what === 'station') climb(keepPath, draft.pathParent, p.door)
  for (const c of draft.coasters ?? []) climb(keepPath, draft.pathParent, c.station.door)
  for (const b of draft.buildings) {
    const door = doorOf(b)
    if (door < 0) continue
    if (b.kind === 'visitorCenter') climb(keepPath, draft.pathParent, door)
    else climb(keepLane, draft.laneParent, door)
  }
  for (let c = 0; c < N; c++) {
    const k = draft.kind[c]!
    const p = isPath(k) && !keepPath[c], l = isLane(k) && !keepLane[c]
    if (!p && !l) continue
    if (p) draft.pathParent[c] = -2
    if (l) draft.laneParent[c] = -2
    const path = isPath(k) && !p, lane = isLane(k) && !l
    draft.kind[c] = path && lane ? KIND.under : path ? KIND.path : lane ? KIND.lane : KIND.free
  }
}

const queue = new Int16Array(N)
/** Steps over the cells `walkable` allows from `sources` (breadth first, four neighbours); -1 unreached. */
export function stepsFrom({ kind }: Pick<FbPark, 'kind'>, sources: readonly number[], walkable: (k: number) => boolean): Int16Array {
  const steps = new Int16Array(N).fill(-1)
  let head = 0, tail = 0
  for (const s of sources) if (s >= 0 && steps[s]! < 0 && walkable(kind[s]!)) { steps[s] = 0; queue[tail++] = s }
  while (head < tail) {
    const i = queue[head++]!, next = steps[i]! + 1
    for (let s = 4 * i, end = s + 4; s < end; s++) {
      const j = BESIDE[s]!
      if (j < 0 || steps[j]! >= 0 || !walkable(kind[j]!)) continue
      steps[j] = next
      queue[tail++] = j
    }
  }
  return steps
}

/** The cell a walker on `at` goes to next along `field` (steps to where it goes), or -1 at its end or off it. `lean` picks between equal ways. */
export function nextCell(field: Int16Array, at: number, lean: number): number {
  const d = field[at]!
  if (d <= 0) return -1
  const x = xOf(at), y = yOf(at)
  for (let k = 0; k < 4; k++) {
    const s = (k + lean) & 3
    const nx = x + (s === 0 ? 1 : s === 2 ? -1 : 0), ny = y + (s === 1 ? 1 : s === 3 ? -1 : 0)
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
    if (field[ny * W + nx] === d - 1) return ny * W + nx
  }
  return -1
}
