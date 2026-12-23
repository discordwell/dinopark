/**
 * Footprints and cash: arithmetic every unit needs and no rule changes. Written with the contract;
 * owned by unit `park` from here on.
 */
import { penLess } from '../data/genes.ts'
import type { BuildingKind } from '../../contract/builder.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkState, PenState } from '../../contract/park.ts'
import { BUILDING_PART, PARTS } from '../data/parts.ts'
import { SPECIES } from '../data/species.ts'
import { cellAt, cellX, cellY } from '../ids.ts'
import * as exact from '../geom/exactMath.ts'

/** The cells of a w x h block from its top-left corner, row by row; cells off the site are left out. */
export function blockCells(corner: SiteCell, w: number, h: number): SiteCell[] {
  const out: SiteCell[] = []
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const cell = cellAt(cellX(corner) + dx, cellY(corner) + dy)
      if (cell !== null) out.push(cell)
    }
  }
  return out
}

/** An animal small all over has one square less a side, and none has less than three (core/data/genes.ts). */
export const penSide = (pen: Pick<PenState, 'species' | 'genes'>): 3 | 4 | 5 => Math.max(3, SPECIES[pen.species].builder.side - penLess(pen.genes)) as 3 | 4 | 5

export const penCells = (pen: Pick<PenState, 'species' | 'corner' | 'genes'>): SiteCell[] => {
  const side = penSide(pen)
  return blockCells(pen.corner, side, side)
}

export function buildingCells(kind: BuildingKind, corner: SiteCell): SiteCell[] {
  const footprint = PARTS[BUILDING_PART[kind]].footprint ?? { w: 1, h: 1 }
  return blockCells(corner, footprint.w, footprint.h)
}

/** r8: the sum of the funding rounds less what was spent. */
export const cashOf = (park: Pick<ParkState, 'rounds' | 'spentM'>): number =>
  park.rounds.reduce((sum, round) => sum + round.amountM, 0) - park.spentM

/** The four neighbours of a cell that are on the site. */
export function neighbours(cell: SiteCell): SiteCell[] {
  const x = cellX(cell)
  const y = cellY(cell)
  return [cellAt(x + 1, y), cellAt(x - 1, y), cellAt(x, y + 1), cellAt(x, y - 1)].filter((c): c is SiteCell => c !== null)
}

/** Straight-line distance in cells between cell centres (r40's "in a straight line"). */
export const straightCells = (a: SiteCell, b: SiteCell): number => exact.hypot2(cellX(a) - cellX(b), cellY(a) - cellY(b))

/**
 * r73: a keeper tunnel's hatch, the pen cell nearest the lab outside any glass tunnel. The glass is
 * the visitors' walk and may hold a relay; a hatch there made that relay's use key take you below.
 */
export function keeperHatch(lab: SiteCell, pen: Pick<PenState, 'species' | 'corner'>, glass: ReadonlySet<SiteCell>): SiteCell {
  const labCells = buildingCells('lab', lab)
  const near = (c: SiteCell): number => Math.min(...labCells.map((l) => straightCells(c, l)))
  const cells = penCells(pen)
  const open = cells.filter((c) => !glass.has(c))
  return [...(open.length > 0 ? open : cells)].sort((a, b) => near(a) - near(b) || a - b)[0] as SiteCell
}
