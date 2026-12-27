/** The light over the zoo (R441): day all year, but for the last third of a month in which he has called an evening. */
import { FALLS, lightAt, ofMonth } from './clock.ts'
import { eveningNow } from './evening.ts'
import { isBig, lastDayNow } from './lastDay.ts'
import type { Run } from './state.ts'

/** This month has an evening of his: a night by lamplight, or the town's last day with something on it. */
export const hasEvening = (run: Pick<Run, 'evenings' | 'lastDay' | 'park'>): boolean => { const last = lastDayNow(run); return eveningNow(run) !== null || (last !== null && isBig(last)) }
/** And it has come: the light is going, or gone. */
export const eveningOn = (run: Pick<Run, 'evenings' | 'lastDay' | 'park' | 'tick'>): boolean => ofMonth(run.tick) >= FALLS && hasEvening(run)
/** The hour whose light lies on it now, `frac` of a tick past the run's. */
export const lightNow = (run: Pick<Run, 'evenings' | 'lastDay' | 'park' | 'tick'>, frac = 0): number => lightAt(run.tick + frac, hasEvening(run))
