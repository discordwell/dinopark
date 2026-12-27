/** What a guest who is pressed says of a corner that is all of a piece (R350): a thing he sees there, and not that it is lovely (R442). */
import { wearOf, type Corners } from '../frontback/corners.ts'

/** By the ground its paving is of, 0 the animal's own. */
const GROUND_SAYS = [null, 'There’s grass on the roof!', 'Little red tiles, all the way along!', 'A straw roof!', null, 'Is it real snow?'] as const

/** What one who walks here says of the corner he is in; null where the walk is as walks come, or there is nothing to say of it. */
export function cornerSays(corners: Corners, cell: number): string | null {
  const pen = corners.get(cell)?.pen, wears = pen?.look?.walk && (wearOf(pen, 'roof') ?? wearOf(pen, 'paving'))
  return wears ? GROUND_SAYS[wears.ground] ?? null : null
}
