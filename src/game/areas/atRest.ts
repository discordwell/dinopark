/**
 * Where a box of the page lies once the view has come to where it glides: a card stands there from the first. It went along with its thing, and a press on its "Animal" opened another animal that had come
 * under the pointer (e 19 of the fourth jobs, 2026-12-30). The view is looked at from straight ahead of itself, so what it nears grows out from its middle.
 */
import type { Rect } from '../builder/boxPlace.ts'

/** Of the view: its middle on the ground, metres, and half its height. */
interface View { readonly x: number; readonly z: number; readonly half: number }
/** `page`: where a place of the ground is on the page now; `over`: pixels of the box's top that are no ground, and as many at any height. */
export function atRest(b: Rect, view: View, to: View, page: (x: number, z: number) => { readonly x: number; readonly y: number }, over = 0): Rect {
  const middle = page(view.x, view.z), then = page(to.x, to.z), k = view.half / to.half
  const x = (v: number): number => middle.x + (v - then.x) * k, y = (v: number): number => middle.y + (v - then.y) * k
  return { left: x(b.left), right: x(b.right), top: y(b.top + over) - over, bottom: y(b.bottom) }
}
