import { cellOf, type SquareGrid } from './grid.ts'
import { shapeBounds, type Collider } from './shapes.ts'
import type { Bounds } from './vec2.ts'

/**
 * Colliders with a uniform grid index over their bounds. Cell `j * cols + i` lists, by position in
 * `colliders`, every collider whose bounds overlap that cell: `listed` from `from[cell]` up to `from[cell + 1]`.
 * Build a new set when the colliders change.
 */
export interface ColliderSet extends SquareGrid {
  readonly colliders: readonly Collider[]
  readonly cols: number
  readonly rows: number
  readonly from: Int32Array
  readonly listed: Int32Array
}

/** About one fence panel per cell keeps queries short without a cell per square metre. */
const DEFAULT_CELL_SIZE = 4

export function createColliderSet(colliders: readonly Collider[], cellSize = DEFAULT_CELL_SIZE): ColliderSet {
  const n = colliders.length, box = new Float64Array(n * 4)
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (let k = 0; k < n; k++) {
    const { min, max } = shapeBounds(colliders[k]!.shape)
    box[k * 4] = min.x
    box[k * 4 + 1] = min.z
    box[k * 4 + 2] = max.x
    box[k * 4 + 3] = max.z
    x0 = Math.min(x0, min.x)
    z0 = Math.min(z0, min.z)
    x1 = Math.max(x1, max.x)
    z1 = Math.max(z1, max.z)
  }
  if (n === 0) x0 = z0 = x1 = z1 = 0
  const cols = Math.floor((x1 - x0) / cellSize) + 1, rows = Math.floor((z1 - z0) / cellSize) + 1
  /** Each collider's cells, one call for each, in the order of the colliders. */
  const each = (visit: (cell: number, k: number) => void): void => {
    for (let k = 0; k < n; k++) {
      const i1 = Math.min(cols - 1, Math.floor((box[k * 4 + 2]! - x0) / cellSize)), j1 = Math.min(rows - 1, Math.floor((box[k * 4 + 3]! - z0) / cellSize))
      for (let j = Math.max(0, Math.floor((box[k * 4 + 1]! - z0) / cellSize)); j <= j1; j++) for (let i = Math.max(0, Math.floor((box[k * 4]! - x0) / cellSize)); i <= i1; i++) visit(j * cols + i, k)
    }
  }
  const from = new Int32Array(cols * rows + 1)
  each((cell) => { from[cell + 1] = from[cell + 1]! + 1 })
  for (let c = 0; c < cols * rows; c++) from[c + 1] = from[c + 1]! + from[c]!
  const next = from.slice(), listed = new Int32Array(from[cols * rows]!)
  each((cell, k) => { listed[next[cell]!++] = k })
  return { origin: { x: x0, z: z0 }, cellSize, colliders, cols, rows, from, listed }
}

/**
 * Every collider whose bounds overlap `area` and that passes `filter`, once each, in a fixed order.
 * Others in the same grid cells come too, so callers test each candidate exactly.
 */
export function collidersIn(
  set: ColliderSet,
  area: Bounds,
  filter: (c: Collider) => boolean = () => true,
): Collider[] {
  const { colliders, cols, rows, from, listed } = set
  const lo = cellOf(set, area.min)
  const hi = cellOf(set, area.max)
  const i0 = Math.max(0, lo.i), i1 = Math.min(cols - 1, hi.i), j0 = Math.max(0, lo.j), j1 = Math.min(rows - 1, hi.j)
  const out: Collider[] = []
  if (i0 > i1 || j0 > j1) return out
  if (i0 === i1 && j0 === j1) {
    for (let at = from[j0 * cols + i0]!, end = from[j0 * cols + i0 + 1]!; at < end; at++) {
      const c = colliders[listed[at]!]!
      if (filter(c)) out.push(c)
    }
    return out
  }
  // In more than one cell a collider may lie in several of them: it counts where it is first met.
  const met: number[] = []
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let at = from[j * cols + i]!, end = from[j * cols + i + 1]!; at < end; at++) {
    const k = listed[at]!
    if (seen.length <= k) seen = grown(seen, k + 1)
    if (seen[k] === 1) continue
    seen[k] = 1
    met.push(k)
  }
  for (const k of met) seen[k] = 0
  for (const k of met) if (filter(colliders[k]!)) out.push(colliders[k]!)
  return out
}
/** Marks of the colliders met in one asking, clear again before anything is called. */
let seen = new Uint8Array(4096)
const grown = (of: Uint8Array<ArrayBuffer>, least: number): Uint8Array<ArrayBuffer> => { const more = new Uint8Array(Math.max(of.length * 2, least)); more.set(of); return more }
