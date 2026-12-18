/**
 * Round sixteen (SIGHT): the rifle's sight, four ticks round an open middle, each paper inside a dark rim, drawn in
 * the night print's pixels (the HUD scales it by its print pixel). Paper holds on the dark ground, the rim on bright
 * ground (the lit station front, the flare's red, the map's paper).
 */
import { SIGHT } from '../../core/data/look.ts'

export function sightSvg(): { svg: string; size: number } {
  const { gap, tick, width, rim } = SIGHT
  const half = gap + tick + rim
  const size = 2 * half
  // One tick to the right of the middle, turned four ways; every rim first, so no rim lies over another tick's paper.
  const ticks = (grow: number, fill: string) =>
    [0, 90, 180, 270].map((deg) => `<rect transform="rotate(${deg})" x="${gap - grow}" y="${-width / 2 - grow}" width="${tick + 2 * grow}" height="${width + 2 * grow}" fill="${fill}"/>`).join('')
  return { svg: `<svg viewBox="${-half} ${-half} ${size} ${size}" xmlns="http://www.w3.org/2000/svg">${ticks(rim, SIGHT.rimInk)}${ticks(0, SIGHT.ink)}</svg>`, size }
}
