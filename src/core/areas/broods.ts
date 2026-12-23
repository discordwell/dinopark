/** Every hatchery on the island a step on (HATCHERY.hours): run.ts calls it at each of them. */
import { namesWorn } from './acts.ts'
import type { Passed } from './day.ts'
import { broodStep } from './hatchery.ts'
import { readIsle } from './reading.ts'
import { withArea, type Happened, type Isle } from './state.ts'

export function broods(isle: Isle): Passed {
  const happened: Happened[] = []
  let next = isle
  for (const a of readIsle(isle).areas) if (a.brood) next = withArea(next, broodStep(a.area, a.brood, isle.seed, namesWorn(next), happened))
  return { isle: next, happened }
}
