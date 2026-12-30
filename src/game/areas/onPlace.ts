/**
 * What is in the hand stands on the place marked for it, since he asked for that place, and is let go of again: it had stayed there, with the words for that place beside it, while he pointed at three
 * others, and only Escape helped (H 2, 2026-12-29). On his way there from the button it stays; once he has been there and goes on, points at ground that is not on the way, or rests on the map, it
 * follows the pointer as before, and the place keeps its mark.
 */
export interface Spot { readonly x: number; readonly y: number }
/** `from`: where the pointer was as he asked for it; `met`: he has pointed at the place since; `at`, `since`: where the pointer was last, and since when. */
export interface Waits { readonly from: Spot | null; met: boolean; at: Spot | null; since: number }

/** Squares off the place it still stands there, once he has been there. */
const OFF = 2
/** How much longer than the straight way his way by here may be, and pixels more; and seconds the pointer may rest on it. */
const ON_THE_WAY = { times: 1.15, more: 30 } as const, RESTS = 0.8
const far = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * Whether it goes with the pointer again. `pointer`: over the map, or null where he points at a panel or at nothing; `off`: squares from there to the place, 0 on it; `to`: the place on the page;
 * `moves`: the map is on its way there yet; `now`: seconds.
 */
export function letGo(w: Waits, pointer: Spot | null, off: number | null, to: Spot, moves: boolean, now: number): boolean {
  if (!pointer || off === null || moves) { w.at = null; return false }
  if (off === 0) { w.met = true; w.at = null; return false }
  if (w.met) return off > OFF
  if (!w.at || far(w.at, pointer) > 3) { w.at = pointer; w.since = now }
  const from = w.from ?? w.at
  return off > OFF && (now - w.since > RESTS || far(from, pointer) + far(pointer, to) > far(from, to) * ON_THE_WAY.times + ON_THE_WAY.more)
}
