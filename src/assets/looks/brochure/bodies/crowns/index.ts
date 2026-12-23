import type { SpeciesId } from '../../../../../contract/park.ts'
import type { Cut } from '../../ink.ts'
import { hand as a } from './a.ts'
import { hand as b } from './b.ts'
import { grow } from './seam.ts'

export { taller } from './seam.ts'
/** While two hands draw them side by side: which one the page asks for (look-bodies.html?hand=a). */
export const drawn = { by: 'b' as 'a' | 'b' }
export const crowns = (press: Cut['press'], kind: SpeciesId, on: Parameters<typeof grow>[3]): void => grow(drawn.by === 'a' ? a : b, press.traits, kind, on)
