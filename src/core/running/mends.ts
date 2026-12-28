/** Broken pens on the clock: the men of each yard are at one of them at a time (frontback/rules.ts mendTurns), and it stands again once they have been at it long enough (RUN_MENDS). */
import { RUN_MENDS } from '../data/running.ts'
import { reading } from '../frontback/hand.ts'
import type { FbPark } from '../frontback/park.ts'
import { mendTurns } from '../frontback/rules.ts'
import { months } from './clock.ts'
import type { Run } from './state.ts'

const MEND_TICKS = months(RUN_MENDS.months)
const NONE: readonly number[] = []

/** One tick of it, kept in the run; the pens that stand again now. */
export function mendTick(run: Pick<Run, 'mending'>, park: FbPark): readonly number[] {
  if (!park.broken.length) { if (run.mending) run.mending = undefined; return NONE }
  const at = new Map(run.mending)
  for (const m of mendTurns(park, reading(park))) if (m.days === 1) at.set(m.pen, (at.get(m.pen) ?? 0) + 1)
  const up = [...at].filter(([, ticks]) => ticks >= MEND_TICKS).map(([pen]) => pen)
  for (const pen of up) at.delete(pen)
  run.mending = at
  return up
}
