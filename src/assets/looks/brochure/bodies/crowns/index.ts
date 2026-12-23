import type { SpeciesId } from '../../../../../contract/park.ts'
import type { Cut } from '../../ink.ts'
import { hand as a } from './a.ts'
import { hand as b } from './b.ts'
import { throat } from '../throat.ts'
import { grow } from './seam.ts'

export { little } from './b.ts'
export { taller } from './seam.ts'
/** While two hands draw them side by side: which one the page asks for (look-bodies.html?hand=a). */
export const drawn = { by: 'b' as 'a' | 'b' }
/** What an animal of its own has that its kind has not: its crowns, and a mother's red throat. Cut into the pieces it already has. */
export function grown(press: Cut['press'], kind: SpeciesId, on: Parameters<typeof grow>[3]): void {
  if (!press.traits) return
  const cuts = new Set([on.head, on.neck, on.trunk, on.tail]), first = new Map([...cuts].map((m) => [m, m.vertexCount]))
  grow(drawn.by === 'a' ? a : b, press.traits, kind, on)
  for (const m of cuts) m.crowned = [first.get(m)!, m.vertexCount]
  throat(on.neck, press.traits, kind)
}
