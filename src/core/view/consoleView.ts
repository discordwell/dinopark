/** Unit `park-screens`. The console's view model (R9): a small live map, alarms with their options, teams. */
import { opsDaysAhead, type DaysAhead } from '../ops/weekRisk.ts'
import type { GameEvent, OperationsAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { Alarm, DayReport } from '../../contract/operations.ts'
import type { ConsoleAlarmView, ConsoleLogLine, ConsoleView, EntityView, PenPlan } from '../../contract/view.ts'
import type { OpenPark, RiskRecord } from '../../contract/park.ts'
import { staffOf, stationStaff } from './staff.ts'
import { DAY_LINES } from '../data/advisor.ts'
import { OPERATIONS } from '../data/operations.ts'
import { CELL_WORLD_METRES, SITE, TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { cellAt, cellX, cellY } from '../ids.ts'
import { atRisk, hurtChance, injuryChance, looseCell, teamRoute } from '../ops/response.ts'
import { buildingCells, cashOf, penCells, penSide } from '../park/footprint.ts'
import { drill, gateReport, isBoltHole, seriesBToSpend, sirenCostsM, weekMoves } from '../ratings/funding.ts'
import { SERIES_B_MOMENT } from '../data/advisor.ts'
import { VALUE_CAUSES } from '../data/economy.ts'
import { consoleAdvice } from './advisor.ts'
import { walkers } from './guests.ts'
import { soundsFor } from './sounds.ts'
import { commandCenters, meadowOf, openingGround, parkEntities, penPlans } from './parkPlan.ts'
import * as exact from '../geom/exactMath.ts'

const M = CELL_WORLD_METRES

/** R93: Series B while it waits to be spent: what the board paid and what it is for. */
function seriesBMoment(act: OperationsAct): ConsoleView['seriesB'] {
  if (!seriesBToSpend(act)) return null
  const amountM = act.park.rounds.find((r) => r.kind === 'seriesB')?.amountM ?? 0
  // One number for the round, written as the screens write money ($35.6M), the same as its move of the value.
  const line = SERIES_B_MOMENT.line.replace('{amount}', `$${amountM.toFixed(1)}M`).replace('{next}', String(act.ops.day + 1))
  return { amountM, title: SERIES_B_MOMENT.title, line }
}
const TICKS_PER_DAY = OPERATIONS.secondsPerDay * TICK_HZ

/** A point along a route of cells, `progress` cells from its start, as fractional cell coordinates (centres at +0.5). */
function alongRoute(route: readonly SiteCell[], progress: number): { x: number; y: number } {
  const last = route.length - 1
  const at = Math.max(0, Math.min(last, progress))
  const i = Math.min(last, Math.floor(at))
  const a = route[i]
  const b = route[Math.min(last, i + 1)]
  if (a === undefined || b === undefined) return { x: 0, y: 0 }
  const t = at - i
  return { x: cellX(a) + 0.5 + (cellX(b) - cellX(a)) * t, y: cellY(a) + 0.5 + (cellY(b) - cellY(a)) * t }
}

const marker = (key: string, asset: EntityView['asset'], x: number, y: number): EntityView => ({
  key,
  asset,
  // Float the map symbols over the animal or station occupying their cell.
  at: { x: x * M, y: 8, z: y * M },
  facing: 0,
  clip: null,
  clipTime: 0,
  scale: 1,
  length: null,
  tint: 'highlight',
})

/**
 * What the console shows of the park itself: its entities, plans, value and drill, its log. They
 * change only when the park does (a day's ticks keep the same park object), so they are made once a
 * park: re-rating the park every frame was the largest cost of an operations day's frame.
 */
interface ParkParts {
  readonly entities: readonly EntityView[]
  readonly pens: readonly PenPlan[]
  readonly opening: ConsoleView['opening']
  readonly meadow: ConsoleView['meadow']
  readonly commandCenters: ConsoleView['commandCenters']
  readonly gate: ConsoleView['gate']
  readonly drill: ConsoleView['drill']
  readonly log: readonly ConsoleLogLine[]
}
const PARTS_OF = new WeakMap<OpenPark, { readonly risk: RiskRecord; readonly ahead: DaysAhead; readonly parts: ParkParts }>()

/** `ahead`: the days left this week, for each pen's chance of getting out (R94). */
function parkParts(park: OpenPark, risk: RiskRecord, ahead: DaysAhead): ParkParts {
  const hit = PARTS_OF.get(park)
  if (hit && hit.risk === risk && hit.ahead.days === ahead.days && hit.ahead.forced === ahead.forced) return hit.parts
  const speciesOf = (pen: number) => {
    const p = park.pens.find((q) => q.id === pen)
    return p ? SPECIES[p.species].name : `pen ${pen}`
  }
  // R37: a small breakout's line names the member who went, the one hurt if a stun took one along.
  const log = (park.operations?.events ?? []).map((e): ConsoleLogLine => {
    const staff = staffOf(park, e.injured) ?? stationStaff(park, e.team)
    const who = staff ? `${staff.name}'s team` : 'a team'
    const parts = [`Day ${e.day}: ${speciesOf(e.pen)} out, ${who}, ${e.rounds === 'stun' ? 'stun' : 'lethal'} rounds, ${e.pathCells} cells`]
    if (e.incident !== null) parts.push('guests hurt')
    if (e.injured !== null && staff) parts.push(`${staff.name} injured`)
    return { text: parts.join(', '), staff }
  })
  const drilled = drill(park, risk)
  const parts: ParkParts = {
    entities: parkEntities(park, risk, 'dim'),
    pens: penPlans(park, risk, ahead),
    opening: openingGround(park),
    meadow: meadowOf(park),
    commandCenters: commandCenters(park),
    gate: gateReport(park, risk, 'ipo'),
    drill: { cells: drilled.cells, lossPercent: drilled.lossShare * 100, boltHole: isBoltHole(park) },
    log,
  }
  PARTS_OF.set(park, { risk, ahead, parts })
  return parts
}

export function consoleView(act: OperationsAct, events: readonly GameEvent[]): ConsoleView {
  const { park, risk, ops } = act
  const made = parkParts(park, risk, opsDaysAhead(act))
  const tickInDay = ops.phase.phase === 'day' ? ops.phase.tickInDay : null
  const betweenDays = ops.phase.phase === 'betweenDays'
  const busy = new Set(ops.alarms.flatMap((a) => (a.state.phase === 'responding' ? [a.state.team.station] : [])))

  const alarmView = (alarm: Alarm): ConsoleAlarmView | null => {
    const pen = park.pens.find((p) => p.id === alarm.pen)
    if (!pen) return null
    const half = penSide(pen) / 2
    const options =
      alarm.state.phase !== 'loose'
        ? []
        : park.stations
            .filter((s) => !busy.has(s))
            .flatMap((station) => {
              const route = teamRoute(park, station, pen.id)
              if (!route) return []
              const pathCells = Math.max(0, route.length - 1)
              return [
                {
                  station,
                  // R37: the member who staffs it goes with its team.
                  staff: stationStaff(park, station),
                  pathCells,
                  seconds: pathCells / OPERATIONS.teamCellsPerSecond,
                  hurtChance: { stun: hurtChance(park, pen.id, pathCells, 'stun'), lethal: hurtChance(park, pen.id, pathCells, 'lethal') },
                },
              ]
            })
            .sort((a, b) => a.pathCells - b.pathCells)
    return {
      alarm: alarm.id,
      pen: pen.id,
      species: pen.species,
      // R70: a loose animal is outside its pen, by its own fence toward the gate where the team meets it.
      ...(alarm.state.phase === 'resolved' ? { x: cellX(pen.corner) + half, y: cellY(pen.corner) + half } : outside(park, pen, looseCell(park, pen.id))),
      phase: alarm.state.phase,
      secondsLoose: tickInDay === null ? 0 : Math.max(0, tickInDay - alarm.startedTick) / TICK_HZ,
      guestsHurt: alarm.state.phase === 'resolved' && alarm.state.guestsHurt,
      options,
      atRisk: atRisk(park, pen.id),
      costs: alarm.state.phase === 'loose' ? { ...sirenCostsM(park, risk, pen.id), injuryChance: injuryChance(park, pen.id) } : null,
    }
  }
  const alarms = ops.alarms.flatMap((a) => alarmView(a) ?? [])

  const teams = ops.alarms.flatMap((a) => {
    if (a.state.phase !== 'responding') return []
    const { x, y } = alongRoute(a.state.team.route, a.state.team.progressCells)
    return [{ key: `team:${a.id}`, x, y, rounds: a.state.team.rounds }]
  })

  const out = new Map(alarms.filter((a) => a.phase === 'loose' || a.phase === 'responding').map((a) => [Number(a.pen), a]))
  const killed = new Set(ops.replacing.map(Number))
  const stunned = new Set((park.operations?.events ?? []).filter((e) => e.rounds === 'stun').map((e) => Number(e.pen)))
  const entities: EntityView[] = [
    // An animal stunned in operations lies stunned in its pen on the console (the asset's `stunned` clip).
    // R70: a loose animal stands outside its gate where the team meets it (under its own key, so the
    // pen's amble does not take it back in), and r52's kill leaves its pen empty until the next day.
    ...made.entities.flatMap((e) => {
      const pen = /^pen:(\d+):animal$/.exec(e.key)?.[1]
      if (pen === undefined) return [e]
      if (killed.has(Number(pen))) return []
      const loose = out.get(Number(pen))
      if (loose) return [{ ...e, key: `${e.key}:loose`, at: { x: loose.x * CELL_WORLD_METRES, y: e.at.y, z: loose.y * CELL_WORLD_METRES } }]
      return [stunned.has(Number(pen)) ? { ...e, clip: 'stunned' as const } : e]
    }),
    ...alarms.filter((a) => a.phase !== 'resolved').map((a) => marker(`alarm:${a.alarm}`, 'marker.incident', a.x, a.y)),
    ...teams.map((t) => marker(t.key, 'marker.team', t.x, t.y)),
  ]

  const lastDayDone = betweenDays && ops.day >= ops.lastDay

  return {
    site: { width: SITE.width, height: SITE.height, terrain: park.terrain },
    entities,
    pens: made.pens,
    opening: made.opening,
    meadow: made.meadow,
    commandCenters: made.commandCenters,
    day: ops.day,
    lastDay: ops.lastDay,
    dayProgress: tickInDay === null ? null : Math.min(1, tickInDay / TICKS_PER_DAY),
    speed: ops.speed,
    alarms,
    teams,
    valuationM: made.gate.valuationM,
    cashM: cashOf(park),
    gate: made.gate,
    log: made.log,
    canRebuild: betweenDays,
    canStartDay: betweenDays && !lastDayDone,
    canRingBell: lastDayDone,
    drill: made.drill,
    advice: consoleAdvice(act),
    dayReport: ops.report ?? null,
    alsoOut: alsoOut(ops.report ?? null, park),
    seriesB: seriesBMoment(act),
    moves: weekMoves(park, act.risk).map((m) => ({ day: m.day, deltaM: m.deltaM, word: VALUE_CAUSES[m.cause] })),
    guests: tickInDay === null ? [] : walkers(park.walk, M, tickInDay / TICK_HZ, park.views.filter((v) => v.kind !== 'glass').flatMap((v) => v.cells.slice(0, 1))),
    sounds: events.length > 0 ? soundsFor(events) : [],
  }
}

/**
 * The other animals that got out on the report's day, a few words each: the report is the rules' one line
 * about the first (R68), and the console says these after it (the fourth stranger: day six's line named
 * only the first of its two escapes).
 */
export function alsoOut(report: DayReport | null, park: OpenPark): string[] {
  if (!report || (report.kind !== 'hurt' && report.kind !== 'caught')) return []
  const out = (park.operations?.events ?? []).filter((e) => e.day === report.day)
  const named = (pen: number) => {
    const p = park.pens.find((x) => x.id === pen)
    return p ? SPECIES[p.species].name.toLowerCase() : 'animal'
  }
  // The report's own line is about the first, or the one that hurt guests; every other one follows it.
  const lead = report.kind === 'hurt' ? out.find((e) => e.incident !== null) : out[0]
  return out.filter((e) => e !== lead).map((e) => DAY_LINES.alsoOut.replace('{species}', named(e.pen)))
}

/**
 * Where a loose animal stands, in cells: on the open cell beside its own fence nearest the gate the team
 * runs to, clear of viewing points and buildings that would hide it, so it is plainly out of its pen and
 * seen beside it (the fourth stranger: two animals out of neighbouring pens stood on one spot on the walk
 * between them, and neither was seen outside its fence).
 */
function outside(park: OpenPark, pen: OpenPark['pens'][number], gate: SiteCell): { x: number; y: number } {
  const taken = new Set<number>([...park.views.flatMap((v) => v.cells), ...park.stations, ...park.pens.flatMap(penCells), ...park.otherCenters.flatMap((c) => buildingCells('bunker', c))])
  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) {
    const corner = park[kind]
    if (corner !== null) for (const c of buildingCells(kind, corner)) taken.add(c)
  }
  const side = penSide(pen)
  const [px, py] = [cellX(pen.corner), cellY(pen.corner)]
  const g = { x: cellX(gate) + 0.5, y: cellY(gate) + 0.5 }
  let best: { x: number; y: number; d: number } | null = null
  for (let y = py - 1; y <= py + side; y++) {
    for (let x = px - 1; x <= px + side; x++) {
      const along = (x >= px && x < px + side) !== (y >= py && y < py + side)
      const cell = cellAt(x, y)
      // Along a side, not at a corner, where it is as near another pen as its own.
      if (!along || cell === null || taken.has(cell)) continue
      const d = exact.hypot2(x + 0.5 - g.x, y + 0.5 - g.y)
      if (best === null || d < best.d) best = { x: x + 0.5, y: y + 0.5, d }
    }
  }
  return best ?? g
}
