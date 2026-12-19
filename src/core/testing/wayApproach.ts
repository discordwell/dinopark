/**
 * lane/way, 2026-12-19 (Addendum 30 (2), the brief's step 2 (d); night-local-9: 5.5 minutes to find the one stair to the
 * pad, "The helicopter sign floats over black water"): how a walker who heads for a place by the map's straight line
 * comes to it. For every place the night sends you to (the airstrip's radio, the town's gate, each ringed job's lever,
 * each weapon station) and every place you might set out from (the checkpoint and each of the others), the walker comes
 * along the straight line from there and is near when it is WAY_APPROACH.nearMetres off (where the night's fog lets it
 * see the place, MAP_LIE.findMetres), or at the first point further out on that line that it can walk to from where it
 * walk to the place from (not inside a pen); from that point it walks the rest. An approach is hidden when that rest is longer
 * than WAY_APPROACH.mostRatio times the straight metres left: the place is reached only round the back.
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
  /** Where the walker on the straight line is near: WAY_APPROACH.nearMetres off, or the first walkable point beyond. */
  readonly near: Vec2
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

/** The walk region `p` stands in (nav.region), or -1 off the grid or on a blocked cell. */
function regionAt(level: BreachLevel, p: Vec2): number {
  const nav = levelNav(level)
  const { i, j } = cellOf(nav, p)
  return i >= 0 && j >= 0 && i < nav.cols && j < nav.rows ? (nav.region[j * nav.cols + i] as number) : -1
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
      if (from === to) continue
      const whole = distance(from.at, to.at)
      if (whole < 1e-6) continue
      const dir = { x: (from.at.x - to.at.x) / whole, z: (from.at.z - to.at.z) / whole }
      // The first point of the line out from the place, from WAY_APPROACH.nearMetres on, that walks to it.
      let near = from.at
      for (let d = Math.min(whole, WAY_APPROACH.nearMetres); d < whole; d += 1) {
        const p = { x: to.at.x + dir.x * d, z: to.at.z + dir.z * d }
        if (regionAt(level, p) >= 0 && Number.isFinite(costFrom(level, field, p))) {
          near = p
          break
        }
      }
      out.push({ to, from, near, straight: distance(near, to.at), walk: costFrom(level, field, near) })
    }
  }
  return out
}

/** An approach is hidden when the walk from near is longer than WAY_APPROACH.mostRatio times the straight metres (and longer by WAY_APPROACH.leastMetres). */
export const hidden = (a: Approach): boolean => a.walk > a.straight * WAY_APPROACH.mostRatio && a.walk - a.straight > WAY_APPROACH.leastMetres
