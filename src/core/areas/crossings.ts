/**
 * Where his paths cross from one zone into the next (notes/design/13, "From zone to zone"): two squares of walk side by side, one on each side of the line between two zones that touch. There
 * the fences are open and an arch stands. Pure.
 */
import { SQUARE_M, type HeartId } from '../data/areas.ts'
import { GRID, SQUARE_CELLS, squareAt } from '../data/squares.ts'
import { H, W, isPath } from '../frontback/park.ts'
import { blockOf } from '../squares/zones.ts'
import { zonesOn, type Area, type Isle } from './state.ts'

export interface Crossing {
  /** The zone to the north or the west of the line, and the one beyond it; each with the cell of its own site the walk crosses by. */
  readonly a: { readonly id: HeartId; readonly cell: number }
  readonly b: { readonly id: HeartId; readonly cell: number }
  /** The middle of the opening, metres of the island; `down`: one goes from `a` to `b` southward, else eastward. */
  readonly at: { readonly x: number; readonly z: number }
  readonly down: boolean
}

const CELL_M = SQUARE_M / SQUARE_CELLS
interface Spot { readonly x: number; readonly z: number }
/** A step of paving, from the middle of one square to the middle of the next. */
export type Pace = readonly [Spot, Spot]
/** What a zone has to know of those beside it to be drawn: the walks over its block and just round it that are not all its own, by its own metres, for what it hangs over them has to let them in; and the squares of its paving that go on through an arch, each with the side it does, 1 north, 2 east, 4 south, 8 west. */
export interface Beyond { readonly walks: readonly Pace[]; readonly joins: ReadonlyMap<number, number> }
const beyond = new WeakMap<readonly Area[], Map<HeartId, Beyond>>()
/** The same value for as long as his zones are. */
export function beyondOf(isle: Pick<Isle, 'areas'>, id: HeartId): Beyond {
  const of = beyond.get(isle.areas) ?? new Map<HeartId, Beyond>(), had = of.get(id)
  if (had) return had
  beyond.set(isle.areas, of)
  const zones = zonesOn(isle), whose = new Map(zones.flatMap((z, i) => z.squares.map((q) => [q, i] as const))), { x: bx, y: by } = blockOf(id), out: Pace[] = []
  /** Whose walk runs over a cell counted from the block's corner. */
  const walk = (x: number, y: number): HeartId | null => {
    const ix = bx * SQUARE_CELLS + x, iy = by * SQUARE_CELLS + y, i = whose.get(squareAt(Math.floor(ix / SQUARE_CELLS), Math.floor(iy / SQUARE_CELLS)))
    if (i === undefined) return null
    const area = isle.areas[i]!, b = blockOf(area.id)
    return isPath(area.site.kind[(iy - b.y * SQUARE_CELLS) * W + (ix - b.x * SQUARE_CELLS)]!) ? area.id : null
  }
  const mid = (x: number, y: number): Spot => ({ x: (x + 0.5) * CELL_M, z: (y + 0.5) * CELL_M })
  for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) {
    const a = walk(x, y)
    if (a) for (const [dx, dy] of [[1, 0], [0, 1]] as const) { const b = walk(x + dx, y + dy); if (b && (a !== id || b !== id)) out.push([mid(x, y), mid(x + dx, y + dy)]) }
  }
  const joins = new Map<number, number>()
  for (const { a, b, down } of crossingsOn(isle)) for (const [end, side] of [[a, down ? 4 : 2], [b, down ? 1 : 8]] as const) if (end.id === id) joins.set(end.cell, (joins.get(end.cell) ?? 0) | side)
  const is: Beyond = { walks: out, joins }
  of.set(id, is)
  return is
}
const known = new WeakMap<readonly Area[], readonly Crossing[]>()
export function crossingsOn(isle: Pick<Isle, 'areas'>): readonly Crossing[] {
  let out = known.get(isle.areas)
  if (out !== undefined) return out
  const zones = zonesOn(isle), whose = new Map(zones.flatMap((z, i) => z.squares.map((q) => [q, i] as const))), found: Crossing[] = []
  /** The area a cell of the island is on and its number there, where a walk runs over it. */
  const walk = (x: number, y: number): { readonly id: HeartId; readonly cell: number } | null => {
    const i = whose.get(squareAt(Math.floor(x / SQUARE_CELLS), Math.floor(y / SQUARE_CELLS)))
    if (i === undefined) return null
    const area = isle.areas[i]!, b = blockOf(area.id), cell = (y - b.y * SQUARE_CELLS) * W + (x - b.x * SQUARE_CELLS)
    return isPath(area.site.kind[cell]!) ? { id: area.id, cell } : null
  }
  // Along every line of the grid; walks beside each other cross by one arch.
  for (const down of [true, false]) {
    const [lines, long] = down ? [GRID.h - 1, GRID.w * SQUARE_CELLS] : [GRID.w - 1, GRID.h * SQUARE_CELLS]
    for (let l = 1; l <= lines; l++) {
      let run: Crossing[] = []
      const close = (): void => { if (run.length > 0) found.push(run[Math.floor((run.length - 1) / 2)]!); run = [] }
      for (let k = 0; k < long; k++) {
        const e = l * SQUARE_CELLS, a = down ? walk(k, e - 1) : walk(e - 1, k), b = a && (down ? walk(k, e) : walk(e, k))
        if (!a || !b || a.id === b.id) { close(); continue }
        run.push({ a, b, down, at: down ? { x: (k + 0.5) * CELL_M, z: e * CELL_M } : { x: e * CELL_M, z: (k + 0.5) * CELL_M } })
      }
      close()
    }
  }
  known.set(isle.areas, (out = found))
  return out
}
