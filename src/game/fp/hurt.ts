/**
 * Look round nineteen (05 rule 3; the owner, 2026-12-19: "yes you can take a hit yourself."): the frame rimmed in blood
 * while you are hurt (HURT_EDGE), drawn in the print's pixels on all four edges, still: the next hit kills. Astra's hurt
 * hands (art/stun) carry the rest; the breath is the sound lane's.
 */
import { HURT_EDGE } from '../../core/data/look.ts'

type Edge = 'top' | 'right' | 'bottom' | 'left'
const EDGES: readonly Edge[] = ['top', 'right', 'bottom', 'left']

/** How deep the rim is `p` print pixels along an edge `length` long (from its start, clockwise), before rounding. */
export function rimDepth(edge: Edge, p: number, length: number): number {
  const k = EDGES.indexOf(edge)
  const [a, b] = HURT_EDGE.waves
  const ripple = HURT_EDGE.ripple * (0.6 * Math.sin((2 * Math.PI * p) / a + 1.7 * k) + 0.4 * Math.sin((2 * Math.PI * p) / b + 0.9 + 2.3 * k))
  const fade = Math.max(0, 1 - Math.min(p, length - p) / HURT_EDGE.cornerReach)
  const drip = edge === 'top' ? Math.max(0, ...HURT_EDGE.drips.map(([at, long]) => (Math.abs(p - at * length) < HURT_EDGE.step ? long : 0))) : 0
  return Math.max(1, HURT_EDGE.base + ripple + HURT_EDGE.corner * fade * fade + drip)
}

/** One edge's band, `share` of the rim's depth, as a staircase polygon on a `columns` x `rows` frame. */
function band(edge: Edge, share: number, columns: number, rows: number): string {
  const length = edge === 'top' || edge === 'bottom' ? columns : rows
  const pts: [number, number][] = []
  const at = (p: number, d: number): [number, number] =>
    edge === 'top' ? [p, d] : edge === 'right' ? [columns - d, p] : edge === 'bottom' ? [columns - p, rows - d] : [d, rows - p]
  pts.push(at(0, 0))
  for (let p = 0; p < length; p += HURT_EDGE.step) {
    const d = Math.round(rimDepth(edge, p + HURT_EDGE.step / 2, length) * share)
    pts.push(at(p, d), at(Math.min(length, p + HURT_EDGE.step), d))
  }
  pts.push(at(length, 0))
  return pts.map(([x, y]) => `${x},${y}`).join(' ')
}

const mix = (from: string, to: string, t: number): string => {
  const c = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)
  return `#${[0, 1, 2].map((i) => Math.round(c(from, i) + (c(to, i) - c(from, i)) * t).toString(16).padStart(2, '0')).join('')}`
}

/** The rim as an SVG `columns` x `rows` print pixels, `seconds` after the hit that hurt you. */
export function hurtSvg(columns: number, rows: number, seconds: number): string {
  const polys = HURT_EDGE.layers.map((layer, i) => {
    const colour = i === 0 && seconds < HURT_EDGE.wetSeconds ? mix(HURT_EDGE.wet, layer.colour, seconds / HURT_EDGE.wetSeconds) : layer.colour
    return EDGES.map((edge) => `<polygon fill="${colour}" points="${band(edge, layer.share, columns, rows)}"/>`).join('')
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${columns} ${rows}" preserveAspectRatio="none" shape-rendering="crispEdges">${polys.join('')}</svg>`
}
