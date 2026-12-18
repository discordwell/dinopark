import type { SpeciesId } from '../../../contract/park.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import type { EntityView } from '../../../contract/view.ts'
import { cellX, cellY } from '../../../core/ids.ts'
import { CELL_WORLD_METRES as cell } from '../../../core/data/scale.ts'

export type Resident = SpeciesId | 'compy'
const order: Resident[] = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus',
  'dilophosaurus', 'velociraptor', 'tyrannosaurus', 'compy']

/** Either penCells(pen) or the same square from PenPlan, in world metres.
 * The complete cut replaces ground.pen. One still per occupied square. */
export function exhibitPieces(
  species: Resident, cells: readonly SiteCell[] | { x: number, z: number, span: number }, id: number,
): EntityView[] {
  const n = 'span' in cells ? cells.span / cell : Math.sqrt(cells.length)
  if (!n) return []
  if (!Number.isInteger(n) || n > 20) throw RangeError('Expected a square pen on the survey')
  const x = 'span' in cells ? cells.x : Math.min(...cells.map(cellX)) * cell
  const z = 'span' in cells ? cells.z : Math.min(...cells.map(cellY)) * cell
  const variant = order.indexOf(species) + n * 8 + (Math.abs(id) % 255) * 256
  return [{
    key: 'pen:' + id + ':exhibit:' + variant, asset: 'ground.exhibit', variant,
    at: { x: x + cell * n / 2, y: .02, z: z + cell * n / 2 },
    length: null, facing: 0, clip: null, clipTime: 0, scale: n, tint: 'none',
  }]
}

export function exhibition(variant: number) {
  const v = variant < 0 ? 0 : variant
  const id = (v >> 8) & 255
  return { species: order[v & 7]!, side: Math.min(20, (v >> 3) & 31) || 3, id, layout: id % 3 }
}
