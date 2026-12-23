/** Getting down and up (R233), by itself: the opening's art reads it with the page's first load, which has nothing else of the night. */
import type { PlayerState } from '../../contract/breach.ts'
import { PROWLERS } from '../data/prowl.ts'
import { TICK_SECONDS } from '../data/scale.ts'

/** Going down to a crouch, or getting up from one, over a fifth of a second. */
export function stooped(was: PlayerState, stance: PlayerState['stance']): { readonly stoop: number } {
  const step = PROWLERS.stoop.perSecond * TICK_SECONDS
  const from = was.stoop ?? 0
  return { stoop: stance === 'crouch' ? Math.min(1, from + step) : Math.max(0, from - step) }
}
