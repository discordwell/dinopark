/** An island with a gondola on one of its areas, as a good builder hangs one there by day (running/lineBuilders.ts), named and painted as a player's is: the scripted islands have none, and the night has uses for it (R294, R402). */
import { tryAct } from '../../src/core/areas/acts.ts'
import { lent } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'

export const HIS = { name: 'The Bluebell Line', cabin: 'closed', ink: { cabins: 'blue', towers: 'red', lamps: 'gold' } } as const
export function withHisLine(isle: Isle, area: HeartId, seed = 3): Isle {
  const at = areaOf(isle, area)
  if (at === undefined) throw new Error(`${area} is not his`)
  const rich: Isle = { ...isle, cashM: 300 }
  for (let k = 0; k < 6; k++) {
    const line = goodLine(lent(areaOf(rich, area)!), createRng(seed + k), 40, 0)
    if (line === null || line.type !== 'line' || line.do !== 'lay') continue
    const laid = tryAct(rich, { do: 'site', area, action: { ...line, set: { ...line.set, ...HIS, open: true } } })
    if (laid.ok) return { ...laid.isle, cashM: isle.cashM }
  }
  throw new Error(`no gondola fits on ${area}`)
}
