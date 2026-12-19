/**
 * lane/way, 2026-12-19 (Addendum 30 (2), the brief's step 2 (d); night-local-9: 5.5 minutes to find the one stair to the
 * pad, "The helicopter sign floats over black water"): how a walker who heads for a place by the map's straight line
 * comes to it. For every place the night sends you to (the airstrip's radio, the town's gate, each ringed job's lever,
 * each weapon station) and every place you might set out from (the checkpoint and each of the others), the walker goes
 * along the straight line from there. Where something stops it before it is near, it has met a thing it sees (a fence, a
 * building) and goes round, and comes in again from another side: that approach is not the place's. Where it comes
 * unstopped to WAY_APPROACH.nearMetres off (where the night's fog lets it see the place, MAP_LIE.findMetres), it walks
 * the rest from there, and the approach is hidden when that rest is longer than WAY_APPROACH.mostRatio times the straight
 * metres left (and WAY_APPROACH.leastMetres longer): the place is in sight and reached only round the back.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { WAY_APPROACH } from '../data/mapNight.ts'
import { costFrom, fieldTo } from '../breach/way.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { cellCentreWorld } from '../ids.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { levelNav } from '../../level/geometry.ts'
import { cellOf } from '../geom/grid.ts'

export interface WayPlace {
  readonly kind: 'airfield' | 'town' | 'job' | 'station' | 'checkpoint'
  readonly at: Vec2
}

export interface Approach {
  readonly to: WayPlace
  readonly from: WayPlace
  /** Where the walker on the straight line came near, unstopped; null where something stopped it first. */
  readonly near: Vec2 | null
  readonly straight: number
  /** Metres it walks from `near` to the place; Infinity where no walk joins them. */
  readonly walk: number
}

/** The places the map's night sends you to: the airstrip's radio, the town's gate, each ringed job, each weapon station. */
export function wayPlaces(level: BreachLevel): readonly WayPlace[] {
  const way = level.way
  if (way === undefined) return []
  const m = level.cellWorldMetres
  const jobs = doorRelaysOf(level).flatMap((id) => level.relays.filter((r) => r.id === id).map((r) => ({ kind: 'job' as const, at: r.box })))
  const stations = level.stations.filter((s) => s.cell !== level.strongpoint && s.rounds > 0).map((s) => ({ kind: 'station' as const, at: cellCentreWorld(s.cell, m) }))
  return [{ kind: 'airfield', at: way.airfield.radio }, { kind: 'town', at: way.town.gate.at }, ...jobs, ...stations]
}

function walkable(level: BreachLevel, p: Vec2): boolean {
  const nav = levelNav(level)
  const { i, j } = cellOf(nav, p)
  return i >= 0 && j >= 0 && i < nav.cols && j < nav.rows && nav.blocked[j * nav.cols + i] === 0
}

const STEP_METRES = 0.5

/**
 * Where a walker going straight from `from` toward `to` first comes within `near` metres of it, every step on open
 * ground (leaving where it starts: a lever's case, a station's walls); null where something stops it first.
 */
function comesNear(level: BreachLevel, from: Vec2, to: Vec2, near: number): Vec2 | null {
  const whole = distance(from, to)
  const dir = { x: (to.x - from.x) / whole, z: (to.z - from.z) / whole }
  let out = true
  for (let d = 0; d <= whole; d += STEP_METRES) {
    const p = { x: from.x + dir.x * d, z: from.z + dir.z * d }
    const open = walkable(level, p)
    if (out && open) out = false
    else if (!out && !open) return null
    if (!out && whole - d <= near) return p
  }
  return null
}

/** Every approach to every place, from the checkpoint and from each other place. */
export function approaches(level: BreachLevel): readonly Approach[] {
  const way = level.way
  if (way === undefined) return []
  const places = wayPlaces(level)
  const froms: readonly WayPlace[] = [{ kind: 'checkpoint', at: way.checkpoint.desk }, ...places]
  const out: Approach[] = []
  for (const to of places) {
    const field = fieldTo(level, to.at, 1)
    for (const from of froms) {
      if (from === to || distance(from.at, to.at) < 1e-6) continue
      const near = comesNear(level, from.at, to.at, WAY_APPROACH.nearMetres)
      out.push({ to, from, near, straight: near === null ? 0 : distance(near, to.at), walk: near === null ? 0 : costFrom(level, field, near) })
    }
  }
  return out
}

/** An approach is hidden when the walk from near is longer than WAY_APPROACH.mostRatio times the straight metres and WAY_APPROACH.leastMetres longer. */
export const hidden = (a: Approach): boolean => a.near !== null && a.walk > a.straight * WAY_APPROACH.mostRatio && a.walk - a.straight > WAY_APPROACH.leastMetres
