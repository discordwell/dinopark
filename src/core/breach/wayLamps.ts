/**
 * lane/way, 2026-12-20 (R182 (3), (5), Addendum 29; the brief's step 3, the cut's half of the landmarks): under the map's
 * night, from every point of the walk one burning lamp is in view, so the paper always has something in the world to be
 * checked against. As the night starts the jobs' lamps are dead and only the stations' own burn; where a walk point sees
 * none, the cut leaves a walk lamp burning all night on no job's power (WayLevel.lamps), chosen greedily, each covering
 * the most dark points it sees. A point "sees" a lamp as look's tools/look/landmarks.ts has it: within FAR_LIGHTS.reach
 * (the farthest a lamp shows as a white point) with no building or wood cell across the line; a fence does not hide it.
 * The same lamps say where the bearings close at full speed: under a lamp that burns (`burningAt`), not a dead one.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import { FAR_LIGHTS, WALK_LAMP } from '../data/look.ts'
import { MAP_LIE } from '../data/mapNight.ts'
import { inHut } from '../../level/hutTurn.ts'
import { doorRelaysOf, stationHolds } from './power.ts'
import { hidesAName } from './ringSight.ts'
import { beforeTheGatesName } from './wayBodies.ts'
import type { Beat, PlanLamp } from '../../contract/houses.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { BIG_ONE_NIGHT } from '../data/animals.ts'
import { LAND } from '../data/land.ts'
import { PEN_WAYS, ROOM_LOOK } from '../data/room.ts'
import { waysDown } from './waysDown.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { offLine } from '../journey/roadLine.ts'
import { clear } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { inArea, placed, planOf } from '../../level/built.ts'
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
export function walkAndLamps(level: BreachLevel, park: ParkState): { readonly points: readonly Vec2[]; readonly lamps: readonly { readonly cell: SiteCell; readonly at: Vec2 }[]; readonly stationLamps: readonly (Vec2 & { readonly cell: SiteCell })[] } {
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
    .map((s) => ({ cell: s.cell, ...stationLampAt(level, s.cell) }))
  return { points, lamps, stationLamps }
}

/**
 * Where a hut's own lamp stands: before its west corner; on a road at whichever corner is clear of the wheels' way (R369; far-5, 1732 to 1735: "a lamp post stands
 * straight on the bonnet and is gone").
 */
export function stationLampAt(level: Pick<BreachLevel, 'cellWorldMetres' | 'road' | 'stations'>, cell: SiteCell): Vec2 {
  const m = level.cellWorldMetres, by = WALK_LAMP.offsetShare, lines = level.road?.lines ?? []
  const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]): Vec2 => inHut(level, cell, x! * by * m, z! * by * m))
  const off = (p: Vec2): number => Math.min(Infinity, ...lines.map((l) => offLine(l, p).d))
  return corners.find((p) => off(p) >= ROAD_LIES.half + WALK_LAMP.offRoadMetres) ?? corners.reduce((a, b) => (off(b) > off(a) ? b : a))
}

/**
 * Addendum 33 item 1, R191 (1) (round three): each job the gate waits for keeps one walk lamp burning all night, the drawn
 * lamp nearest its box that the box sees, so whoever stands in the job's ring sees a light at the job (MAP_LIE.jobLamps).
 * In the order of doorRelaysOf; a job with no such lamp has none.
 */
export function jobLamps(level: BreachLevel, park: ParkState): readonly SiteCell[] {
  if (!MAP_LIE.jobLamps) return []
  const { lamps } = walkAndLamps(level, park)
  const out: SiteCell[] = []
  for (const id of doorRelaysOf(level)) {
    const box = level.relays.find((r) => r.id === id)?.box
    if (box === undefined) continue
    const near = lamps.filter((l) => seesLamp(level, box, l.at)).sort((a, b) => exact.hypot2(a.at.x - box.x, a.at.z - box.z) - exact.hypot2(b.at.x - box.x, b.at.z - box.z))[0]
    if (near !== undefined && !out.includes(near.cell)) out.push(near.cell)
  }
  return out
}

/** The walk lamps the cut leaves burning all night besides `lit` (burning already), in the order chosen: none where every walk point already sees a lamp. */
export function allNightLamps(level: BreachLevel, park: ParkState, lit: readonly SiteCell[] = []): readonly SiteCell[] {
  const { points, lamps, stationLamps } = walkAndLamps(level, park)
  const burning = [...stationLamps, ...lamps.filter((l) => lit.includes(l.cell)).map((l) => l.at)]
  let dark = points.filter((p) => !burning.some((l) => seesLamp(level, p, l)))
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

/**
 * R208, WORDS_CLEAR: whether the walk lamp of `cell` stands at `at` on this night: under the map's night none whose post is before
 * the town gate's name, or hides a place's, but one the cut leaves burning all night. The view draws those that do.
 */
export const lampStands = (level: BreachLevel, cell: SiteCell, at: Vec2): boolean =>
  level.way === undefined || (level.way.lamps ?? []).includes(cell) || !(beforeTheGatesName(level.way, at) || hidesAName(level.way, 'prop.lamp', at))

const standingLamps = new WeakMap<BreachLevel, ReturnType<typeof walkAndLamps>>()

/**
 * R220: whether `at` stands in the light the picture shows, within `metres` of a lamp that burns. `burningAt` and today's `lit`
 * count the whole 24 m cell such a lamp stands in, or ever could: a player crouched on black grass was "in the light".
 */
export function inLampLight(level: BreachLevel, park: ParkState, relaysOn: readonly boolean[], at: Vec2, metres: number): boolean {
  const all = standingOf(level, park)
  const near = (l: Vec2): boolean => exact.hypot2(l.x - at.x, l.z - at.z) <= metres
  if (all.stationLamps.some(near)) return true
  return all.lamps.some((l) => near(l.at) && burns(level, relaysOn, l.cell))
}

function standingOf(level: BreachLevel, park: ParkState): ReturnType<typeof walkAndLamps> {
  let all = standingLamps.get(level)
  if (all === undefined) {
    const every = walkAndLamps(level, park)
    standingLamps.set(level, (all = { ...every, lamps: every.lamps.filter((l) => lampStands(level, l.cell, l.at)) }))
  }
  return all
}

const burns = (level: BreachLevel, relaysOn: readonly boolean[], cell: SiteCell): boolean =>
  level.way?.lamps?.includes(cell) === true || level.relays.some((r) => relaysOn[r.id] === true && r.lamps.includes(cell))

/** A lamp of the one night: its light's own height, how far from under it one stands lit, and the walk lamp's cell where a job turns it on (absent: it burns all night). */
interface NightLamp {
  readonly at: Spot
  readonly reach: number
  readonly cell?: SiteCell
  /** A hut's own: it burns while there is something in the hut (R333). */
  readonly station?: SiteCell
  /** It comes and goes by the clock (contract/houses.ts Beat). */
  readonly beat?: Beat
}
const nightLamps = new WeakMap<BreachLevel, readonly NightLamp[]>()

/** Every lamp of the one night that burns or can: the stations', the walk's or the land's own, the houses', and the heat lamps over the pens' beds. */
function lampsOf(level: BreachLevel, park: ParkState): readonly NightLamp[] {
  let lamps = nightLamps.get(level)
  if (lamps === undefined) {
    const on = (p: Vec2, over: number): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) + over })
    const all = standingOf(level, park)
    lamps = [
      ...all.stationLamps.map((l) => ({ at: on(l, LAND.lamp.head), reach: BIG_ONE_NIGHT.lampMetres, station: l.cell })),
      ...(level.land === undefined
        ? all.lamps.filter((l) => !inArea(level, l.at)).map((l) => ({ at: on(l.at, LAND.lamp.head), reach: BIG_ONE_NIGHT.lampMetres, cell: l.cell }))
        : level.land.lamps.filter((l) => l.on).map((l) => ({ at: on(l.at, LAND.lamp.head), reach: LAND.lamp.metres }))),
      ...houseLampsOf(level).filter((l) => l.on).map((l) => ({ at: { x: l.at.x, z: l.at.z, y: l.y - 0.2 }, reach: l.reach, ...(l.beat === undefined ? {} : { beat: l.beat }) })),
      ...(level.rooms ?? []).flatMap((r) => r.pens.flatMap((h) => (h.bed === undefined ? [] : [{ at: on(h.bed, ROOM_LOOK.bedLampMetres), reach: PEN_WAYS.bedLitMetres }]))),
      // The small lamps over the doors to a keepers' hall light who stands right under them; those in the tunnels nobody over the ground.
      ...waysDown(level).filter((w) => w.is !== 'tunnel' && w.is !== 'round').map((w) => ({ at: w.glass, reach: ROOM_LOOK.hatchLitMetres })),
      // 2026-12-23: the lamp on a hatch's block lights who stands at it, and what the picture lights is lit (R220).
      ...(level.rooms ?? []).flatMap((r) => r.pens.map((h) => ({ at: on(h.gate.inside, ROOM_LOOK.hatchLampMetres), reach: ROOM_LOOK.hatchLitMetres }))),
    ]
    nightLamps.set(level, lamps)
  }
  return lamps
}

/** R220 on a night with heights: whether you stand in the light of a lamp that burns, with nothing between it and the top of you. */
export function inTheLight(level: BreachLevel, park: ParkState, b: Pick<BreachState, 'relaysOn' | 'racksTaken' | 'racksLeft' | 'aidUsed'>, top: Spot, tick: number): boolean {
  return lampsOf(level, park).some((l) => onTheBeat(l.beat, tick) && exact.hypot2(l.at.x - top.x, l.at.z - top.z) <= l.reach && l.at.y > top.y - 1 && (l.cell === undefined || burns(level, b.relaysOn, l.cell)) && (l.station === undefined || stationHolds(level, b, l.station)) && clear(level, l.at, top))
}

/** Whether what comes and goes by the clock is on at `tick`. What has no beat always is. */
export function onTheBeat(beat: Beat | undefined, tick: number): boolean {
  return beat === undefined || intoBeat(beat, tick) < beat.lit
}
/** Seconds into the turn of a beat that `tick` falls in. */
export function intoBeat(beat: Beat, tick: number): number {
  const t = (tick * TICK_SECONDS - (beat.at ?? 0)) % beat.every
  return t < 0 ? t + beat.every : t
}

export interface HouseLamp extends PlanLamp {
  readonly key: string
}
const houseLampMemo = new WeakMap<object, readonly HouseLamp[]>()

/** Every lamp of the houses, where it hangs in the world. */
export function houseLampsOf(level: Pick<BreachLevel, 'houses'>): readonly HouseLamp[] {
  if (level.houses === undefined) return []
  let lamps = houseLampMemo.get(level.houses)
  if (lamps === undefined) houseLampMemo.set(level.houses, (lamps = level.houses.houses.flatMap((h) => (planOf(h).lamps ?? []).map((l, i) => ({ ...l, at: placed(h, l.at), key: `${h.key}:${i}` })))))
  return lamps
}

/** The walk points (in site metres) that see no burning lamp in what the view draws (`on` lamps at `at`): the check over parks. */
export function darkWalkPoints(level: BreachLevel, park: ParkState, burning: readonly Vec2[]): readonly Vec2[] {
  return walkAndLamps(level, park).points.filter((p) => !burning.some((l) => seesLamp(level, p, l)))
}
