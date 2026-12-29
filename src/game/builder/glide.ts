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

/** What the view last framed: the way in or the ground that stands, and the word that asks for it anew. */
export interface Framed { readonly key: string; readonly again: string }
/** What there is to frame. */
export interface ToFrame { /** The way in, where the zoo opens on it: its place. */ readonly hall: number | null; /** The land of his, by whatever tells it from what it was before: what he builds on it moves nothing, for he sees where he builds (2026-12-29). */ readonly ground: unknown; readonly again: string; /** Pixels the panels keep at the left and the top. */ readonly room: number; readonly top: number }
/**
 * Whether the view goes to frame his land (`go`), now that `framed` was the last and the player has `moved` the view or not. A panel
 * that comes, goes or grows is no reason: under a line that came below the calendar the whole zoo slid, with the open card on it, while
 * its colours were being clicked (co-new-2, steps 104 to 117). `still`: something is in his hand, or on its way to a click (D263): it waits, and goes after.
 * `asked`: he has asked for another view since, and that takes the place of what waited: on a new morning a press on the assistant's words set out for the keepers'
 * yard, and was back over the whole zoo a moment later (seen on the page, 2026-12-27).
 */
export function framing(framed: Framed | null, to: ToFrame, moved: boolean, still = false, asked = false): { readonly framed: Framed; readonly go: boolean } {
  if (framed && still) return { framed, go: false }
  const key = to.hall === null ? JSON.stringify(to.ground) : `way in ${to.hall}`
  if (framed?.key === key && framed.again === to.again) return { framed, go: false }
  return { framed: { key, again: to.again }, go: framed === null || (!asked && (framed.again !== to.again || !moved)) }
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
