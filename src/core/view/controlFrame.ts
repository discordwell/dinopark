/**
 * What ground the control screen shows (R249): a frame as near as holds all that matters, which steps out to a wider one
 * when an animal comes to its edge. The view cannot be moved by hand, and nobody can be sent where it does not show.
 */
import { far, type Spot } from '../control/ground.ts'
import type { Escape } from '../control/state.ts'

/** Half the root of two: the ground is seen from its corner, by the builder's angle. */
export const R = Math.SQRT1_2
/** Pixels a metre, and where the site's corner falls on the screen. */
export interface Lens { readonly k: number; readonly x: number; readonly y: number }
export interface Box { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

export const onScreen = (v: Lens, s: Spot, up = 0): { x: number; y: number } => ({ x: v.x + (s.x - s.y) * R * v.k, y: v.y + ((s.x + s.y) * R * 0.5 - up * 0.866) * v.k })
export const onGround = (v: Lens, p: { x: number; y: number }): Spot => {
  const a = (p.x - v.x) / (R * v.k), b = (p.y - v.y) / (R * 0.5 * v.k)
  return { x: (a + b) / 2, y: (b - a) / 2 }
}

/** The lens that shows all of `spots` in a box of the screen, no nearer than `most` pixels a metre. */
export function lensFor(spots: readonly Spot[], box: Box, most: number): Lens {
  const at = spots.map((s) => ({ x: (s.x - s.y) * R, y: (s.x + s.y) * R * 0.5 }))
  const x0 = Math.min(...at.map((p) => p.x)), x1 = Math.max(...at.map((p) => p.x)), y0 = Math.min(...at.map((p) => p.y)), y1 = Math.max(...at.map((p) => p.y))
  const k = Math.min(most, box.w / Math.max(1, x1 - x0), box.h / Math.max(1, y1 - y0))
  return { k, x: box.x + box.w / 2 - ((x0 + x1) / 2) * k, y: box.y + box.h / 2 - ((y0 + y1) / 2) * k }
}

/**
 * The points of the control screen's own picture, `full` large, that a point of the page may mean while the chair's turn still brings its glass up,
 * larger at every frame: as the glass lies now, then as it lay a moment ago (`lay`, the oldest first), for whoever clicks aims at what he saw, then as it will lie.
 */
export function meantOn(glass: Box | null, lay: readonly Box[], full: { readonly w: number; readonly h: number }, p: { readonly x: number; readonly y: number }): readonly { x: number; y: number }[] {
  return [...(glass ? [glass, ...lay.toReversed()] : []), { x: 0, y: 0, ...full }].filter((b) => b.w > 0 && b.h > 0).map((b) => ({ x: ((p.x - b.x) / b.w) * full.w, y: ((p.y - b.y) / b.h) * full.h }))
}

/** Four spots `m` metres about one, so that it is never at the glass's edge. */
const about = (s: Spot, m: number): Spot[] => [{ x: s.x - m, y: s.y - m }, { x: s.x + m, y: s.y + m }, { x: s.x + m, y: s.y - m }, { x: s.x - m, y: s.y + m }]

/** What is out, the people, the units' posts and the ways in, no nearer than `most` pixels a metre. */
export function lensOf(e: Escape, box: Box, most: number): Lens {
  const spots: Spot[] = [...about(e.crowd, 34), ...e.beasts.flatMap((b) => [...about(b.out, 40), ...about(b.at, 24), b.home])]
  // One that runs makes for the way out, wherever that is.
  if (e.beasts.some((b) => b.wild.nature === 'runner')) spots.push(...about(e.doors[0]!, 18))
  // The posts and doors near enough to matter come into the frame; far ones come in from its edge.
  const from = e.beasts[0]!.out
  const near = [...e.doors, ...e.units.map((x) => x.post)].sort((a, b) => far(a, from) - far(b, from))
  let lens = lensFor(spots, box, most)
  for (const s of near) { const next = lensFor([...spots, s], box, most); if (next.k >= most * 0.78) { spots.push(s); lens = next } }
  for (const g of e.guests) { const next = lensFor([...spots, g.at], box, most); if (next.k >= most * 0.74) { spots.push(g.at); lens = next } }
  return lens
}

/** The wider lens for an animal that has come to the frame's edge, or null. An unseen one counts where it was last seen: the frame tells nothing the map does not. */
export function widened(e: Escape, v: Lens, box: Box, most: number): Lens | null {
  const off = e.beasts.filter((b) => b.fate === null).map((b) => (b.seen ? b.at : b.shown)).filter((s) => {
    const p = onScreen(v, s)
    return p.x < box.x || p.x > box.x + box.w || p.y < box.y || p.y > box.y + box.h
  })
  if (off.length === 0) return null
  const corners = [0, 1].flatMap((i) => [0, 1].map((j) => onGround(v, { x: box.x + box.w * i, y: box.y + box.h * j })))
  return lensFor([...corners, ...off.flatMap((s) => about(s, 40))], box, most)
}
