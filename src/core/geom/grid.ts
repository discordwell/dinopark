import type { Vec2 } from './vec2.ts'

/** Square cells of `cellSize` metres. Cell (0, 0) has its low corner at `origin`. */
export interface SquareGrid {
  readonly origin: Vec2
  readonly cellSize: number
}

/** A cell: `i` counts along x, `j` along z. */
export interface Cell {
  readonly i: number
  readonly j: number
}

export const cellOf = (grid: SquareGrid, p: Vec2): Cell => ({
  i: Math.floor((p.x - grid.origin.x) / grid.cellSize),
  j: Math.floor((p.z - grid.origin.z) / grid.cellSize),
})

export const cellCenter = (grid: SquareGrid, cell: Cell): Vec2 => ({
  x: grid.origin.x + (cell.i + 0.5) * grid.cellSize,
  z: grid.origin.z + (cell.j + 0.5) * grid.cellSize,
})
