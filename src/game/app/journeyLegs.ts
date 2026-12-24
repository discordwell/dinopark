/**
 * The legs of the night across the island for the page that plays it (R339): each laid in the worker while he is still on the one before,
 * and handed over as he goes through the gate. What was laid for an arm he did not take is let go.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Isle } from '../../core/areas/state.ts'
import { headedFor, journeyToward, stepInto } from '../../core/journey/legs.ts'
import { layOnIsle } from './cutNight.ts'
import type { LegsHook } from './hooks.ts'

export function legsOf(isle: Isle): LegsHook {
  /** What is laid, or being laid, by where he is and where it leads. */
  let ahead: { readonly key: string; act: BreachAct | null } | null = null
  const lay = (act: BreachAct): void => {
    const to = headedFor(act), j = act.journey!
    if (to === null) return
    const key = `${j.seen.length}:${j.leg.kind}:${to}`
    if (ahead?.key === key) return
    const mine: { readonly key: string; act: BreachAct | null } = (ahead = { key, act: null })
    void layOnIsle(isle, journeyToward(isle, act, to)).then((laid) => { mine.act = laid })
  }
  return {
    ahead: lay,
    waiting: () => ahead?.act ?? null,
    next(act) {
      lay(act)
      const laid = ahead?.act ?? null
      if (laid === null) return null
      ahead = null
      return stepInto(act, laid)
    },
  }
}
