/** Unit `park`. Rule 36 and ruling R10: the regulation overlay. */
import type { RegulationOverlay } from '../../contract/builder.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkState } from '../../contract/park.ts'
import { REGULATION } from '../data/regulation.ts'
import { networkDistances } from './facts.ts'

/**
 * Every walk cell with its distance in cells to the nearest station along the walk and service
 * roads (`networkDistances` in facts.ts), covered when at most REGULATION.radiusCells.
 */
export function regulationOverlay(park: ParkState): RegulationOverlay {
  const fromStation = park.stations.map((station) => ({ station, dist: networkDistances(park, [station]) }))
  const cells = [...new Set(park.walk)].map((cell: SiteCell) => {
    let best: { cells: number; station: SiteCell } | null = null
    for (const { station, dist } of fromStation) {
      const d = dist.get(cell)
      if (d !== undefined && (best === null || d < best.cells)) best = { cells: d, station }
    }
    return { cell, cells: best?.cells ?? null, station: best?.station ?? null, covered: best !== null && best.cells <= REGULATION.radiusCells }
  })
  return {
    cells,
    uncovered: cells.filter((c) => !c.covered).map((c) => c.cell),
    // Owner's wording, 2026-12-16 (O21, ruling R10): shown exactly as REGULATION.sentence holds it.
    sentence: REGULATION.sentence,
  }
}
