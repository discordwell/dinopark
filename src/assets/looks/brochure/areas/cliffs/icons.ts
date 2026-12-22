// The cliffs' small prints for the panels: a pteranodon's head in its coat, the net, a mast, a lookout.
import { coatInk, type Coat } from '../../coats.ts'
import { cream, dot, gold, line, navy, path, red, svg } from '../../ui/print.ts'

/** The hide it comes with, as both the drawing and the panel show it. */
export const FLYER_HIDE = '#ff1772'
export function flyerHead(coat?: string | null): string {
  const hide = coat && Object.hasOwn(coatInk, coat) ? coatInk[coat as Coat] : FLYER_HIDE
  return svg(32, 32, path('#281935', 'M13 12L2 1 9 14Z', 2) + path(hide, 'M4 30Q3 20 8 15 10 9 16 9 21 9 22 14L20 20Q12 21 12 30Z', 2.4) + path(gold, 'M20 11L31 18 20 20Z', 2) + dot(navy, 17, 13.5, 1.5))
}
const mast = line(navy, 5, 'M9 30V6') + line(cream, 2, 'M9 29V7') + line(red, 2, 'M9 13V17M9 22V26') + path(red, 'M9 3L20 6 9 9Z', 1.6)
export const NET_ICON = svg(32, 32, line(navy, 4.4, 'M4 29V6M28 29V10M4 6Q16 18 28 10') + line(cream, 1.8, 'M4 28V7M28 28V11') + line(gold, 2, 'M4 6Q16 18 28 10') + line(navy, 1.3, 'M8 9V26M13 12V26M19 13V26M24 12V26M4 16H28M4 22H28') + path(FLYER_HIDE, 'M9 21Q13 15 16 20 19 15 23 21 18 19 16 23 14 19 9 21Z', 1.4))
export const MAST_ICON = svg(32, 32, path('#a9b8c2', 'M2 31L5 24 13 22 17 31Z', 2) + `<g transform="translate(0 -6)">${mast}</g>` + line(gold, 2, 'M9 1Q20 14 31 9'))
export const LOOKOUT_ICON = svg(32, 32, line(navy, 4.6, 'M7 30V17M25 30V17M7 28L25 18') + line('#c98a4f', 2, 'M7 29V17M25 29V17') + path('#c98a4f', 'M3 13H29V18H3Z', 2) + path(red, 'M5 3H27L25 8H7Z', 2) + line(navy, 2, 'M8 8V13M24 8V13') + dot(gold, 16, 10.5, 2.4, 1.4))
