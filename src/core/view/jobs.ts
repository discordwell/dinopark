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
import { JOB_LAMPS, JOB_PLACE, SHELTER_SOCKETS } from '../data/look.ts'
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
 * Round sixteen: the lead's place is the station it wakes (R122's first rifle), the kit's shapes having no bare lever.
 */
export function jobShapeOf(level: BreachLevel, relay: RelayId): PlaceShape {
  const r = level.relays.find((x) => x.id === relay)
  if (!r) return 'lever'
  if (r.kind === 'lead') return 'station'
  const animal = r.pen === null ? undefined : level.animals.find((a) => a.pen === r.pen)
  if (animal) return animal.species
  const m = level.cellWorldMetres
  const near = (cell: SiteCell) => Math.hypot(cellX(cell) + 0.5 - r.box.x / m, cellY(cell) + 0.5 - r.box.z / m) <= JOB_PLACE.nearCells
  if (level.stations.some((s) => near(s.cell))) return 'station'
  if (near(level.lab)) return 'lab'
  return 'lever'
}

/**
 * Round sixteen (the kit's night core, "Door and corner"): the shelter's variant for its sockets, the kit's socketVariant:
 * K slots, each job pulled filling the next with its shape's number (SHELTER_SOCKETS.shapes, from 1), then 0 for each
 * still needed, written in base `base` after a leading 1, plus `bias`. The rules keep no order of pulls, so the board's
 * is used. Null when a pulled job's shape is not one the kit draws, or K is outside its one to six.
 */
export function shelterVariant(jobs: JobsView): number | null {
  const S = SHELTER_SOCKETS
  const done = jobs.jobs.filter((j) => j.done).map((j) => (S.shapes as readonly string[]).indexOf(j.shape) + 1)
  if (jobs.sockets < 1 || jobs.sockets > S.most || done.includes(0) || done.length > jobs.sockets) return null
  const slots = [...done, ...Array<number>(jobs.sockets - done.length).fill(0)]
  return S.bias + slots.reduce((v, s) => v * S.base + s, 1)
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
