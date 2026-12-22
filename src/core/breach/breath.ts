/**
 * The coordinating session's ruling R224 (2026-12-22; night-step-53, bitten walking with the run key held: "I was out of
 * breath and nothing had told me"): how hard you breathe is the breath you have left (PlayerState.sprintLeft), so the sound
 * of it (src/game/sound/winded.ts) and the hands that heave with it (src/game/fp/heave.ts) say what your legs can do. No bar, no word.
 */
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import type { Breathing } from '../../contract/view.ts'
import { BREATH_LEFT } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'

/** 0 at ease, `BREATH_LEFT.shortShare` with `short` seconds of running left, 1 with none. */
export function heavinessOf(sprintLeft: number): number {
  const { heard, short, shortShare } = BREATH_LEFT
  if (sprintLeft >= heard) return 0
  return sprintLeft >= short ? (shortShare * (heard - sprintLeft)) / (heard - short) : shortShare + ((1 - shortShare) * (short - sprintLeft)) / short
}

/** Your breathing now, or undefined while it is easy. `clock`: the night's seconds, which the sound and the hands both keep time by. */
export function breathingOf(b: Pick<BreachState, 'tick'> & { readonly player: Pick<PlayerState, 'sprintLeft' | 'winded'> }): Breathing | undefined {
  const heavy = heavinessOf(b.player.sprintLeft)
  return heavy <= 0 ? undefined : { heavy, spent: b.player.winded === true, clock: b.tick / TICK_HZ }
}

/** Where a breath stands at `clock`: 0 to 1 through the breath in, then 1 to 2 through the breath out (BREATH_LEFT.cycleSeconds). */
export function breathPhase(clock: number): number {
  const { cycleSeconds, inShare } = BREATH_LEFT
  const at = (clock / cycleSeconds) % 1
  return at < inShare ? at / inShare : 1 + (at - inShare) / (1 - inShare)
}
