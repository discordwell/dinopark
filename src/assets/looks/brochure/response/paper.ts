import {
  brick,
  cream,
  dot,
  glass,
  gold,
  lemon,
  line,
  mint,
  navy,
  orange,
  path,
  red,
  sea,
  svg,
  teal,
} from '../ui/print.ts'
import { animalHead } from '../island/portraits.ts'
import type { SpeciesId } from '../../../../contract/park.ts'

export const units = ['keepers', 'station', 'helicopter'] as const
export type Unit = (typeof units)[number]
export type Setting = 'stun' | 'lethal'
export type Point = { x: number; y: number }
const enamel = { keepers: orange, station: '#3476dd', helicopter: teal }
const trim = { keepers: '#ffaf43', station: '#82c5ff', helicopter: '#69ffee' }

function keeper(x: number, y: number) {
  return (
    `<g transform="translate(${x} ${y})">` +
    line(navy, 5, 'M-4 9l-2 10M4 9l3 8') +
    path(orange, 'M-8 2L1 -2 8 1V11L0 14 -8 11Z', 2) +
    line(cream, 2, 'M-6 8l6 2 6-3') +
    path(gold, 'M-11 -1Q-11 -7 0 -8Q11 -8 11 -1Q10 5 0 6Q-10 5 -11 -1Z', 2) +
    path(cream, 'M-6 -3Q-6 -11 0 -11Q6 -11 6 -4Q5 1 0 1Q-5 1 -6 -3Z', 1.6) +
    '</g>'
  )
}
function truck(count: 2 | 4) {
  let tops = ''
  for (let i = 0; i < count; i++) {
    const x = (i % 2 ? 22 : 11) + (i < 2 ? 7 : 0),
      y = (i % 2 ? 19 : 15) + (i < 2 ? -9 : 0)
    tops += dot(navy, x, y + 2, 5.8) + dot(gold, x, y - 1, 4.7, 1.6) + line(lemon, 2, `M${x - 2} ${y - 2}l2-1`)
  }
  return (
    path(enamel.station, 'M5 18L28 7 66 26V39L43 51 5 32Z', 2.5) +
    path(glass, 'M43 50V37L65 27V39Z', 1.8) +
    [17, 36, 56].map((x, i) => dot(navy, x, i ? 44 : 35, 7) + dot(cream, x, i ? 44 : 35, 3.1)).join('') +
    path(navy, 'M5 18L28 7 49 18 27 30Z') +
    path(gold, 'M27 30V19L47 10 56 14 62 24 67 27V37L45 47 43 38Z', 2) +
    tops +
    path(navy, 'M37 24L56 15 61 24 42 33Z M30 22L36 25 40 34 31 29Z') +
    line(mint, 2.1, 'M43 24l10-5') +
    line(cream, 3, 'M49 41l3-1M60 36l3-1') +
    line(navy, 3, 'M7 24l16 8')
  )
}
const machine =
  path(orange, 'M7 17L5 6 10 6 17 15 37 23Q53 17 66 33Q72 45 56 46L37 39 29 28 10 21Z', 2.4) +
  path(navy, 'M46 23Q58 19 65 35L54 36Z M32 27L44 32 45 41 34 37Z') +
  line(cream, 2, 'M50 25L57 28M17 18l3 2') +
  line(navy, 2.7, 'M34 39l-2 4M52 45l-1 4M26 42l31 10 5-2M7 12l-4 13M10 24L2 15M44 20v5M17 28L67 4M21 4L66 25') +
  dot(gold, 42, 16, 4, 2) +
  line(navy, 3, 'M38 34L22 39')

export function unitPicture(unit: Unit, count: 2 | 4 = 4) {
  return svg(
    72,
    56,
    unit === 'station'
      ? truck(count)
      : unit === 'helicopter'
        ? machine
        : keeper(16, 22) +
          keeper(42, 14) +
          line(navy, 3, 'M20 37L60 9 58 4 M60 9l7 1') +
          dot(navy, 41, 50, 4) +
          dot(navy, 60, 46, 4) +
          path(gold, 'M24 30L46 21 67 30V43L45 52 24 43Z', 2) +
          path(brick, 'M28 30L46 23 62 30 45 36Z') +
          line(navy, 2, 'M24 31L45 39 67 30M45 39V51M31 34V44M38 38V47M53 37V47M60 34V43'),
  )
}

export function unitCard(unit: Unit, count: 2 | 4 = 4, down = false, disabled = false) {
  return svg(
    196,
    68,
    path(navy, 'M9 1H187Q195 1 195 10V58Q195 67 186 67H9Q1 67 1 58V10Q1 1 9 1Z') +
      `<g transform="translate(0 ${down ? 4 : 0})" ${disabled ? 'style="filter:grayscale(1)"' : ''}>` +
      path(
        disabled ? '#c8d5d6' : down ? lemon : cream,
        'M11 4H185Q192 4 192 11V54Q192 61 185 61H11Q4 61 4 54V11Q4 4 11 4Z',
      ) +
      path(disabled ? '#a2b4b9' : enamel[unit], 'M11 5H68L76 60H11Q5 60 5 54V11Q5 5 11 5Z') +
      path('#ffffff66', 'M7 9L63 7 9 45Z') +
      `<g transform="translate(4 6) scale(.9)">${unitPicture(unit, count).replace('<svg', '<svg width="72" height="56"')}</g></g>`,
  )
}

export function switchPlate(mode: Setting) {
  const hot = mode === 'lethal'
  return svg(
    246,
    68,
    path('#092337', 'M13 5H233Q244 5 244 16V53Q244 64 233 64H13Q2 64 2 53V16Q2 5 13 5Z', 2, sea) +
      `<g transform="translate(${hot ? 124 : 7} 10)">` +
      path(hot ? brick : sea, 'M8 0H107Q115 0 115 8V42Q115 50 107 50H8Q0 50 0 42V8Q0 0 8 0Z') +
      path(hot ? red : mint, 'M8 0H107Q115 0 115 8V37Q115 45 107 45H8Q0 45 0 37V8Q0 0 8 0Z', 2, cream) +
      line(hot ? cream : navy, 2.2, hot ? 'M95 14v17M100 14v17M105 14v17' : 'M10 14v17M15 14v17M20 14v17') +
      '</g>',
  )
}

// Only a complete drag from the selected handle to the far detent latches.
export function switchRelease(mode: Setting, start: Point, end: Point): Setting {
  const axis = (p: Point) => (mode === 'stun' ? p.x : 246 - p.x)
  if (
    start.y < 10 ||
    start.y > 58 ||
    end.y < 5 ||
    end.y > 63 ||
    axis(start) < 7 ||
    axis(start) > 122 ||
    axis(end) < 142 ||
    axis(end) > 239 ||
    axis(end) - axis(start) < 64
  )
    return mode
  return mode === 'stun' ? 'lethal' : 'stun'
}

export function evacuation(pressed = false) {
  return svg(
    248,
    68,
    path(navy, 'M12 1H236Q247 1 247 12V56Q247 67 236 67H12Q1 67 1 56V12Q1 1 12 1Z') +
      `<g transform="translate(0 ${pressed ? 5 : 0})">` +
      path(
        pressed ? '#446171' : gold,
        'M12 4H236Q244 4 244 12V53Q244 61 236 61H12Q4 61 4 53V12Q4 4 12 4Z',
        2,
        pressed ? sea : cream,
      ) +
      line(pressed ? cream : navy, 4, 'M47 13H22V51H47M35 32H63M54 23L63 32 54 41') +
      (pressed ? line(mint, 4, 'M207 33l7 7 13-17') : '') +
      '</g>',
  )
}

export type Order = { unit: Unit; from: Point; to: Point }
export function orders(width: number, height: number, list: readonly Order[]) {
  const art = [...list]
    .sort((a, b) => units.indexOf(a.unit) - units.indexOf(b.unit))
    .map(({ unit, from, to }) => {
      const dx = to.x - from.x,
        dy = to.y - from.y,
        len = Math.hypot(dx, dy)
      if (len < 12) return ''
      const bend = (units.indexOf(unit) - 1) * Math.min(84, len * 0.36)
      const cx = from.x + 0.5 * dx - (dy * bend) / len,
        cy = from.y + 0.5 * dy + (dx * bend) / len
      const d = `M${from.x} ${from.y}Q${cx} ${cy} ${to.x} ${to.y}`
      const angle = (Math.atan2(to.y - cy, to.x - cx) * 180) / Math.PI
      return (
        line('#fff5d5aa', 10, d) +
        line(navy, 6.2, d) +
        line(trim[unit], 3.6, d) +
        `<path d="${d}" stroke="${navy}" fill="none" stroke-width="4" stroke-dasharray="2 14"/>` +
        `<g transform="translate(${to.x} ${to.y}) rotate(${angle})">` +
        path(trim[unit], 'M0 0L-18 -8 -15 0 -18 8Z', 2) +
        '</g>'
      )
    })
    .join('')
  return svg(width, height, art)
}

export type Status = 'loose' | 'asleep' | 'dead'
export function plate(width: number, state: Status) {
  const gone = state === 'dead',
    w = Math.max(74, Math.min(width, 224)),
    mid = w / 2
  const end = gone ? '#697379' : state === 'asleep' ? teal : red
  return svg(
    w,
    38,
    path(
      gone ? '#d3dad8' : cream,
      `M8 2H${w - 8}Q${w - 2} 2 ${w - 2} 8V23Q${w - 2} 29 ${w - 8} 29H${mid + 6}L${mid} 37 ${mid - 6} 29H8Q2 29 2 23V8Q2 2 8 2Z`,
      2.4,
      gone ? '#535f68' : navy,
    ) +
      (state === 'asleep'
        ? path(sea, 'M22 21C6 27 3 9 17 7Q9 17 22 21Z')
        : gone
          ? line(end, 3, 'M9 10L19 21M9 21L19 10')
          : dot(end, 14, 15, 5)),
  )
}

export function penHead(species: SpeciesId, coat?: string | null) {
  return svg(
    44,
    51,
    path(navy, 'M22 50L14 42Q1 37 1 22A21 21 0 1 1 43 22Q43 37 30 42Z') +
      dot(red, 22, 22, 19) +
      dot(cream, 22, 22, 15.7) +
      `<g transform="translate(7 7) scale(.94)">${animalHead(species, coat).replace('<svg', '<svg width="32" height="32"')}</g>`,
  )
}
