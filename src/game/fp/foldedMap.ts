/**
 * Unit `fp-view`. Look round twenty-nine (08 section 2.1; the owner, 2026-12-19: "It should indicate that you need to
 * look at the map."): the one prompt of the map's night, a small picture of the folded map and its key, in print pixels
 * (FOLDED_MAP), shown while an objective is new and the map has not been raised since (WayView.prompt). No word: the
 * paper's tones and the pencil ring say it is the map in your hands, the key says which key raises it.
 */
import { FOLDED_MAP } from '../../core/data/look.ts'
import { keycapSvg } from './keycaps.ts'

/** The folded map, its panels leaning in turn, and the M key to its right; width and height in print pixels. */
export function foldedMapSvg(): { svg: string; width: number; height: number } {
  const F = FOLDED_MAP
  const [w, h] = F.panel
  const parts: string[] = []
  for (let i = 0; i < F.panels; i++) {
    const x = i * w
    // A fold leans up then down, so the paper reads as folded, not as a card: each panel's top edge slopes the other way.
    const [ya, yb] = i % 2 === 0 ? [F.lean, 0] : [0, F.lean]
    const corners = `${x},${ya} ${x + w},${yb} ${x + w},${yb + h} ${x},${ya + h}`
    parts.push(`<polygon points="${corners}" fill="${i % 2 === 0 ? F.paper : F.fold}" stroke="${F.rim}" stroke-width="1" stroke-linejoin="miter"/>`)
    // The park's green on each panel, a block low on it, as the picture's ground shows on the paper.
    parts.push(`<rect x="${x + 1}" y="${Math.max(ya, yb) + h - 6}" width="${w - 2}" height="3" fill="${F.green}"/>`)
  }
  // The pencil ring across the middle panel: "I'm approximately here."
  const mid = Math.floor(F.panels / 2) * w + w / 2
  parts.push(`<ellipse cx="${mid}" cy="${F.lean + h / 2 - 2}" rx="${w / 2}" ry="${w / 2 - 1}" fill="none" stroke="${F.pencil}" stroke-width="1"/>`)
  const paperW = F.panels * w
  const paperH = h + F.lean
  const key = keycapSvg({ keys: ['M'], at: null })
  const keyX = paperW + F.gap
  const keyY = Math.round((paperH - key.height) / 2)
  const inner = key.svg.replace(/^<svg [^>]*>/, '').replace(/<\/svg>$/, '')
  parts.push(`<g transform="translate(${keyX + 1} ${keyY + 1})">${inner}</g>`)
  const width = keyX + key.width + 1
  const height = Math.max(paperH, keyY + key.height) + 1
  return { svg: `<svg viewBox="-1 -1 ${width + 1} ${height + 1}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width: width + 1, height: height + 1 }
}
