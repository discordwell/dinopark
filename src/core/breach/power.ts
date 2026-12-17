/**
 * Unit `breach-core`. R60, R74, R39: whether a refuge is dark now: a station near the door, a staffed
 * station waiting for its relay's power, or a command center you did not sit in. A dark refuge saves
 * and gives nothing; nobody comes out of it.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'

export function refugeDark(level: BreachLevel, relaysOn: readonly boolean[], cell: SiteCell): boolean {
  const station = level.stations.find((s) => s.cell === cell)
  if (station === undefined) return (level.closedCenters ?? []).some((c) => c.door === cell)
  return station.dark || (station.poweredBy !== undefined && !(relaysOn[station.poweredBy] ?? false))
}
