import { cellOf, type SquareGrid } from './grid.ts'
import { shapeBounds, type Collider } from './shapes.ts'
import type { Bounds } from './vec2.ts'

/**
 * Colliders with a uniform grid index over their bounds. Cell `j * cols + i` lists, by position in
 * `colliders`, every collider whose bounds overlap that cell. Build a new set when the colliders change.
 */
export interface ColliderSet extends SquareGrid {
  readonly colliders: readonly Collider[]
  readonly cols: number
  readonly rows: number
  readonly cells: readonly (readonly number[])[]
}

/** About one fence panel per cell keeps queries short without a cell per square metre. */
const DEFAULT_CELL_SIZE = 4

export function createColliderSet(colliders: readonly Collider[], cellSize = DEFAULT_CELL_SIZE): ColliderSet {
  const bounds = colliders.map((c) => shapeBounds(c.shape))
  const all = bounds.reduce<Bounds>(
    (acc, b) => ({
      min: { x: Math.min(acc.min.x, b.min.x), z: Math.min(acc.min.z, b.min.z) },
      max: { x: Math.max(acc.max.x, b.max.x), z: Math.max(acc.max.z, b.max.z) },
    }),
    bounds[0] ?? { min: { x: 0, z: 0 }, max: { x: 0, z: 0 } },
  )
  const grid = { origin: all.min, cellSize }
  const far = cellOf(grid, all.max)
  const cols = far.i + 1
  const rows = far.j + 1
  const cells: number[][] = Array.from({ length: cols * rows }, () => [])
  bounds.forEach((b, k) => forEachCell({ ...grid, cols, rows }, b, (cell) => cells[cell]?.push(k)))
  return { ...grid, colliders, cols, rows, cells }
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
  const found = new Set<number>()
  forEachCell(set, area, (cell) => set.cells[cell]?.forEach((k) => found.add(k)))
  const out: Collider[] = []
  for (const k of found) {
    const c = set.colliders[k]
    if (c && filter(c)) out.push(c)
  }
  return out
}

/** Calls `visit` with the index of every cell that `area` overlaps, clamped to the grid. */
function forEachCell(
  grid: SquareGrid & { readonly cols: number; readonly rows: number },
  area: Bounds,
  visit: (cell: number) => void,
): void {
  const lo = cellOf(grid, area.min)
  const hi = cellOf(grid, area.max)
  for (let j = Math.max(0, lo.j); j <= Math.min(grid.rows - 1, hi.j); j++) {
    for (let i = Math.max(0, lo.i); i <= Math.min(grid.cols - 1, hi.i); i++) visit(j * grid.cols + i)
  }
}
