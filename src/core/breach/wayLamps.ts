/**
 * lane/way, 2026-12-20 (R182 (3), (5), Addendum 29; the brief's step 3, the cut's half of the landmarks): under the map's
 * night, from every point of the walk one burning lamp is in view, so the paper always has something in the world to be
 * checked against. As the night starts the jobs' lamps are dead and only the stations' own burn; where a walk point sees
 * none, the cut leaves a walk lamp burning all night on no job's power (WayLevel.lamps), chosen greedily, each covering
 * the most dark points it sees. A point "sees" a lamp as look's tools/look/landmarks.ts has it: within FAR_LIGHTS.reach
 * (the farthest a lamp shows as a white point) with no building or wood cell across the line; a fence does not hide it.
 * The same lamps say where the bearings close at full speed: under a lamp that burns (`burningAt`), not a dead one.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import { FAR_LIGHTS, WALK_LAMP } from '../data/look.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { cellAt, cellOfWorld, cellX, cellY } from '../ids.ts'
import { lampSpot, pavedLayout } from '../view/dressing.ts'
import * as exact from '../geom/exactMath.ts'

/** Whether an eye at `a` sees a lamp at `b`: no building or wood cell of the grid along the line, stepped every 2 m. */
export function seesLamp(level: BreachLevel, a: Vec2, b: Vec2): boolean {
  const m = level.cellWorldMetres
  const d = exact.hypot2(b.x - a.x, b.z - a.z)
  if (d > FAR_LIGHTS.reach) return false
  const steps = Math.max(1, Math.ceil(d / 2))
  const own = (p: Vec2) => cellAt(Math.floor(p.x / m), Math.floor(p.z / m))
  const from = own(a)
  const to = own(b)
  for (let i = 1; i < steps; i++) {
    const c = own({ x: a.x + ((b.x - a.x) * i) / steps, z: a.z + ((b.z - a.z) * i) / steps })
    if (c === null || c === from || c === to) continue
    const kind = level.grid[c]
    if (kind === 'blocked' || kind === 'forest') return false
  }
  return true
}

/** The walk's points (each paved cell's middle) and its lamps where the view stands them (firstPersonView walkLamps). */
export function walkAndLamps(level: BreachLevel, park: ParkState): { readonly points: readonly Vec2[]; readonly lamps: readonly { readonly cell: SiteCell; readonly at: Vec2 }[]; readonly stationLamps: readonly Vec2[] } {
  const m = level.cellWorldMetres
  const layout = pavedLayout(level, park)
  const points: Vec2[] = []
  const lamps: { cell: SiteCell; at: Vec2 }[] = []
  for (const [cell, kind] of layout.kind) {
    points.push({ x: (cellX(cell) + 0.5) * m, z: (cellY(cell) + 0.5) * m })
    if (kind === 'square' || (kind === 'road' && (cellX(cell) + cellY(cell)) % WALK_LAMP.every !== 0)) continue
    lamps.push({ cell, at: lampSpot(layout, cell, m) })
  }
  // A lit station's own lamp burns from the start when no job powers it.
  const stationLamps = level.stations
    .filter((s) => !s.dark && s.poweredBy === undefined)
    .map((s) => ({ x: (cellX(s.cell) + 0.5 - WALK_LAMP.offsetShare) * m, z: (cellY(s.cell) + 0.5 + WALK_LAMP.offsetShare) * m }))
  return { points, lamps, stationLamps }
}

/** The walk lamps the cut leaves burning all night, in the order chosen: none where every walk point already sees a lamp. */
export function allNightLamps(level: BreachLevel, park: ParkState): readonly SiteCell[] {
  const { points, lamps, stationLamps } = walkAndLamps(level, park)
  let dark = points.filter((p) => !stationLamps.some((l) => seesLamp(level, p, l)))
  const chosen: SiteCell[] = []
  while (dark.length > 0) {
    let best: { cell: SiteCell; covers: Vec2[] } | null = null
    for (const l of lamps) {
      const covers = dark.filter((p) => seesLamp(level, p, l.at))
      if (best === null || covers.length > best.covers.length) best = { cell: l.cell, covers }
    }
    // A point no lamp of the walk can be seen from stays dark (the check over parks counts it).
    if (best === null || best.covers.length === 0) break
    chosen.push(best.cell)
    const covered = new Set(best.covers)
    dark = dark.filter((p) => !covered.has(p))
  }
  return chosen
}

/** R182 (3): whether `at` stands under a lamp that burns: an all-night lamp's cell, a job's lamp cell once that job is on, or a lit station's cell. */
export function burningAt(level: BreachLevel, relaysOn: readonly boolean[], at: Vec2): boolean {
  const cell = cellOfWorld(at, level.cellWorldMetres)
  if (cell === null) return false
  if (level.way?.lamps?.includes(cell) === true) return true
  if (level.relays.some((r) => relaysOn[r.id] === true && r.lamps.includes(cell))) return true
  return level.stations.some((s) => s.cell === cell && !s.dark && (s.poweredBy === undefined || relaysOn[s.poweredBy] === true))
}

/** The walk points (in site metres) that see no burning lamp in what the view draws (`on` lamps at `at`): the check over parks. */
export function darkWalkPoints(level: BreachLevel, park: ParkState, burning: readonly Vec2[]): readonly Vec2[] {
  return walkAndLamps(level, park).points.filter((p) => !burning.some((l) => seesLamp(level, p, l)))
}
