/**
 * Who is about to try its fence (R442's one exception: its sign turns red, and the clock goes at its first speed). The throws of the hours to come are the seed's own
 * (running/escapes.ts), so the page can look ahead: as the park stands, and with the clock at its first speed, is there a try within so many ticks? What he does
 * meanwhile counts: with the fence he buys or the food that comes the answer is another. The island's is nearIsle.ts.
 */
import { RUN_CLOCK } from '../data/running.ts'
import { dueEscape } from '../running/escapes.ts'
import type { Run } from '../running/state.ts'

/** Ticks ahead that count as about to: a quarter of a minute at the first speed. */
export const NEAR_TICKS = 150

/** What `due` answers at the first tick of those to come at which it has an answer, tried on `of` with only its clock put on. */
export function ahead<R extends { tick: number }, T>(of: R, quiet: number, due: (r: R, quiet: number) => T | null): T | null {
  const then = { ...of }
  for (let n = 1; n <= NEAR_TICKS; n++) {
    then.tick = of.tick + n
    const out = due(then, quiet + n / RUN_CLOCK.ticksASecond)
    if (out) return out
  }
  return null
}

/** Those of the zoo, by their pens; `quiet`: seconds of play since the last escape was over. */
export const nearInZoo = (run: Run, quiet: number): readonly number[] => ahead(run, quiet, dueEscape)?.case.pens ?? []
