/**
 * Round fifteen (05 sections 1 and 10): the brass row, the rifle's rounds as cartridges under the sight, the only
 * ammunition display. One place a round the rifle holds, filled with brass while the round is in it; a spent round
 * leaves its place empty. Twelve to a row in groups of three, so a full rifle of 05 counts at a glance as four threes and
 * today's 24 stand as two rows. Drawn in the night print's pixels (BRASS), so the shapes stay whole at 320 x 180.
 */
import { BRASS } from '../../core/data/look.ts'

export interface BrassRow {
  /** SVG markup in print pixels, its viewBox `width` by `height`. */
  readonly svg: string
  readonly width: number
  readonly height: number
}

/** The places of a rifle holding `max`, in print pixels from the plate's top left: the round in each first. */
export function brassPlaces(max: number): { x: number; y: number }[] {
  const { perRow, group, width, height, gap, groupGap, rowGap, pad } = BRASS
  return Array.from({ length: max }, (_, i) => {
    const col = i % perRow
    const row = Math.floor(i / perRow)
    return { x: pad + col * (width + gap) + Math.floor(col / group) * (groupGap - gap), y: pad + row * (height + rowGap) }
  })
}

/** The row for `rounds` in a rifle holding `max`; `dry`: the empty places ring red (a dry trigger). Null with no rifle. */
export function brassRow(rounds: number, max: number, dry = false): BrassRow | null {
  if (max <= 0) return null
  const { perRow, width: w, height: h, tip, pad, plate } = BRASS
  const places = brassPlaces(max)
  const cols = Math.min(max, perRow)
  const last = brassPlaces(cols)[cols - 1]!
  const width = last.x + w + pad
  const height = places[places.length - 1]!.y + h + pad
  const rect = (x: number, y: number, rw: number, rh: number, fill: string) => `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${fill}"/>`
  const parts = [`<rect width="${width}" height="${height}" fill="rgba(3,7,7,${plate})"/>`]
  places.forEach(({ x, y }, i) => {
    if (i < rounds) {
      parts.push(
        rect(x + 1, y, w - 2, 1, BRASS.tipColour),
        rect(x, y + 1, w, tip - 1, BRASS.tipColour),
        rect(x, y + tip, w, h - tip - 1, BRASS.caseColour),
        rect(x, y + tip, 1, h - tip - 1, BRASS.shineColour),
        rect(x, y + h - 1, w, 1, BRASS.rimColour),
      )
    } else {
      // The empty place: the case's outline, no tip.
      const ink = dry ? '#ff1506' : BRASS.emptyColour
      parts.push(rect(x, y + tip, w, 1, ink), rect(x, y + h - 1, w, 1, ink), rect(x, y + tip + 1, 1, h - tip - 2, ink), rect(x + w - 1, y + tip + 1, 1, h - tip - 2, ink))
    }
  })
  return { svg: `<svg viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width, height }
}
