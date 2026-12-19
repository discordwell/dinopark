/**
 * The morning after on the island (07 section 9 and rule 19; step 10): the night played on the island's site
 * (night.ts `islandNight`) reports as the built night does (`NightReport`: its ending, the pens and grounds broken,
 * the dead by home, the men lost, and which way the player went: the plane (mended, whether the night was
 * contained or the player reached its door) or the town (an escape with the strip shut)). The morning takes the dead
 * from the pens, herds and packs they lived in, names the men lost, and shuts the strip for ISLAND_NIGHT.townShutMonths
 * after a run for the town; the same island then runs on (the day's month ends again, no letter left to meet).
 * A broken pen draws nothing until it is mended a month on (ISLAND_MEND; 07 section 9's "as built": its stars none).
 * R166 (4): a letter still open at the cut is closed by the night, so the morning's top bar holds the mammoths and the
 * town, not an idea for a letter that no longer matters (undo: leave it open, as core sixteen did).
 */
import { ISLAND_MEND, ISLAND_NIGHT, LETTERS } from '../data/island.ts'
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
      // Its own pen (night.ts placed it by its place in the zone), not the first of its kind there.
      const pen = a.pen !== undefined ? z.pens[a.pen] : undefined
      if (!pen || pen.heads <= 0) continue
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
  // A pen broken in the night (07 section 9, as built: its stars none until mended) draws nothing until ISLAND_MEND's month.
  for (const id of report.broken) {
    const a = night.placed.find((p) => p.id === id && p.from === 'pen')
    const z = a && d.zones[a.zone]
    const pen = a?.pen !== undefined && z && isOurs(z) ? z.pens[a.pen] : undefined
    if (pen) pen.mendsAt = island.month + ISLAND_MEND.months
  }
  for (const z of d.zones) if (isOurs(z)) z.pens = z.pens.filter((p) => p.heads > 0)
  for (let i = d.letters.open; i < LETTERS.length; i++) d.letters.decided.push({ id: LETTERS[i]!.id, month: island.cut.month, how: 'night' })
  d.letters.open = LETTERS.length
  d.letters.bridged = false
  d.morning = {
    ending: way,
    stripOpens: island.month + (way === 'town' ? ISLAND_NIGHT.townShutMonths : 0),
    fallen: report.fallen.map((f) => f.name),
    lost,
  }
  return frozen(d)
}
