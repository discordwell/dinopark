/** A day of every hatchery on the island: whatever moves the island's time calls it once a day (month.ts passDay). */
import { namesWorn } from './acts.ts'
import { broodDay } from './hatchery.ts'
import { readIsle } from './reading.ts'
import { withArea, type Happened, type Isle } from './state.ts'

export function broodsDay(isle: Isle, happened: Happened[]): Isle {
  let next = isle
  for (const a of readIsle(isle).areas) if (a.brood) next = withArea(next, broodDay(a.area, a.brood, isle.seed, namesWorn(next), happened))
  return next
}
