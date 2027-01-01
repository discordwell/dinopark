/**
 * The legs of the night across the island for the page that plays it (R339): each laid in the worker while he is still on the one before,
 * and handed over as he goes through the gate. What was laid for an arm he did not take is let go.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Isle } from '../../core/areas/state.ts'
import { headedFor, journeyToward, stepInto } from '../../core/journey/legs.ts'
import { layOnIsle } from './cutNight.ts'
import type { LegsHook } from './hooks.ts'

/** `fails`: he is through a gate, and what lies behind it cannot be laid. Told once. */
export function legsOf(isle: Isle, fails?: () => void): LegsHook {
  /** What is laid, or being laid, by where he is and where it leads. */
  interface Ahead { readonly key: string; act: BreachAct | null; fails?: true; /** He is through the gate, and sees nothing. */ readonly dark: () => void }
  let ahead: Ahead | null = null, told = false
  const lay = (act: BreachAct): void => {
    const to = headedFor(act), j = act.journey!
    if (to === null) return
    const key = `${j.seen.length}:${j.leg.kind}:${to}`
    if (ahead?.key === key) return
    let dark = (): void => {}
    const isDark = new Promise<void>((done) => { dark = done }), mine: Ahead = (ahead = { key, act: null, dark })
    void layOnIsle(isle, journeyToward(isle, act, to), isDark).then((laid) => { mine.act = laid }, (why: unknown) => { console.error('no night could be laid', why); mine.fails = true })
  }
  return {
    ahead: lay,
    next(act) {
      lay(act)
      ahead?.dark()
      const laid = ahead?.act ?? null
      if (ahead?.fails === true && !told) { told = true; fails?.() }
      if (laid === null) return null
      ahead = null
      return stepInto(act, laid)
    },
  }
}
