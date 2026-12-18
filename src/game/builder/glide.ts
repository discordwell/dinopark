/**
 * Unit `park-screens`. The view's glide from one framing to the next (round seven): the ground slides
 * and the zoom eases together, and the player's own pan or zoom ends it at once.
 */
import type { IsoView } from '../../gfx/rigs/iso.ts'

export interface Glide {
  readonly from: IsoView
  readonly to: IsoView
  /** Seconds into the glide. */
  readonly t: number
  readonly seconds: number
}

const same = (a: IsoView, b: IsoView) => a.step === b.step && a.target.x === b.target.x && a.target.z === b.target.z

/**
 * The glide `seconds` on, and the view it shows; null once it has arrived, or when the view `now` is
 * no longer the one the glide last `showed` (the player moved it: their view stands, even before the
 * glide's first frame).
 */
export function glideOn(glide: Glide, seconds: number, now: IsoView, showed: IsoView): { glide: Glide | null; view: IsoView } | null {
  if (!same(now, showed)) return null
  const t = Math.min(glide.seconds, glide.t + seconds)
  const k = glide.seconds === 0 ? 1 : t / glide.seconds
  const ease = k * k * (3 - 2 * k)
  const { from, to } = glide
  // A step is a ratio, so easing the step eases the zoom evenly in or out.
  const view = { target: { x: from.target.x + (to.target.x - from.target.x) * ease, z: from.target.z + (to.target.z - from.target.z) * ease }, step: from.step + (to.step - from.step) * ease }
  return { glide: t >= glide.seconds ? null : { ...glide, t }, view }
}
