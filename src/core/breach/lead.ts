/**
 * Unit `breach-core`. 05 rule 6 (step 5): the lead. Round sixteen (stranger P, docs/play/breach-p: "thirteen minutes to
 * the first relay"; "the arrow took me to a rack when I was low, so maybe it points at whatever I need most, not at the
 * job"; "in neither night did the arrow take me round that ring in order"): the lead always names something the player
 * can act on now. The next job by the night's order (the band's tour, `doorRelaysOf`), going on round from the last
 * one pulled and passing over any the way cannot reach; a rack only once the rifle is dry
 * (`JOB.leadRackAtRounds`); home to the shelter once its door is open. The way there is the walkable way, and the lead
 * offers that way's next turn from where you stand, never the straight line (stranger K: "The edge-arrow points through
 * fences and water: a 45 s loop back to the same rope, a run into the sea"); it holds the way it chose round an
 * obstacle until the other is shorter by `JOB.leadHoldMetres` (`BreachState.leadHeld`).
 */
import type { BreachState } from '../../contract/breach.ts'
import type { RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { AMMO, JOB } from '../data/breach.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { doorOpen, doorRelaysOf, rackAt } from './power.ts'
import { openingPoint } from './opening.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { levelNav } from '../../level/geometry.ts'
import { clearLine, costFrom, fieldTo, nextPoint } from './way.ts'

export interface Lead {
  /** The map at the door (and the rifle with it) until it is taken; then a job to pull, a rack to draw (only with the rifle dry), or the shelter's open door. */
  readonly kind: 'map' | 'job' | 'rack' | 'home'
  /** Where it happens: the map where it lies at the door, the job's lever, the station's cell middle, the shelter's cell middle. */
  readonly at: Vec2
  /** The job, when `kind` is 'job'. */
  readonly job?: RelayId
  /** The station, when `kind` is 'rack'. */
  readonly station?: SiteCell
  /** Where to head now: the next turn of the walkable way to `at` from where you stand (`at` itself when it is a straight walk). */
  readonly toward: Vec2
}

type Place = Omit<Lead, 'toward'>

/** A lead's place as `BreachState.leadHeld` names it. */
export const leadPlaceOf = (lead: Place): string => (lead.kind === 'job' ? `job:${lead.job}` : lead.kind === 'rack' ? `rack:${lead.station}` : lead.kind)

type Seen = Pick<BreachState, 'phase' | 'player' | 'relaysOn' | 'rounds' | 'racksTaken' | 'racksLeft'> & Partial<Pick<BreachState, 'pulls' | 'leadHeld' | 'opening'>>

/**
 * The lead from where you stand; null inside the opening until you are out of the door, and once the night has ended.
 * Round sixteen (the coordinator on the live site, 06:45Z: walked off from the door without E at the map, "for 78
 * seconds: bare fists, no rounds strip, no crosshair, no lead"): out of the door with the map not yet taken, the lead
 * is the map, from wherever you have wandered.
 */
export function leadOf(level: BreachLevel, b: Seen): Lead | null {
  if (b.opening?.beat === 'map') {
    const at = openingPoint(level, OPENING_PLAN.map)
    const field = fieldTo(level, at, JOB.leadOffWalkCost)
    return { kind: 'map', at, toward: nextPoint(level, field, b.player.at, at, Math.round(JOB.leadAimMetres / levelNav(level).cellSize)) }
  }
  if (b.phase !== 'crossing' && b.phase !== 'atStrongpoint') return null
  const m = level.cellWorldMetres
  const reach = (place: Place): { place: Place; field: Float32Array; cost: number } | null => {
    const field = fieldTo(level, place.at, JOB.leadOffWalkCost)
    const cost = costFrom(level, field, b.player.at)
    return Number.isFinite(cost) ? { place, field, cost } : null
  }
  const held = b.leadHeld?.place
  /** The nearest by the way, keeping the one held unless another is shorter by `leadHoldMetres`. */
  const nearest = (places: readonly Place[]): { place: Place; field: Float32Array } | null => {
    const ways = places.flatMap((p) => reach(p) ?? [])
    const best = ways.reduce<(typeof ways)[number] | null>((a, w) => (a === null || w.cost < a.cost ? w : a), null)
    const kept = ways.find((w) => leadPlaceOf(w.place) === held)
    return kept !== undefined && best !== null && kept.cost <= best.cost + JOB.leadHoldMetres ? kept : best
  }
  const home: Place = { kind: 'home', at: cellCentreWorld(level.strongpoint, m) }
  const dry = b.rounds <= JOB.leadRackAtRounds && b.rounds < AMMO.doorRifle.holds
  const racks: Place[] = level.stations
    .filter((s) => s.cell !== level.strongpoint && rackAt(level, b, s.cell) > 0)
    .map((s) => ({ kind: 'rack', at: cellCentreWorld(s.cell, m), station: s.cell }))
  const to = doorOpen(level, b.relaysOn) ? reach(home) : ((dry ? nearest(racks) : null) ?? nextJob(level, b, reach) ?? reach(home))
  if (to === null) return null
  return { ...to.place, toward: heldWay(level, b, to.place, to.field) }
}

/** The night's order: the jobs in `doorRelaysOf`'s order, round from the one after the last pulled; the first the way reaches. */
function nextJob<T>(level: BreachLevel, b: Seen, reach: (place: Place) => T | null): T | null {
  const order = doorRelaysOf(level)
  const last = b.pulls?.[b.pulls.length - 1]?.job
  const from = last === undefined ? 0 : order.indexOf(last) + 1
  for (let i = 0; i < order.length; i++) {
    const id = order[(from + i) % order.length] as RelayId
    if (b.relaysOn[id] === true) continue
    const relay = level.relays.find((r) => r.id === id)
    const way = relay === undefined ? null : reach({ kind: 'job', at: relay.box, job: id })
    if (way !== null) return way
  }
  return null
}

/**
 * The way's next turn from where you stand; or the turn aimed at last (`leadHeld.via`) while it is still a straight
 * walk away, still ahead on the way and not yet reached, and the way through it is no more than `leadHoldMetres` longer
 * than the best.
 */
function heldWay(level: BreachLevel, b: Seen, place: Place, field: Float32Array): Vec2 {
  const nav = levelNav(level)
  const fresh = nextPoint(level, field, b.player.at, place.at, Math.round(JOB.leadAimMetres / nav.cellSize))
  const held = b.leadHeld
  if (held === undefined || held.place !== leadPlaceOf(place)) return fresh
  const to = distance(b.player.at, held.via)
  if (to <= JOB.leadReachedMetres || !clearLine(nav, b.player.at, held.via)) return fresh
  const here = costFrom(level, field, b.player.at)
  const on = costFrom(level, field, held.via)
  // Still ahead on the way (not passed), and the way through it no more than the margin longer than the best.
  return on < here - JOB.leadReachedMetres && to + on <= here + JOB.leadHoldMetres ? held.via : fresh
}
