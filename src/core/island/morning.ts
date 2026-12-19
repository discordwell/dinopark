/**
 * The morning after on the island (07 section 9 and rule 19; step 10): the night played on the island's site
 * (night.ts `islandNight`) reports as the built night does (`NightReport`: its ending, the pens and grounds broken,
 * the dead by home, the men lost, and which way the player went: the plane (mended, whether the night was
 * contained or the player reached its door) or the town (an escape with the strip shut)). The morning takes the dead
 * from the pens, herds and packs they lived in, names the men lost, and shuts the strip for ISLAND_NIGHT.townShutMonths
 * after a run for the town; the same island then runs on (the day's month ends again, no letter left to meet).
 * A broken pen costs nothing more here: the island's pens have no stars to lose (a stand-in until step 11).
 */
import { ISLAND_NIGHT } from '../data/island.ts'
import type { NightReport, WayOut } from '../frontback/morning.ts'
import type { IslandNight } from './night.ts'
import type { Island, IslandMorning } from './state.ts'
import { draftOf, frozen, isOurs } from './zones.ts'

export type { WayOut }

/** The morning after the night: which way the player left is the report's (`NightReport.way`, the plane when absent). */
export function islandMorningAfter(island: Island, night: IslandNight, report: NightReport): Island {
  const way: WayOut = report.way ?? 'plane'
  if (!island.cut || island.morning) throw new Error('islandMorningAfter: the morning comes once, after the cut')
  const d = draftOf(island)
  const lost: IslandMorning['lost'][number][] = []
  for (const { home, count } of report.dead ?? []) {
    const a = night.placed.find((p) => p.id === home)
    const z = a && d.zones[a.zone]
    if (!a || !z || !isOurs(z) || count <= 0) continue
    if (a.from === 'pen') {
      const pen = z.pens.find((p) => p.species === a.species && p.heads > 0)
      if (!pen) continue
      const heads = Math.min(count, pen.heads)
      pen.heads -= heads
      lost.push({ zone: a.zone, from: 'pen', species: a.species, heads })
    } else {
      const group = a.from === 'herd' ? z.herd : z.pack
      if (!group) continue
      const heads = Math.min(count, group.n)
      group.n -= heads
      if (group.n === 0) { if (a.from === 'herd') z.herd = null; else z.pack = null }
      lost.push({ zone: a.zone, from: a.from, species: a.species, heads })
    }
  }
  for (const z of d.zones) if (isOurs(z)) z.pens = z.pens.filter((p) => p.heads > 0)
  d.morning = {
    ending: way,
    stripOpens: island.month + (way === 'town' ? ISLAND_NIGHT.townShutMonths : 0),
    fallen: report.fallen.map((f) => f.name),
    lost,
  }
  return frozen(d)
}
