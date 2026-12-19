/**
 * Round twenty-one (step 4): where the mark that points to a tower spot stands. On the line from the window's middle
 * to the spot: where that line leaves the window, `margin` in from its edge, or at the spot when it is in the window;
 * and drawn back towards the middle while a panel lies over it, so a spot under a panel is pointed to from the
 * panel's edge (the measure's seed 7: the mark stood at the spot itself, under the investors' strip, and nothing showed).
 */
export interface Point { readonly x: number; readonly y: number }

export function edgeMark(window: { readonly width: number; readonly height: number }, spot: Point, margin: number, covered: (at: Point) => boolean): Point {
  const cx = window.width / 2, cy = window.height / 2
  const dx = spot.x - cx, dy = spot.y - cy
  let k = Math.min((cx - margin) / Math.max(Math.abs(dx), 1e-6), (cy - margin) / Math.max(Math.abs(dy), 1e-6), 1)
  while (k > 0 && covered({ x: cx + dx * k, y: cy + dy * k })) k -= 0.02
  k = Math.max(0, k)
  return { x: cx + dx * k, y: cy + dy * k }
}
