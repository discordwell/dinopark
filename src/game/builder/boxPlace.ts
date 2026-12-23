/** Where a box of words or a card stands on the page: beside what it is about, never over it, and clear of the panels. Pure. */

export interface Rect { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }

/** Pixels between a box and what it keeps clear of, and from the window's edge. */
const GAP = 10, EDGE = 6

const over = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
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
  for (const side of [was, ...[0, 1, 2, 3].filter((s) => s !== was)]) for (const [x0, y0] of sides[side]!) {
    const x = clamp(x0, EDGE, page.w - w - EDGE), y = clamp(y0, EDGE, page.h - h - EDGE), box = { left: x, top: y, right: x + w, bottom: y + h }
    // A panel hides the words, so it counts for more than the ground they are about.
    const covers = over(box, held) + 4 * panels.reduce((n, p) => n + over(box, p), 0)
    if (covers < least) { least = covers; best = { x, y, side } }
    if (covers === 0) return best
  }
  return best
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
