/**
 * What ground the control screen shows (R249): a frame as near as holds all that matters, which steps out to a wider one
 * when an animal comes to its edge. The view cannot be moved by hand, and nobody can be sent where it does not show.
 */
import { SITE_X, SITE_Y, far, type Spot } from '../control/ground.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { sideOf, xOf, yOf } from '../frontback/park.ts'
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

/** Metres about a truck's place that its figure and its numeral take. */
const TRUCK = 10
/** What is out, the people, the units' posts and the ways in, no nearer than `most` pixels a metre; of what room that leaves, as little as can be is outside the site, and no truck is cut by the edge. */
export function lensOf(e: Escape, box: Box, most: number): Lens {
  const spots: Spot[] = [...about(e.crowd, 34), ...e.beasts.flatMap((b) => [...about(b.out, 40), ...about(b.at, 24), b.home])]
  // One that runs makes for the way out, wherever that is.
  if (e.beasts.some((b) => b.wild.nature === 'runner')) spots.push(...about(e.exit, 18))
  // The posts and doors near enough to matter come into the frame, a truck with all of its figure; far ones come in from its edge.
  const from = e.beasts[0]!.out, near = [...e.gates.map((g) => [g.at]), ...e.doors.map((s) => [s]), ...e.units.map((x) => about(x.post, TRUCK))].sort((a, b) => far(a[0]!, from) - far(b[0]!, from))
  let lens = lensFor(spots, box, most)
  for (const s of near) { const next = lensFor([...spots, ...s], box, most); if (next.k >= most * 0.78) { spots.push(...s); lens = next } }
  for (const g of e.guests) { const next = lensFor([...spots, g.at], box, most); if (next.k >= most * 0.74) { spots.push(g.at); lens = next } }
  const square = (corner: number, side: number): Spot[] => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => ({ x: (xOf(corner) + x! * side) * CELL_WORLD_METRES, y: (yOf(corner) + y! * side) * CELL_WORLD_METRES }))
  return slid(lens, spots, [
    ...e.units.map((x): Thing => ({ corners: about(x.post, TRUCK), whole: 0.12, cut: 0.2 })), ...e.park.buildings.map((b): Thing => ({ corners: square(b.corner, 2), whole: 0.06, cut: 0.1 })),
    ...e.park.pens.map((p): Thing => ({ corners: square(p.corner, sideOf(p)), whole: 0.03, cut: 0.02 })),
  ], box)
}

/** What is better seen whole than cut by the edge, and what the one is worth and the other costs, against a frame that is all ground. */
interface Thing { readonly corners: readonly Spot[]; readonly whole: number; readonly cut: number }
/** Steps each way in which the room about what must be seen is tried, and places in the frame that are asked for ground. */
const TRIES = 8, ASKS = { x: 16, y: 9 } as const
/** Of the frame's width and height, what stays free at its edges beside what must be seen. */
const CLEAR = { x: 0.05, y: 0.1 } as const
/** The frame had its middle over the middle of what must be seen: on one side a truck and a pen were cut by the edge, on the other lay empty black (2026-12-31). */
function slid(v: Lens, spots: readonly Spot[], things: readonly Thing[], box: Box): Lens {
  const at = spots.map((s) => onScreen(v, s)), xs = at.map((p) => p.x), ys = at.map((p) => p.y)
  /** From where to where it may be moved along one side: what must be seen stays clear of the edges as far as there is room for that. */
  const room = (from: number, long: number, at_: readonly number[], keeps: number): readonly [number, number] => { const least = from - Math.min(...at_), most = from + long - Math.max(...at_), clear = Math.min(keeps * long, Math.max(0, (most - least) / 2)); return [least + clear, most - clear] }
  const [x0, x1] = room(box.x, box.w, xs, CLEAR.x), [y0, y1] = room(box.y, box.h, ys, CLEAR.y)
  const inside = (p: { x: number; y: number }): boolean => p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h
  const worth = (l: Lens): number => {
    let ground = 0
    for (let i = 0; i < ASKS.x; i++) for (let j = 0; j < ASKS.y; j++) { const s = onGround(l, { x: box.x + (box.w * (i + 0.5)) / ASKS.x, y: box.y + (box.h * (j + 0.5)) / ASKS.y }); if (s.x >= 0 && s.y >= 0 && s.x <= SITE_X && s.y <= SITE_Y) ground++ }
    return things.reduce((n, { corners, whole, cut }) => { const seen = corners.filter((s) => inside(onScreen(l, s))).length; return n + (seen === corners.length ? whole : seen ? -cut : 0) }, ground / (ASKS.x * ASKS.y)) - 0.03 * (Math.abs(l.x - v.x) / box.w + Math.abs(l.y - v.y) / box.h)
  }
  let best = v, most = worth(v)
  for (let i = 0; i <= TRIES; i++) for (let j = 0; j <= TRIES; j++) {
    const l = { k: v.k, x: v.x + x0 + ((x1 - x0) * i) / TRIES, y: v.y + y0 + ((y1 - y0) * j) / TRIES }, w = worth(l)
    if (w > most + 1e-9) { best = l; most = w }
  }
  return best
}

/** The wider lens for an animal that has come to the frame's edge, or null. */
export function widened(e: Escape, v: Lens, box: Box, most: number): Lens | null {
  const off = e.beasts.filter((b) => b.fate === null).map((b) => b.at).filter((s) => {
    const p = onScreen(v, s)
    return p.x < box.x || p.x > box.x + box.w || p.y < box.y || p.y > box.y + box.h
  })
  if (off.length === 0) return null
  const corners = [0, 1].flatMap((i) => [0, 1].map((j) => onGround(v, { x: box.x + box.w * i, y: box.y + box.h * j })))
  return lensFor([...corners, ...off.flatMap((s) => about(s, 40))], box, most)
}
