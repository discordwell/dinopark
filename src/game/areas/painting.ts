/**
 * The painter's picture, done, as it comes with the post some morning after the night and hangs on his wall with those he took himself (R432; core/areas/campsOut.ts `pictureComes`): the very sheet that stands on the easel by
 * the road (looks/brochure/still/a-easel.ts), laid flat. Given, and not sold; nobody asked for it, and nothing is asked.
 */
import { Cut, type Press } from '../../assets/looks/brochure/ink.ts'
import { daySheet, EASEL_STAGES } from '../../assets/looks/brochure/still/a-easel.ts'
import type { Goal } from '../../contract/journey.ts'
import { areaSpec } from '../../core/data/areas.ts'
import { PICTURE } from '../../core/view/campWords.ts'
import type { Keepsake } from '../app/gameSave.ts'

/** What of the sheet hangs in the frame, in its own metres: its left and top edge, and its size. */
const FRAME = { x: -0.552, y: -0.022, wide: 1.09, high: 0.7 } as const
const n = (v: number): string => (v * 1000).toFixed(0)
let made: string | null = null
/** Its facets, the farthest first, as a picture's address. */
export const paintingUrl = (): string => (made ??= flat())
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
/** It, and what is written under it: where the easel stands. */
export const painting = (by: Goal): Keepsake => ({ url: paintingUrl(), says: PICTURE.says(by === 'town' ? 'the town' : areaSpec(by).name.replace(/^The /, 'the ')) })
