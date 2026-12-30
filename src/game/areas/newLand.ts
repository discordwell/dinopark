/**
 * Where a zone is and what came with it, as he has just bought it (2026-12-29: "The panel closed, the view jumped into the park, and there was nothing", some 20 clicks to find a hotel that stood there): the
 * view has its own squares in the middle, its ground is lit round its edge, and over it stand its name and what came with it, until he has had time to read them.
 */
import { areaSpec, kindOf } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { BLOCK, SQUARE_CELLS, useOf } from '../../core/data/squares.ts'
import { N, xOf, yOf } from '../../core/frontback/park.ts'
import { squareOfCell } from '../../core/squares/zones.ts'
import { areaName, type Area, type Isle } from '../../core/areas/state.ts'
import type { UiModel } from './areasUi.ts'
import type { Wash } from './groundMarks.ts'
import { COMES_WITH } from './landWords.ts'

/** Seconds it is lit and named. */
export const NEW_LAND_SECONDS = 9
/** A zone of one plot is looked at with half a plot round it, and never from nearer. */
const LEAST = 2
const EVERY: readonly number[] = Array.from({ length: BLOCK.w * BLOCK.h }, (_, i) => i)

interface Ground { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }
/** The ground a zone is looked at by, in its block's metres: `squares`, by their place in it, in the middle; absent: the whole block. */
export function groundSeen(squares: readonly number[] = EVERY): Ground {
  const side = SQUARE_CELLS * M, along = (at: readonly number[]): readonly [number, number] => {
    const from = Math.min(...at), to = Math.max(...at) + 1, more = Math.max(0, LEAST - (to - from)) / 2
    return [(from - more) * side, (to + more) * side]
  }
  const [x0, x1] = along(squares.map((q) => q % BLOCK.w)), [z0, z1] = along(squares.map((q) => Math.floor(q / BLOCK.w)))
  return { x0, z0, x1, z1 }
}

/** Its ground, lit softly, and the row of cells along its edge brightly. */
export function newLandWashes(area: Area): Wash[] {
  const his = area.site.squares ?? EVERY, ours = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < BLOCK.w * SQUARE_CELLS && y < BLOCK.h * SQUARE_CELLS && his.includes(squareOfCell(x, y))
  const cells = Array.from({ length: N }, (_, c) => c).filter((c) => ours(xOf(c), yOf(c)))
  return [
    { cells, colour: '#ffd23f', opacity: 0.16, size: 1 },
    { cells: cells.filter((c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !ours(xOf(c) + dx!, yOf(c) + dy!))), colour: '#ffb928', opacity: 0.8, size: 1 },
  ]
}

/** Metres its sign stands over the back of its ground: over the roof of a hotel in that corner. */
const OVER = 55
/** Its name and what came with it, where they lie on none of that. */
export function newLandSign(isle: Isle, area: Area): UiModel['signs'][number] {
  const his = area.site.squares ?? EVERY, use = useOf(kindOf(area.id)), s = areaSpec(area.id), side = SQUARE_CELLS * M
  return { key: 'new', gold: false, text: areaName(isle, area.id), ...(use ? { says: COMES_WITH(use) } : {}), up: OVER, x: s.x + Math.min(...his.map((q) => q % BLOCK.w)) * side, z: s.z + Math.min(...his.map((q) => Math.floor(q / BLOCK.w))) * side }
}
