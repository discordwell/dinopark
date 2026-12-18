import type { SpeciesId } from '../../../contract/park.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import type { EntityView } from '../../../contract/view.ts'
import { cellX, cellY } from '../../../core/ids.ts'
import { CELL_WORLD_METRES as cell } from '../../../core/data/scale.ts'

export type Resident = SpeciesId | 'compy'
export const residentOrder: readonly Resident[] = [
  'gallimimus',
  'stegosaurus',
  'triceratops',
  'diplodocus',
  'dilophosaurus',
  'velociraptor',
  'tyrannosaurus',
  'compy',
]

/** Preserve the low two digits for penNumber. 101–199 are night gates. */
export function penPlaque(species: Resident, number: number, unseen: boolean) {
  return 200 + 100 * residentOrder.indexOf(species) + number + (unseen ? 800 : 0)
}

export function plaqueResident(variant: number) {
  return residentOrder[(Math.floor(variant / 100) - 2) % residentOrder.length]!
}

type Square = { x: number; z: number; span: number; feeding?: { x: number; z: number } | null }

// The high bits reserve cells for structures. A hand-fed diplodocus may
// reach half way back across its pen when the camera is pulled out. Clear
// its lane from the deck inwards. Keep the ground colours and seed fixed.
function reservedCells(square: Square, structures: readonly EntityView[]) {
  const { x, z, span, feeding } = square
  const side = span / cell
  let mask = 0
  function reserve(i: number, j: number) {
    if (i < 0 || j < 0 || i >= side || j >= side) return
    const bit = i + j * side
    if (bit >= 37) throw RangeError('Exhibit reservations exceed the survey mask')
    if (Math.floor(mask / 2 ** bit) % 2 === 0) mask += 2 ** bit
  }
  for (const e of structures) {
    if (e.asset === 'tunnel.glass' || e.asset === 'tunnel.keeper.hatch')
      reserve(Math.floor((e.at.x - x) / cell), Math.floor((e.at.z - z) / cell))
  }
  if (feeding) {
    const dx = Math.floor((feeding.x - x) / cell),
      dz = Math.floor((feeding.z - z) / cell)
    const step = (v: number) => (v < 0 ? 1 : v >= side ? -1 : 0)
    for (let t = 1; t <= Math.ceil(side / 2); t++) reserve(dx + step(dx) * t, dz + step(dz) * t)
  }
  return mask
}

/** Either penCells(pen) or the same square from PenPlan, in world metres.
 * The complete cut replaces ground.pen. One still per occupied square. */
export function exhibitPieces(
  species: Resident,
  cells: readonly SiteCell[] | Square,
  id: number,
  structures: readonly EntityView[] = [],
): EntityView[] {
  const n = 'span' in cells ? cells.span / cell : Math.sqrt(cells.length)
  if (!n) return []
  if (!Number.isInteger(n) || n > 20) throw RangeError('Expected a square pen on the survey')
  const x = 'span' in cells ? cells.x : Math.min(...cells.map(cellX)) * cell
  const z = 'span' in cells ? cells.z : Math.min(...cells.map(cellY)) * cell
  const reserved = reservedCells('span' in cells ? cells : { x, z, span: n * cell }, structures)
  const variant = residentOrder.indexOf(species) + n * 8 + (Math.abs(id) % 252) * 256 + reserved * 65536
  return [
    {
      key: 'pen:' + id + ':exhibit:' + variant,
      asset: 'ground.exhibit',
      variant,
      at: { x: x + (cell * n) / 2, y: 0.02, z: z + (cell * n) / 2 },
      length: null,
      facing: 0,
      clip: null,
      clipTime: 0,
      scale: n,
      tint: 'none',
    },
  ]
}

export function exhibition(variant: number) {
  const v = variant < 0 ? 0 : variant
  const id = (v >> 8) & 255
  const side = Math.min(20, (v >> 3) & 31) || 3
  const mask = Math.floor(v / 65536)
  const reserved = (i: number, j: number) => Math.floor(mask / 2 ** (i + j * side)) % 2 === 1
  return { species: residentOrder[v & 7]!, side, id, layout: id % 3, reserved }
}
