/**
 * Unit `level`. The world layer of a level: colliders and the nav grid at `cellWorldMetres` a cell,
 * and the indexes the breach builds from them (memoised per level object, rebuilt after a JSON
 * round trip, never stored in state).
 */
import { createColliderSet, type ColliderSet } from '../core/geom/colliders.ts'
import { buildNavGrid, type NavGrid } from '../core/geom/nav.ts'
import { cellCentreWorld } from '../core/ids.ts'
import type { SiteCell } from '../contract/ids.ts'
import type { BreachLevel, CellKind, LevelGeometry } from '../contract/level.ts'
import type { PublicPark } from '../contract/park.ts'
import { todo } from '../core/todo.ts'

/** Held pens' fences with a gate gap, buildings with a door, water edges, glass tunnel walls, trunks in forest cells. */
export function buildGeometry(park: PublicPark, grid: readonly CellKind[], cellWorldMetres: number): LevelGeometry {
  return todo('level: buildGeometry')
}

// Indexes are built once per level object. A level is immutable, so the memo is invisible.
const colliderMemo = new WeakMap<BreachLevel, ColliderSet>()
const navMemo = new WeakMap<BreachLevel, NavGrid>()

export function levelColliders(level: BreachLevel): ColliderSet {
  let set = colliderMemo.get(level)
  if (!set) {
    set = createColliderSet(level.geometry.colliders)
    colliderMemo.set(level, set)
  }
  return set
}

export function levelNav(level: BreachLevel): NavGrid {
  let nav = navMemo.get(level)
  if (!nav) {
    const g = level.geometry
    nav = buildNavGrid(levelColliders(level), g.bounds, g.navCellSize, g.agentRadius)
    navMemo.set(level, nav)
  }
  return nav
}

/** The world point at the centre of a site cell of this level. */
export const cellCentre = (level: BreachLevel, cell: SiteCell): { readonly x: number; readonly z: number } =>
  cellCentreWorld(cell, level.cellWorldMetres)
