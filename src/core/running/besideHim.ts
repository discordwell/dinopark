/**
 * How many people are seen round him who walks in his park (R444). From above one figure or three stand for a party and the walks look full; from among them the same
 * twenty in an area seven hundred metres long are nobody. So there are more of them to see, and always as many more: a full area is full, one that few come to has few, and
 * where nobody comes nobody is. The one place that says it; no rule counts by it.
 */
import type { Run } from './state.ts'

export const BESIDE = {
  /** To be seen for each guest the area has now, and the most there ever are. */
  each: 3,
  most: 200,
} as const

/** The guests the area has now. */
export const guestsHere = (run: Pick<Run, 'parties'>): number => run.parties.reduce((n, p) => n + p.size, 0)
export const seenBeside = (guests: number): number => Math.min(BESIDE.most, Math.round(guests * BESIDE.each))
