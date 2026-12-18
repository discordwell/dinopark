/**
 * Round fifteen (05 sections 2 and 7.6 to 7.7, the sockets): the night's jobs as the screen draws them, each with its
 * place's shape, and the sockets on the shelter's door. 05's jobs (gameplay's step 5) are not built yet: today a job
 * is a relay the way out needs (doorRelaysOf), and every one of them is needed, so the door has a socket for each.
 * When the rules' jobs land, `socketsOf` and `jobShapeOf` read theirs.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { Vec2 } from '../geom/vec2.ts'
import type { JobsView, PlaceShape, Vec3 } from '../../contract/view.ts'
import { JOB_LAMPS, JOB_PLACE, RACK_MARKS } from '../data/look.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { cellX, cellY } from '../ids.ts'
import { doorRelaysOf, rackAt, stationState } from '../breach/power.ts'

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

/**
 * The packs in earshot of a job (05 section 3: "its box shows a red lamp for each pack in earshot"): today counted from
 * where the packs stand, each pack with a living animal within JOB_LAMPS.earshotMetres of `at`. The one function the
 * rules' own count replaces when gameplay's jobs land.
 */
export function packsInEarshot(b: Pick<BreachState, 'actors'>, at: Vec2): number {
  const packs = new Set(b.actors.filter((a) => a.pack !== null && a.mode !== 'dead' && Math.hypot(a.at.x - at.x, a.at.z - at.z) <= JOB_LAMPS.earshotMetres).map((a) => a.pack))
  return packs.size
}

/**
 * The red lamps over each job not yet pulled, a column over the middle of its box's top, the first JOB_LAMPS.above
 * over it and each next JOB_LAMPS.pitch higher: two lamps side by side at one height read as a pair of red eyes in
 * the dark (round fifteen's first frames), a column reads as a signal.
 */
export function jobLampsOf(act: BreachAct): Vec3[] {
  const { breach: b, level } = act
  const top = assetSpec('relay.box').size[1] + JOB_LAMPS.above
  return doorRelaysOf(level).flatMap((id) => {
    const r = level.relays.find((x) => x.id === id)
    if (!r || (b.relaysOn[id] ?? false)) return []
    return Array.from({ length: packsInEarshot(b, r.box) }, (_, i) => ({ x: r.box.x, y: top + i * JOB_LAMPS.pitch, z: r.box.z }))
  })
}

/** Every lit station's rack that still holds rounds, where it shows through the window (RACK_MARKS.at). */
export function racksOf(act: BreachAct): { at: Vec3; rounds: number }[] {
  const { breach: b, level } = act
  const m = level.cellWorldMetres
  return level.stations.flatMap((st) => {
    const rounds = rackAt(level, b, st.cell)
    if (rounds <= 0 || stationState(level, b.relaysOn, st.cell) !== 'staffed') return []
    const at = { x: (cellX(st.cell) + 0.5) * m + RACK_MARKS.at.x, y: RACK_MARKS.at.y, z: (cellY(st.cell) + 0.5) * m + RACK_MARKS.at.z }
    return [{ at, rounds }]
  })
}

/**
 * The big one's call as a picture (05 section 7.8, "its call comes ... and the nearest station lights on the map", the
 * horror judge's reading of draft A): while it has called and until its strike is over (today's headline, phase
 * 'called' or 'striking'), the lit station nearest you, where nothing attacks; null otherwise, or with none lit.
 * When the rules' big one lands, the phase it is coming in replaces the headline's.
 */
export function calledRefugeOf(act: BreachAct): SiteCell | null {
  const { breach: b, level } = act
  if (b.headline.phase !== 'called' && b.headline.phase !== 'striking') return null
  const m = level.cellWorldMetres
  const lit = level.stations.filter((s) => stationState(level, b.relaysOn, s.cell) === 'staffed')
  const away = (cell: SiteCell) => Math.hypot((cellX(cell) + 0.5) * m - b.player.at.x, (cellY(cell) + 0.5) * m - b.player.at.z)
  return lit.reduce<SiteCell | null>((best, s) => (best === null || away(s.cell) < away(best) ? s.cell : best), null)
}
