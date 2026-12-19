/**
 * Look round nineteen (05 rule 3; the owner, 2026-12-19: "yes you can take a hit yourself."): the frame rimmed in blood
 * while you are hurt (HURT_EDGE), drawn in the print's pixels on all four edges, still: the next hit kills. Astra's hurt
 * hands (art/stun) carry the rest; the breath is the sound lane's.
 */
import type { FirstPersonView } from '../../contract/view.ts'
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

/** The rim this frame: `seconds` after the hurt (the lip's drying), at `opacity`. */
export interface RimFrame {
  readonly seconds: number
  readonly opacity: number
}

/**
 * Look round twenty-three (stranger Q's finding 12): a hurt is never heard without the rim. The rim stands while the rules
 * keep you hurt; a hurt heard this frame with no hurt kept (mended at once in a lit station, or a man's save on its heels)
 * still raises it; and once the rules have mended you it stays HURT_EDGE.leastSeconds from the hurt and while `held` (a man's
 * scene for you, until he is down; faint, HURT_EDGE.inScene, after its first leastSeconds), then leaves over
 * HURT_EDGE.leaveSeconds: the mend is seen as the rim leaving.
 */
export function createRim(): (view: Pick<FirstPersonView, 'hurt' | 'sounds'>, frameSeconds: number, held: boolean) => RimFrame | null {
  let age: number | null = null
  let leaving = 0
  // Look round twenty-six (actors' round fifteen: "The hurt-player red border frames every man's scene, so the scene's own
  // colours compete with it"): through his scene, once its first HURT_EDGE.leastSeconds are seen whole, the rim stands faint.
  const whole = (held: boolean) => (held && age !== null && age >= HURT_EDGE.leastSeconds ? HURT_EDGE.inScene : 1)
  return (view, frameSeconds, held) => {
    if (view.hurt) {
      age = view.hurt.seconds
      leaving = 0
      return { seconds: age, opacity: whole(held) }
    }
    if (view.sounds.some((s) => s.sound === 'player.hurt')) {
      age = 0
      leaving = 0
      return { seconds: 0, opacity: 1 }
    }
    if (age === null) return null
    age += frameSeconds
    if (held || age < HURT_EDGE.leastSeconds) return { seconds: age, opacity: whole(held) }
    leaving += frameSeconds
    if (leaving >= HURT_EDGE.leaveSeconds) {
      age = null
      return null
    }
    return { seconds: age, opacity: 1 - leaving / HURT_EDGE.leaveSeconds }
  }
}
