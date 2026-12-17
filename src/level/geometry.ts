/**
 * Unit `level`. The world layer of a level: colliders and the nav grid at `cellWorldMetres` a cell,
 * and the indexes the breach builds from them (memoised per level object, rebuilt after a JSON
 * round trip, never stored in state).
 */
import type { ColliderSet } from '../core/geom/colliders.ts'
import type { NavGrid } from '../core/geom/nav.ts'
import type { SiteCell } from '../contract/ids.ts'
import type { BreachLevel, CellKind, LevelGeometry } from '../contract/level.ts'
import type { PublicPark } from '../contract/park.ts'
import { todo } from '../core/todo.ts'

/** Held pens' fences with a gate gap, buildings with a door, water edges, glass tunnel walls, trunks in forest cells. */
export function buildGeometry(park: PublicPark, grid: readonly CellKind[], cellWorldMetres: number): LevelGeometry {
  return todo('level: buildGeometry')
}

export function levelColliders(level: BreachLevel): ColliderSet {
  return todo('level: levelColliders')
}

export function levelNav(level: BreachLevel): NavGrid {
  return todo('level: levelNav')
}

/** The world point at the centre of a site cell of this level. */
export function cellCentre(level: BreachLevel, cell: SiteCell): { readonly x: number; readonly z: number } {
  return todo('level: cellCentre')
}
