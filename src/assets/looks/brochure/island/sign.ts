import type { SpeciesId } from '../../../../contract/park.ts'
import { cream, dot, gold, line, mint, navy, path, red, sea, svg } from '../ui/print.ts'

const text = (x: number, y: number, size: number, word: string, c = navy) =>
  `<text x="${x}" y="${y}" fill="${c}" font-family="Arial,sans-serif" font-weight="bold" font-size="${size}">${word}</text>`
const box = (w: number, h: number, c: string, preview = false) =>
  `<rect x=".6" y=".6" width="${w - 1.2}" height="${h - 1.2}" fill="${c}" stroke="${navy}" stroke-width="1.2" rx="3" ${preview ? 'stroke-dasharray="3 2"' : ''}/>`

// Profile, eye X/Y, enamel. One entry per species in the same 10-unit die.
const heads: Record<SpeciesId, [string, number, number, string]> = {
  gallimimus: ['M1 9 2 5Q1 1 5 1L9 3 8 5H5L4 9Z', 4.4, 3, '#ff9d13'],
  velociraptor: ['M1 1 5 2 9 5 8 7 5 6 3 9H1L2 5Z', 4, 4, '#1776ed'],
  triceratops: ['M1 8V2L4 1 5 4 9 1 8 5 9 7 6 9 4 7Z', 5, 5.5, '#149e92'],
  tyrannosaurus: ['M1 9V3L3 1H8L9 5H5L8 7H4L3 9Z', 3.5, 3.3, '#9762cc'],
  dilophosaurus: ['M1 8 2 4 1 1 4 2 6 1 6 3 9 5 8 7 5 6 4 9Z', 4, 4.6, '#586be3'],
  stegosaurus: ['M1 9 1 4 3 1 4 3 6 1 9 6 8 8 4 7 3 9Z', 5, 5, '#e4a622'],
  diplodocus: ['M2 9V4Q2 1 5 1L9 2 8 4H5V9Z', 4, 2.7, '#54a4c1'],
}
function head(kind: SpeciesId, hungry: boolean) {
  const [d, x, y, c] = heads[kind]
  return path(hungry ? red : c, d, 0.85, hungry ? '#ac1420' : navy) + dot(navy, x, y, 1.02)
}
export const headIcon = (kind: SpeciesId, hungry = false) => svg(10, 10, head(kind, hungry))
const arrow = (v: number) =>
  v === 0
    ? line(sea, 2.4, 'M2 5H8')
    : `<g transform="rotate(${v < 0 ? 180 : 0} 5 5)">` +
      dot(v > 0 ? '#007b4f' : '#c24a15', 5, 5, 6.5) +
      path('#ffffff', 'M.2 5 5 0 9.8 5H6.6V10H3.4V5Z') +
      '</g>'

export type Count = { kind: SpeciesId; n: number; delta: number; red?: number }
export type SignPart = { x: number; y: number; w: number; h: number; art: string }
export function rating(value: number, preview = false) {
  const n = Math.max(0, Math.min(10, Math.round(value)))
  return svg(
    56,
    14,
    box(56, 14, n >= 3 && n <= 7 ? '#a1f4c6' : cream, preview) +
      text(3, 8.6, 9, 'Security') +
      text(n === 10 ? 41 : 44, 11, 12, String(n)) +
      line('#9aaea7', 1.8, 'M4 11.5H37') +
      line('#008263', 2.9, 'M14 11.5H27') +
      dot(navy, 4 + n * 3.3, 11.5, 1.6),
  )
}

// Stagger the rows down the long axis of the 360 by 240 m zone.
// Leave a row for each kind. Red heads come first even when rows fold.
export function sign(prey: Count | null, pack: Count | null, security?: number, preview = false): SignPart[] {
  const rows = (a: Count | null) => Math.ceil((a?.n ?? 0) / 6)
  const p = rows(prey),
    r = rows(pack)
  const a = Math.min(p, 4 - Math.min(r, 2)),
    b = Math.min(r, 4 - a)
  const extra = p + r - a - b
  const labels: SignPart[] = []
  let row = 4 - a - b
  function band(c: Count | null, n: number) {
    if (!c) return
    for (let j = 0; j < n; j++, row++) {
      const count = Math.min(6, c.n - j * 6),
        last = j === n - 1
      const w = 4 + count * 9 + (last ? 12 : 0),
        h = 9
      let art = box(w, h, c === pack ? '#eafaff' : cream)
      for (let i = 0; i < count; i++)
        art += `<g transform="translate(${1.6 + 9 * i + (i >= 3 ? 1 : 0)} .32) scale(.84)">${head(c.kind, j * 6 + i < (c.red ?? 0))}</g>`
      if (last) art += `<g transform="translate(${w - 10} .95) scale(.71)">${arrow(c.delta)}</g>`
      labels.push({ x: [-50, -52, -44, -32][row]!, y: -23 + 9 * row, w, h, art: svg(w, h, art) })
    }
  }
  band(prey, a)
  band(pack, b)
  if (extra) {
    const w = extra < 10 ? 15 : 20
    labels.push({ x: 19.5, y: -14, w, h: 9, art: svg(w, 9, box(w, 9, gold) + text(2, 7.4, 8, '+' + extra)) })
  }
  if (security !== undefined) labels.push({ x: -11, y: 13, w: 56, h: 14, art: rating(security, preview) })
  return labels
}
// The suggestion occupies a separate paper tag. Only the fixed value
// cell ever says off. The two round keys stay in place when it changes.
export function keep(value: number | null, suggested: number) {
  const shown = value === null ? 'off' : String(Math.max(0, Math.floor(value)))
  const tip = String(Math.max(0, Math.floor(suggested)))
  return svg(
    156,
    28,
    box(156, 28, cream) +
      text(6, 18, 13, 'Keep') +
      path(value === null ? '#e6ddbf' : mint, 'M40 3H68V25H40Z') +
      text(45, 18, 13, shown) +
      path(gold, 'M71 14 78 4H100V24H78Z', 1) +
      text(80, 18, 13, tip) +
      dot(gold, 115, 14, 11, 1.5) +
      dot(gold, 142, 14, 11, 1.5) +
      line(navy, 2.6, 'M110 14H120M137 14H147M142 9V19'),
  )
}
