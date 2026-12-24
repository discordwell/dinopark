import type { ColliderSet } from './colliders.ts'
import { cellCenter, cellOf, type SquareGrid } from './grid.ts'
import { gapTo, shapeBounds } from './shapes.ts'
import type { Bounds, Vec2 } from './vec2.ts'

/** Where an agent of one size can walk, by cell index `j * cols + i`. */
export interface NavGrid extends SquareGrid {
  readonly cols: number
  readonly rows: number
  /** 1 where the agent could touch something that blocks movement somewhere in the cell. */
  readonly blocked: Uint8Array
  /** Walkable cells share a label exactly when a path joins them; blocked cells hold -1. */
  readonly region: Int32Array
}

/**
 * A cell is walkable when an agent of `agentRadius` centred anywhere in it touches nothing that
 * blocks movement, so a path through walkable cells is clear for that agent.
 */
export function buildNavGrid(set: ColliderSet, bounds: Bounds, cellSize: number, agentRadius: number, solids: readonly Bounds[] = []): NavGrid {
  const grid = { origin: bounds.min, cellSize }
  const cols = Math.ceil((bounds.max.x - bounds.min.x) / cellSize)
  const rows = Math.ceil((bounds.max.z - bounds.min.z) / cellSize)
  const blocked = new Uint8Array(cols * rows)
  // `solids`: whole footprints no way enters (a cell whose centre is inside one), though a walker narrower than the agent may.
  for (const s of solids) {
    const lo = cellOf(grid, s.min)
    const hi = cellOf(grid, s.max)
    for (let j = Math.max(0, lo.j); j <= Math.min(rows - 1, hi.j); j++) {
      for (let i = Math.max(0, lo.i); i <= Math.min(cols - 1, hi.i); i++) {
        const p = cellCenter(grid, { i, j })
        if (p.x >= s.min.x && p.x <= s.max.x && p.z >= s.min.z && p.z <= s.max.z) blocked[j * cols + i] = 1
      }
    }
  }
  // No point of a cell is farther than half its diagonal from its centre.
  const clearance = agentRadius + cellSize * Math.SQRT1_2
  for (const c of set.colliders) {
    if (!c.blocksMove) continue
    const b = shapeBounds(c.shape)
    const lo = cellOf(grid, { x: b.min.x - clearance, z: b.min.z - clearance })
    const hi = cellOf(grid, { x: b.max.x + clearance, z: b.max.z + clearance })
    const i0 = Math.max(0, lo.i), i1 = Math.min(cols - 1, hi.i), j1 = Math.min(rows - 1, hi.j)
    for (let j = Math.max(0, lo.j); j <= j1; j++) for (let i = i0, k = j * cols + i0; i <= i1; i++, k++) {
      if (blocked[k] === 0 && gapTo(c.shape, bounds.min.x + (i + 0.5) * cellSize, bounds.min.z + (j + 0.5) * cellSize) < clearance) blocked[k] = 1
    }
  }
  return { ...grid, cols, rows, blocked, region: labelRegions(cols, rows, blocked) }
}

/**
 * A short list of waypoints from `from` to `to` through walkable cells, or null when the two are not
 * joined or either lies outside the grid. The first waypoint is the start and the last is the goal.
 * A start or goal in a blocked cell moves to the centre of the nearest walkable cell that is joined
 * to the other end. Moves go eight ways and never cut a blocked cell's corner.
 */
export function findPath(grid: NavGrid, from: Vec2, to: Vec2): Vec2[] | null {
  const a = indexOf(grid, from)
  const b = indexOf(grid, to)
  if (a < 0 || b < 0) return null
  const start = grid.blocked[a] ? nearestWalkable(grid, a, () => true) : a
  if (start < 0) return null
  const region = grid.region[start]
  const goal = grid.blocked[b] ? nearestWalkable(grid, b, (k) => grid.region[k] === region) : b
  if (goal < 0 || grid.region[goal] !== region) return null
  const cells = aStar(grid, start, goal)
  if (!cells) return null
  const middle = cells.slice(1, -1).map((k) => centerOf(grid, k))
  return stringPull(grid, [start === a ? from : centerOf(grid, start), ...middle, goal === b ? to : centerOf(grid, goal)])
}

/** Whether the segment from `p` to `q` stays in walkable cells without cutting a blocked corner. */
function walkableLine(grid: NavGrid, p: Vec2, q: Vec2): boolean {
  const { cellSize: s, origin } = grid
  let { i, j } = cellOf(grid, p)
  const end = cellOf(grid, q)
  const dx = q.x - p.x
  const dz = q.z - p.z
  const si = Math.sign(dx)
  const sj = Math.sign(dz)
  // Fractions of the segment until the next column and row boundary, and per whole cell.
  let tx = dx === 0 ? Infinity : (origin.x + (i + (dx > 0 ? 1 : 0)) * s - p.x) / dx
  let tz = dz === 0 ? Infinity : (origin.z + (j + (dz > 0 ? 1 : 0)) * s - p.z) / dz
  const stepX = Math.abs(s / dx)
  const stepZ = Math.abs(s / dz)
  if (isBlocked(grid, i, j)) return false
  while (i !== end.i || j !== end.j) {
    const corner = i !== end.i && j !== end.j && Math.abs(tx - tz) <= 1e-9 * Math.max(tx, tz)
    if (corner) {
      if (isBlocked(grid, i + si, j) || isBlocked(grid, i, j + sj)) return false
      i += si
      j += sj
      tx += stepX
      tz += stepZ
    } else if (j === end.j || (i !== end.i && tx < tz)) {
      i += si
      tx += stepX
    } else {
      j += sj
      tz += stepZ
    }
    if (isBlocked(grid, i, j)) return false
  }
  return true
}

function isBlocked(grid: NavGrid, i: number, j: number): boolean {
  return i < 0 || j < 0 || i >= grid.cols || j >= grid.rows || grid.blocked[j * grid.cols + i] === 1
}

function indexOf(grid: NavGrid, p: Vec2): number {
  const { i, j } = cellOf(grid, p)
  return i < 0 || j < 0 || i >= grid.cols || j >= grid.rows ? -1 : j * grid.cols + i
}

const centerOf = (grid: NavGrid, k: number): Vec2 => cellCenter(grid, { i: k % grid.cols, j: Math.floor(k / grid.cols) })

/**
 * A* over cell indices: the cells from `start` to `goal`, or null. The octile heuristic never
 * overestimates and is consistent, so a cell taken from the open list already has its best cost.
 */
function aStar(grid: NavGrid, start: number, goal: number): number[] | null {
  const { cols, rows, blocked } = grid
  const n = blocked.length
  const gi = goal % cols
  const gj = Math.floor(goal / cols)
  const g = new Float64Array(n).fill(Infinity)
  const f = new Float64Array(n)
  const h = new Float64Array(n)
  const parent = new Int32Array(n).fill(-1)
  // Ties go to the cell nearer the goal, so the search runs straight at it across open ground.
  const open = createOpenList(n, (a, b) => f[a]! < f[b]! || (f[a] === f[b] && h[a]! < h[b]!))
  const reach = (k: number, cost: number, from: number): void => {
    if (cost >= g[k]!) return
    const dx = Math.abs((k % cols) - gi)
    const dz = Math.abs(Math.floor(k / cols) - gj)
    g[k] = cost
    h[k] = dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz)
    f[k] = cost + h[k]!
    parent[k] = from
    open.push(k)
  }
  reach(start, 0, -1)
  for (let k = open.pop(); k >= 0; k = open.pop()) {
    if (k === goal) return trace(parent, goal)
    const i = k % cols
    const j = (k - i) / cols
    const west = i > 0 && !blocked[k - 1]
    const east = i < cols - 1 && !blocked[k + 1]
    const north = j > 0 && !blocked[k - cols]
    const south = j < rows - 1 && !blocked[k + cols]
    const straight = g[k]! + 1
    const diagonal = g[k]! + Math.SQRT2
    if (west) reach(k - 1, straight, k)
    if (east) reach(k + 1, straight, k)
    if (north) reach(k - cols, straight, k)
    if (south) reach(k + cols, straight, k)
    // A diagonal step needs both cells beside it open, so it never cuts a blocked corner.
    if (north && west && !blocked[k - cols - 1]) reach(k - cols - 1, diagonal, k)
    if (north && east && !blocked[k - cols + 1]) reach(k - cols + 1, diagonal, k)
    if (south && west && !blocked[k + cols - 1]) reach(k + cols - 1, diagonal, k)
    if (south && east && !blocked[k + cols + 1]) reach(k + cols + 1, diagonal, k)
  }
  return null
}

function trace(parent: Int32Array, goal: number): number[] {
  const cells = [goal]
  for (let k = parent[goal]!; k >= 0; k = parent[k]!) cells.push(k)
  return cells.reverse()
}

/** A binary min-heap of cell indices in [0, n), each held at most once, ordered by `before`. */
function createOpenList(n: number, before: (a: number, b: number) => boolean) {
  const heap = new Int32Array(n)
  const slot = new Int32Array(n).fill(-1)
  let size = 0
  const place = (k: number, c: number): void => {
    heap[c] = k
    slot[k] = c
  }
  return {
    /** Adds `k`, or moves it forward if it is already held and its key has dropped. */
    push(k: number): void {
      let c = slot[k]! >= 0 ? slot[k]! : size++
      while (c > 0) {
        const p = (c - 1) >> 1
        const q = heap[p]!
        if (!before(k, q)) break
        place(q, c)
        c = p
      }
      place(k, c)
    },
    /** Removes and returns the first cell, or -1 when empty. */
    pop(): number {
      if (size === 0) return -1
      const top = heap[0]!
      slot[top] = -1
      const last = heap[--size]!
      if (size === 0) return top
      let c = 0
      for (let l = 1; l < size; l = 2 * c + 1) {
        const m = l + 1 < size && before(heap[l + 1]!, heap[l]!) ? l + 1 : l
        const q = heap[m]!
        if (!before(q, last)) break
        place(q, c)
        c = m
      }
      place(last, c)
      return top
    },
  }
}

function orthogonalNeighbours(cols: number, rows: number, k: number): number[] {
  const i = k % cols
  const out: number[] = []
  if (i > 0) out.push(k - 1)
  if (i < cols - 1) out.push(k + 1)
  if (k >= cols) out.push(k - cols)
  if (k < (rows - 1) * cols) out.push(k + cols)
  return out
}

/** Labels joined walkable areas by flood fill. Diagonal moves need both sides open, so four ways reach the same cells. */
function labelRegions(cols: number, rows: number, blocked: Uint8Array): Int32Array {
  const region = new Int32Array(cols * rows).fill(-1)
  // Row by row: each cell takes the label of the one before it or over it, and labels that meet are one from there on; numbered at last as they come, row by row.
  const one: number[] = []
  const root = (l: number): number => { while (one[l] !== l) l = one[l] = one[one[l]!]!; return l }
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) {
    if (blocked[k] === 1) continue
    const west = i > 0 ? region[k - 1]! : -1, north = j > 0 ? region[k - cols]! : -1
    if (west === -1 && north === -1) { region[k] = one.length; one.push(one.length); continue }
    region[k] = west === -1 ? north : west
    if (west === -1 || north === -1 || west === north) continue
    const a = root(west), b = root(north)
    if (a !== b) one[Math.max(a, b)] = Math.min(a, b)
  }
  const named = new Int32Array(one.length).fill(-1)
  let label = 0
  for (let k = 0; k < region.length; k++) {
    if (region[k] === -1) continue
    const r = root(region[k]!)
    region[k] = named[r] === -1 ? (named[r] = label++) : named[r]!
  }
  return region
}

/** The walkable cell that `accept` takes nearest to `from` in orthogonal steps, or -1. */
function nearestWalkable(grid: NavGrid, from: number, accept: (k: number) => boolean): number {
  const seen = new Uint8Array(grid.blocked.length)
  seen[from] = 1
  const queue = [from]
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head]!
    if (!grid.blocked[k] && accept(k)) return k
    for (const n of orthogonalNeighbours(grid.cols, grid.rows, k)) {
      if (!seen[n]) {
        seen[n] = 1
        queue.push(n)
      }
    }
  }
  return -1
}

/** Drops every waypoint the previous kept one can see past. Neighbouring cells always see each other. */
function stringPull(grid: NavGrid, [first, ...rest]: readonly [Vec2, ...Vec2[]]): Vec2[] {
  const out = [first]
  let anchor = first
  let prev = first
  for (const p of rest) {
    if (prev !== anchor && !walkableLine(grid, anchor, p)) {
      out.push(prev)
      anchor = prev
    }
    prev = p
  }
  if (rest.length) out.push(prev)
  return out
}
