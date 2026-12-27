/**
 * The painter's picture, done, as it hangs one day on his wall with those he took himself (R432; core/areas/campsOut.ts `pictureHangs`): the very sheet that stood on the easel by the road (looks/brochure/still/a-easel.ts), laid flat.
 * A thing he was given. Nobody tells him that it is there: he finds it when he looks at his wall (R443).
 */
import { Cut, type Press } from '../../assets/looks/brochure/ink.ts'
import { daySheet, EASEL_STAGES } from '../../assets/looks/brochure/still/a-easel.ts'
import { PICTURE_SAYS } from '../../core/view/campWords.ts'
import type { Keepsake } from '../app/gameSave.ts'

/** What of the sheet hangs in the frame, in its own metres: its left and top edge, and its size. */
const FRAME = { x: -0.552, y: -0.022, wide: 1.09, high: 0.7 } as const
const n = (v: number): string => (v * 1000).toFixed(0)
let made: Keepsake | null = null
/** Its facets, the farthest first, as a picture's address; and what is written under it. */
export const painting = (): Keepsake => (made ??= { url: flat(), says: PICTURE_SAYS })
function flat(): string {
  const m = new Cut({ night: false } as Press), all: { readonly z: number; readonly svg: string }[] = []
  daySheet(m, EASEL_STAGES - 1)
  m.facets((corners, ink) => {
    const fill = `#${ink.toString(16).padStart(6, '0')}`
    // A hair of its own ink over each edge, or the paper shows between two facets.
    all.push({ z: (corners[0][2] + corners[1][2] + corners[2][2]) / 3, svg: `<path d="M${corners.map(([x, y]) => `${n(x)} ${n(-y)}`).join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="1.5"/>` })
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(FRAME.x)} ${n(-FRAME.y)} ${n(FRAME.wide)} ${n(FRAME.high)}">${all.sort((a, b) => a.z - b.z).map((f) => f.svg).join('')}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
