/** Where a box of words or a card stands on the page: beside what it is about, never over it, and clear of the panels. Pure. */

export interface Rect { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }

/**
 * Whether one of these panels lies over a point of the page, or so near that words there would touch it. One with nothing in it covers nothing: the empty post, a
 * line 352 pixels long and none high, had kept from the page whatever was said with a corner by it (seen on the page, 2026-12-27).
 */
export const underPanel = (panels: readonly Rect[], x: number, y: number): boolean =>
  panels.some((r) => r.right > r.left && r.bottom > r.top && x > r.left - 14 && x < r.right + 14 && y > r.top - 10 && y < r.bottom + 10)

/** Pixels between a box and what it keeps clear of, and from the window's edge. */
const GAP = 10, EDGE = 6

const over = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
export const overlaps = (a: Rect, b: Rect): boolean => over(a, b) > 0
const clamp = (v: number, least: number, most: number): number => Math.max(least, Math.min(most, v))

/**
 * Beside the ground of what is in hand: to its right, its left, under it or over it, the first of them where the box covers
 * neither that ground nor a panel, sliding along that side if it must. The side it stood on (`was`) is tried first, so that
 * it does not jump about as the hand moves. With no room anywhere it covers as little as it can.
 */
export function besideHand(w: number, h: number, held: Rect, panels: readonly Rect[], page: { readonly w: number; readonly h: number }, was = 0): { readonly x: number; readonly y: number; readonly side: number } {
  const midX = (held.left + held.right - w) / 2, midY = (held.top + held.bottom - h) / 2
  const slides = (mid: number, length: number, from: number, to: number): number[] => [mid, from, to - length, from - length / 2, to - length / 2, from - length, to]
  const sides: readonly (readonly (readonly [number, number])[])[] = [
    slides(midY, h, held.top, held.bottom).map((y) => [held.right + GAP, y] as const),
    slides(midY, h, held.top, held.bottom).map((y) => [held.left - GAP - w, y] as const),
    slides(midX, w, held.left, held.right).map((x) => [x, held.bottom + GAP] as const),
    slides(midX, w, held.left, held.right).map((x) => [x, held.top - GAP - h] as const),
  ]
  let best = { x: 0, y: 0, side: 0 }, least = Infinity
  /** Whether it covers nothing there. */
  const free = (x0: number, y0: number, side: number): boolean => {
    const x = clamp(x0, EDGE, page.w - w - EDGE), y = clamp(y0, EDGE, page.h - h - EDGE), box = { left: x, top: y, right: x + w, bottom: y + h }
    // A panel hides the words, so it counts for more than the ground they are about.
    const covers = over(box, held) + 4 * panels.reduce((n, p) => n + over(box, p), 0)
    if (covers < least) { least = covers; best = { x, y, side } }
    return covers === 0
  }
  for (const side of [was, ...[0, 1, 2, 3].filter((s) => s !== was)]) for (const [x, y] of sides[side]!) if (free(x, y, side)) return best
  // With a panel on every side it goes over the lowest of them that leaves it room: on a small page it lay under the tray, for over the ground the news stood (2026-12-29).
  for (const p of [...panels].filter((q) => q.right > q.left && q.bottom > q.top).sort((a, b) => b.top - a.top)) for (const x of slides(midX, w, held.left, held.right)) if (free(x, p.top - GAP - h, 3)) return best
  return best
}

type At = { readonly x: number; readonly y: number }
const inside = (p: At, r: Rect, by = 0): boolean => p.x > r.left - by && p.x < r.right + by && p.y > r.top - by && p.y < r.bottom + by
/** Whether a point of the page is well inside the room between the panels, and not on its rim. */
export const inSight = (p: At, room: Rect): boolean => inside(p, room, -40)
/**
 * How many pixels the map goes for a card that opens, right and down: none where nothing of what the card is about (`of`, points of the page) lies under
 * it; else the shortest way that brings all of it out, rather not off the window or under the panels round `room`. What is nowhere on the page is brought
 * into the room first. (day-4, D114: the map slid to its middle each time a ride's card opened, "so what I want is behind the clock".)
 */
export function asideFrom(of: readonly At[], card: Rect, room: Rect, page: { readonly w: number; readonly h: number }): { readonly dx: number; readonly dy: number } {
  if (!of.length) return { dx: 0, dy: 0 }
  const into = (from: number, to: number, least: number, most: number): number => (to - from > most - least ? (least + most - from - to) / 2 : from < least ? least - from : to > most ? most - to : 0)
  const xs = of.map((p) => p.x), ys = of.map((p) => p.y), seen = of.some((p) => inside(p, { left: 0, top: 0, right: page.w, bottom: page.h }))
  const first = seen ? { dx: 0, dy: 0 } : { dx: into(Math.min(...xs), Math.max(...xs), room.left, room.right), dy: into(Math.min(...ys), Math.max(...ys), room.top, room.bottom) }
  const at = of.map((p) => ({ x: p.x + first.dx, y: p.y + first.dy }))
  if (!at.some((p) => inside(p, card, GAP))) return first
  /** As far as it takes in one direction until none of it is under the card: what comes under it on the way goes on too. */
  const out = (x: number, y: number, left: (p: At) => number): number => {
    let d = 0
    for (let n = 0; n < 12; n++) {
      const under = at.map((p) => ({ x: p.x + x * d, y: p.y + y * d })).filter((p) => inside(p, card, GAP))
      if (!under.length) return d
      d += Math.max(...under.map(left)) + 0.5
    }
    return Infinity
  }
  const ways = [[1, 0, out(1, 0, (p) => card.right + GAP - p.x)], [-1, 0, out(-1, 0, (p) => p.x - card.left + GAP)], [0, 1, out(0, 1, (p) => card.bottom + GAP - p.y)], [0, -1, out(0, -1, (p) => p.y - card.top + GAP)]] as const
  const off = (p: At): number => Math.max(room.left - p.x, p.x - room.right, room.top - p.y, p.y - room.bottom, 0), lost = (x: number, y: number): number => at.reduce((n, p) => Math.max(n, off({ x: p.x + x, y: p.y + y }) - off(p)), 0)
  let best = first, least = Infinity
  for (const [x, y, d] of ways) { const cost = d + 3 * lost(x * d, y * d); if (cost < least) { least = cost; best = { dx: first.dx + x * d, dy: first.dy + y * d } } }
  return best
}

/**
 * How many pixels the map goes so that what he is drawing on from (`of`, the end first, then what lies round it) stands in the room between the panels: none where it does, and no more than it
 * must. Where all of it finds no room the end does. (day-7, D333: "the end of the line lay hidden under the money panel until I slid the map".)
 */
export function intoRoom(of: readonly At[], room: Rect): { readonly dx: number; readonly dy: number } {
  const [end] = of
  if (!end) return { dx: 0, dy: 0 }
  const by = (at: number, all: readonly number[], least: number, most: number): number => {
    const from = Math.min(...all), to = Math.max(...all), [a, b] = to - from > most - least ? [at, at] : [from, to]
    return a < least ? least - a : b > most ? most - b : 0
  }
  return { dx: by(end.x, of.map((p) => p.x), room.left, room.right), dy: by(end.y, of.map((p) => p.y), room.top, room.bottom) }
}

/** A card's left edge moved off the panels it would lie on: off one at the window's right to its left, off one at the left to its right. */
export function clearOf(x: number, y: number, w: number, h: number, panels: readonly Rect[], pageW: number): number {
  let to = x
  for (const p of panels) {
    if (p.right <= p.left || p.bottom <= p.top || to + w <= p.left || to >= p.right || y >= p.bottom || y + h <= p.top) continue
    to = (p.left + p.right) / 2 > pageW / 2 ? Math.max(EDGE + 2, p.left - w - GAP) : p.right + GAP
  }
  return to
}
