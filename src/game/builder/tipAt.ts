/**
 * Unit `park-screens`. Where the tip beside the pointer stands: above and right of the pointed cell, kept
 * inside the window and off the top bar (the fourth stranger: the strongpoint's hint stood half under it).
 */

interface Size {
  readonly w: number
  readonly h: number
}

interface Box {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

/** The tip's top-left corner for a tip of `tip` size beside the screen point `at`, in a window of `window` size, kept off `bar`. */
export function tipAt(at: { readonly x: number; readonly y: number }, tip: Size, window: Size, bar: Box): { x: number; y: number } {
  const x = Math.min(at.x + 24, window.w - tip.w - 8)
  const above = Math.min(Math.max(8, at.y - tip.h - 16), window.h - tip.h - 80)
  const overBar = above < bar.bottom + 4 && x < bar.right && x + tip.w > bar.left
  // Under the bar there is no room above the cell: the tip goes below it instead.
  const y = overBar ? Math.min(Math.max(at.y + 24, bar.bottom + 8), window.h - tip.h - 8) : above
  return { x, y }
}
