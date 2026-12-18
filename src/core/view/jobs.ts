/**
 * Round fifteen (05 sections 2 and 7.6 to 7.7, the sockets): the night's jobs as the screen draws them, each with its
 * place's shape, and the sockets on the shelter's door. 05's jobs (gameplay's step 5) are not built yet: today a job
 * is a relay the way out needs (doorRelaysOf), and every one of them is needed, so the door has a socket for each.
 * When the rules' jobs land, `socketsOf` and `jobShapeOf` read theirs.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RelayId, SiteCell } from '../../contract/ids.ts'
import type { JobsView, PlaceShape } from '../../contract/view.ts'
import { JOB_PLACE } from '../data/look.ts'
import { cellX, cellY } from '../ids.ts'
import { doorRelaysOf } from '../breach/power.ts'

/** K, the sockets on the shelter's door: today the door needs every job (R90), so as many as there are. */
export function socketsOf(level: BreachLevel): number {
  return doorRelaysOf(level).length
}

/**
 * The shape a relay's place is drawn with: the animal's outline at its pen; else the station's sign or the lab's flask
 * where one stands within JOB_PLACE.nearCells of the box; else the lever itself (today's relays stand at no yard).
 */
export function jobShapeOf(level: BreachLevel, relay: RelayId): PlaceShape {
  const r = level.relays.find((x) => x.id === relay)
  if (!r) return 'lever'
  const animal = r.pen === null ? undefined : level.animals.find((a) => a.pen === r.pen)
  if (animal) return animal.species
  const m = level.cellWorldMetres
  const near = (cell: SiteCell) => Math.hypot(cellX(cell) + 0.5 - r.box.x / m, cellY(cell) + 0.5 - r.box.z / m) <= JOB_PLACE.nearCells
  if (level.stations.some((s) => near(s.cell))) return 'station'
  if (near(level.lab)) return 'lab'
  return 'lever'
}

/** The door's sockets and the jobs, in the board's order, each pulled or not. */
export function jobsOf(act: BreachAct): JobsView {
  const { breach: b, level } = act
  const ids = doorRelaysOf(level)
  return {
    sockets: socketsOf(level),
    jobs: ids.map((id) => ({ shape: jobShapeOf(level, id), done: b.relaysOn[id] ?? false })),
  }
}
