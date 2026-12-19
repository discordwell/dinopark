/**
 * Unit `breach-core`. 05 rule 6 (step 5): the lead. It points to the nearest job not yet pulled; to the nearest
 * rack with rounds while the rifle holds `JOB.leadRackAtRounds` or fewer; home to the shelter once its
 * door is open. "Nearest" is by the walkable way, and the lead offers that way's next turn from where you stand,
 * never the straight line (stranger K: "The edge-arrow points through fences and water: a 45 s loop back to the
 * same rope, a run into the sea").
 */
import type { BreachState } from '../../contract/breach.ts'
import type { RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { AMMO, JOB } from '../data/breach.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { doorOpen, doorRelaysOf, rackAt } from './power.ts'
import { levelNav } from '../../level/geometry.ts'
import { costFrom, fieldTo, nextPoint } from './way.ts'

export interface Lead {
  /** A job to pull, a rack to draw, or the shelter's open door. */
  readonly kind: 'job' | 'rack' | 'home'
  /** Where it happens: the job's lever, the station's cell middle, the shelter's cell middle. */
  readonly at: Vec2
  /** The job, when `kind` is 'job'. */
  readonly job?: RelayId
  /** The station, when `kind` is 'rack'. */
  readonly station?: SiteCell
  /** Where to head now: the next turn of the walkable way to `at` from where you stand (`at` itself when it is a straight walk). */
  readonly toward: Vec2
}

type Place = Omit<Lead, 'toward'>

/** The lead from where you stand; null before the map is taken and once the night has ended. */
export function leadOf(level: BreachLevel, b: Pick<BreachState, 'phase' | 'player' | 'relaysOn' | 'rounds' | 'racksTaken' | 'racksLeft'>): Lead | null {
  if (b.phase !== 'crossing' && b.phase !== 'atStrongpoint') return null
  const m = level.cellWorldMetres
  const nearest = (places: readonly Place[]): { place: Place; field: Float32Array } | null => {
    let best: { place: Place; field: Float32Array; cost: number } | null = null
    for (const place of places) {
      const field = fieldTo(level, place.at, JOB.leadOffWalkCost)
      const cost = costFrom(level, field, b.player.at)
      if (Number.isFinite(cost) && (best === null || cost < best.cost)) best = { place, field, cost }
    }
    return best
  }
  const home: Place = { kind: 'home', at: cellCentreWorld(level.strongpoint, m) }
  const racks: Place[] = level.stations
    .filter((s) => s.cell !== level.strongpoint && rackAt(level, b, s.cell) > 0)
    .map((s) => ({ kind: 'rack', at: cellCentreWorld(s.cell, m), station: s.cell }))
  const jobs: Place[] = doorRelaysOf(level)
    .filter((id) => b.relaysOn[id] !== true)
    .flatMap((id) => level.relays.filter((r) => r.id === id).map((r): Place => ({ kind: 'job', at: r.box, job: r.id })))
  const low = b.rounds <= JOB.leadRackAtRounds && b.rounds < AMMO.doorRifle.holds
  const to = doorOpen(level, b.relaysOn) ? nearest([home]) : ((low ? nearest(racks) : null) ?? nearest(jobs) ?? nearest([home]))
  if (to === null) return null
  return { ...to.place, toward: nextPoint(level, to.field, b.player.at, to.place.at, Math.round(JOB.leadAimMetres / levelNav(level).cellSize)) }
}
