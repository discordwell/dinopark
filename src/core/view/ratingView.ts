/**
 * The park's rating, 0 to 100: of a hundred who came for one of its animals this month and the last, how many stood before it, and did not turn back from the walk,
 * the crowd or a shut gate. The zoo is one run, the island has one for each area. Null while nobody has come yet.
 */
import type { Run } from '../running/state.ts'

export function ratingOf(runs: Iterable<Pick<Run, 'today' | 'past'>>): number | null {
  let looked = 0, came = 0
  for (const { today, past } of runs) for (const day of [past.at(-1), today]) for (const p of day?.pens.values() ?? []) { looked += p.looked; came += p.looked + p.gaveUp.far + p.gaveUp.full + p.gaveUp.shut }
  return came === 0 ? null : Math.round((looked / came) * 100)
}
