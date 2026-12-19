import { cream, gold, line, navy, red, svg } from '../ui/print.ts'

export type Edge = 'wild' | 'ours' | 'town'
export type Focus = 'hover' | 'selected' | 'refused' | 'glow'

// Centre this transparent print on isoScreenAt(zoneCentre). Never feed
// a tree, a crest or this overlay to the land picker.
export function zoneEdge(pxPerM: number, land: Edge, focus?: Focus) {
  const m = Math.SQRT1_2 * pxPerM
  const w = 600 * m + 20,
    h = 300 * m + 20
  const top = `M${10 + 240 * m} 10`,
    left = `M10 ${10 + 120 * m}`,
    right = `M${w - 10} ${10 + 180 * m}`
  const east = `l${360 * m} ${180 * m}`,
    south = `l${-240 * m} ${120 * m}`
  const d = top + east + south + `l${-360 * m} ${-180 * m}Z`
  const band = (c: string, n: number) => line(c, n, d)
  let art = ''
  if (land === 'wild') {
    // Start both copies of a common edge at the same vertex. Marching
    // one clockwise round each zone would fill the neighbour's gaps.
    const runs = top + east + top + south + left + east + right + south
    art = `<g stroke-dasharray="${pxPerM > 1 ? '8 8' : '4 5'}" opacity=".87">${line('#386453', 2.4, runs) + line(cream, 1.46, runs)}</g>`
  }
  if (land === 'ours') art = band(navy, 5) + band('#fff9d9', 2.6)
  if (focus === 'glow') art += `<path d="${d}" fill="white" opacity=".23" stroke="white" stroke-width="8"/>`
  if (focus && focus !== 'glow') {
    const c = focus === 'refused' ? red : focus === 'selected' ? gold : '#fff'
    art += `<path d="${d}" fill="${c}" opacity=".18"/>` + band(navy, 6) + band(c, 3.5)
    if (focus === 'refused')
      art +=
        line(navy, 7, `M${w / 2 - 7} ${h / 2 - 7}l14 14m-14 0 14 -14`) +
        line(cream, 4, `M${w / 2 - 7} ${h / 2 - 7}l14 14m-14 0 14 -14`)
  }
  return { w, h, art: svg(w, h, art) }
}
