/**
 * The park's rating, 0 to 100: of a hundred who came for one of its animals this month and the last, how many stood before it, and did not turn back from the walk,
 * the crowd or a shut gate. The zoo is one run, the island has one for each area. Null while nobody has come yet.
 */
import type { GaveUp, Run } from '../running/state.ts'

const WHY = ['far', 'full', 'shut'] as const satisfies readonly GaveUp[]

export function ratingOf(runs: Iterable<Pick<Run, 'today' | 'past'>>): number | null {
  let looked = 0, came = 0
  for (const { today, past } of runs) for (const day of [past.at(-1), today]) for (const p of day?.pens.values() ?? []) { looked += p.looked; came += p.looked + p.gaveUp.far + p.gaveUp.full + p.gaveUp.shut }
  return came === 0 ? null : Math.round((looked / came) * 100)
}

const RAISES: Readonly<Record<GaveUp, string>> = {
  far: 'Shorter ways to the animals would raise it most.', full: 'More room at the rails would raise it most.', shut: 'Pens that stay open would raise it most.',
}
/** What would raise it most: the one thing that kept the most of them from an animal; null where next to nobody went without. */
export function raisesOf(runs: Iterable<Pick<Run, 'today' | 'past'>>): string | null {
  const lost: Record<GaveUp, number> = { far: 0, full: 0, shut: 0 }
  let looked = 0
  for (const { today, past } of runs) for (const month of [past.at(-1), today]) for (const p of month?.pens.values() ?? []) { looked += p.looked; for (const why of WHY) lost[why] += p.gaveUp[why] }
  const worst = [...WHY].sort((a, b) => lost[b] - lost[a])[0]!
  return lost[worst] * 100 < looked + lost.far + lost.full + lost.shut || lost[worst] === 0 ? null : RAISES[worst]
}
