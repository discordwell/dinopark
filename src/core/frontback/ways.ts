/**
 * 04 3.2: the guest path and the keeper lane lay themselves. Each is the cheapest route, in money,
 * from the set it joins to the cell that needs it: "a path is never wrong, only long". The price is
 * known before the click because the hand runs the same function on a copy.
 */
import { LAY } from '../data/frontBack.ts'
import { cellOfSpot, laidOn } from './pieces.ts'
import { H, KIND, N, W, doorOf, isLane, isPath, isSolid, maxXOf, penEnds, xOf, yOf, type Draft, type FbPark, type FbPiece, type ParcelOf } from './park.ts'

export type Mode = 'path' | 'lane'

export interface Field {
  /** $M to lay a route from the set to each cell (0 on the set, Infinity where none can go). */
  readonly dist: Float64Array
  /** The cell each cell's cheapest route comes from, -1 on the set. */
  readonly prev: Int32Array
}

const heapD = new Float64Array(N * 4)
const heapI = new Int32Array(N * 4)
const enterM = new Float64Array(N)

/** What entering each cell costs a route of `mode`, Infinity where it cannot go. One array for whoever asks last. */
function enterCosts(park: Pick<FbPark, 'kind' | 'terrain'> & ParcelOf, mode: Mode): Float64Array {
  const { kind, terrain } = park, maxX = maxXOf(park), prices = LAY[mode], own = mode === 'path' ? KIND.path : KIND.lane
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
/** The cheapest route to one cell: the one `fieldOf` has there, looked for no further than that. */
export function wayTo(park: Laying, mode: Mode, target: number, shy: Shy | null = null): Way | null {
  if (target < 0) return null
  search(park, mode, shy, target, scratch, scratchRank)
  return routeTo(park, mode, scratch, target)
}
/** Fills a field; with `only`, as far as that one cell. */
function search(park: Laying, mode: Mode, shy: Shy | null, only: number, { dist, prev }: Field, ranks: Float64Array): void {
  dist.fill(Infinity)
  prev.fill(-1)
  // What a route is chosen by: its price, and what it would tear up. The same as `dist` where nothing is laid.
  const garden = gardened(park.decor), rank = garden || shy ? ranks.fill(Infinity) : dist
  const costs = enterCosts(park, mode), roundM = GOES_ROUND_M[mode], shyCells = shy?.cells, shyM = shy?.m ?? 0
  let n = 0
  const push = (d: number, i: number): void => {
    let k = n++
    heapD[k] = d; heapI[k] = i
    while (k > 0) {
      const p = (k - 1) >> 1
      if (heapD[p]! <= heapD[k]!) break
      const td = heapD[p]!, ti = heapI[p]!
      heapD[p] = heapD[k]!; heapI[p] = heapI[k]!; heapD[k] = td; heapI[k] = ti
      k = p
    }
  }
  const own = mode === 'path' ? isPath : isLane
  for (let i = 0; i < N; i++) if (own(park.kind[i]!)) { rank[i] = dist[i] = 0; push(0, i) }
  while (n > 0) {
    const d = heapD[0]!, i = heapI[0]!
    n--
    heapD[0] = heapD[n]!; heapI[0] = heapI[n]!
    let k = 0
    for (;;) {
      let c = 2 * k + 1
      if (c >= n) break
      if (c + 1 < n && heapD[c + 1]! < heapD[c]!) c++
      if (heapD[k]! <= heapD[c]!) break
      const td = heapD[k]!, ti = heapI[k]!
      heapD[k] = heapD[c]!; heapI[k] = heapI[c]!; heapD[c] = td; heapI[c] = ti
      k = c
    }
    if (d > rank[i]!) continue
    // Nothing further off changes the way to a cell that has been come to.
    if (i === only) break
    const x = xOf(i), y = yOf(i)
    for (let s = 0; s < 4; s++) {
      const nx = s === 0 ? x + 1 : s === 1 ? x - 1 : x
      const ny = s === 2 ? y + 1 : s === 3 ? y - 1 : y
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
      const j = ny * W + nx
      const cost = costs[j]!
      if (cost === Infinity) continue
      const nd = d + cost + (garden !== null && garden[j] ? roundM : 0) + (shyCells !== undefined && shyCells[j] ? shyM : 0)
      if (nd < rank[j]! - 1e-9) { rank[j] = nd; dist[j] = dist[i]! + cost; prev[j] = i; push(nd, j) }
    }
  }
}

/** The new cells a route would lay, its target first; the cell of the set it comes from, and the price. */
export interface Way { readonly cells: number[]; readonly root: number; readonly priceM: number }
/** The route to `target`; null when none can reach it. */
export function routeTo(park: Pick<FbPark, 'kind' | 'terrain'> & ParcelOf, mode: Mode, field: Field, target: number): Way | null {
  if (target < 0 || field.dist[target] === Infinity) return null
  const own = mode === 'path' ? isPath : isLane
  const cells: number[] = []
  let c = target
  for (; c >= 0 && !own(park.kind[c]!); c = field.prev[c]!) cells.push(c)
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
  for (const l of draft.lines ?? []) for (const p of l.posts) if (p.what === 'station') climb(keepPath, draft.pathParent, p.door)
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

/** Steps over the cells `walkable` allows from `sources` (breadth first, four neighbours); -1 unreached. */
export function stepsFrom(park: Pick<FbPark, 'kind'>, sources: readonly number[], walkable: (k: number) => boolean): Int16Array {
  const steps = new Int16Array(N).fill(-1)
  const queue = new Int32Array(N)
  let head = 0, tail = 0
  for (const s of sources) if (s >= 0 && steps[s]! < 0 && walkable(park.kind[s]!)) { steps[s] = 0; queue[tail++] = s }
  while (head < tail) {
    const i = queue[head++]!, x = xOf(i), y = yOf(i)
    for (let s = 0; s < 4; s++) {
      const nx = s === 0 ? x + 1 : s === 1 ? x - 1 : x
      const ny = s === 2 ? y + 1 : s === 3 ? y - 1 : y
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
      const j = ny * W + nx
      if (steps[j]! >= 0 || !walkable(park.kind[j]!)) continue
      steps[j] = steps[i]! + 1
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
