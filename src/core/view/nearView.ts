/**
 * Who is about to go for its fence (R442's one exception: its sign turns red, and the clock goes at its first speed). When one goes is known beforehand
 * (running/escapes.ts `goesIn`), as the park stands: with the fence he buys or the food that comes the answer is another. The island's is nearIsle.ts.
 */
import { goesIn, nextNow } from '../running/escapes.ts'
import type { Run } from '../running/state.ts'

/** Ticks ahead that count as about to: a quarter of a minute at the first speed. */
export const NEAR_TICKS = 150

/** Those of the zoo, by their pens. */
export const nearInZoo = (run: Run): readonly number[] => (goesIn(run) <= NEAR_TICKS ? nextNow(run)!.pens : [])
