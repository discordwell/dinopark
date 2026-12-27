/** Every hatchery and nursery on the island a step on (HATCHERY.hours): run.ts calls it at each of them. */
import type { Passed } from './day.ts'
import { broodStep, nurseKeeps, type Tally } from './hatchery.ts'
import { homesFound } from './homes.ts'
import { raisedFor } from './looksFor.ts'
import { namesWorn } from './names.ts'
import { readIsle } from './reading.ts'
import { withArea, type Isle } from './state.ts'

export function broods(isle: Isle): Passed & { readonly paidM: number } {
  const tally: Tally = { bred: isle.bred, keeps: (c) => nurseKeeps(c, tally.bred.want, (i) => raisedFor({ ...isle, bred: tally.bred }, c, i)), seed: isle.seed, day: isle.day, worn: namesWorn(isle), paidM: 0, happened: [] }
  let next = isle
  for (const a of readIsle(isle).areas) if (a.brood) next = withArea(next, broodStep(a.area, a.brood, tally))
  const eggs = tally.happened.flatMap((h) => (h.kind === 'nurse' && h.n > 0 ? isle.areas.find((a) => a.id === h.area)?.brood?.clutches.filter((c) => c.key === h.key).map((c) => c.species) ?? [] : []))
  const homes = homesFound({ ...next, bred: tally.bred }, eggs)
  return { isle: homes.isle, happened: [...tally.happened, ...homes.happened], paidM: tally.paidM + homes.paidM }
}
