/** Unit `park-screens`. The console's view model (R9): a small live map, alarms with their options, teams. */
import { opsDaysAhead, type DaysAhead } from '../ops/weekRisk.ts'
import type { GameEvent, OperationsAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { Alarm, DayReport, Team } from '../../contract/operations.ts'
import type { ConsoleAlarmView, ConsoleLogLine, ConsoleTeamView, ConsoleView, EntityView, PenPlan } from '../../contract/view.ts'
import type { OpenPark, RiskRecord } from '../../contract/park.ts'
import { staffOf, stationStaff } from './staff.ts'
import { DAY_LINES } from '../data/advisor.ts'
import { OPERATIONS } from '../data/operations.ts'
import { CELL_WORLD_METRES, SITE, TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../ids.ts'
import { atRisk, gateCell, hurtChance, injuryChance, looseCell, stationMember, teamRoute } from '../ops/response.ts'
import { networkRoute } from '../park/facts.ts'
import { buildingCells, cashOf, penCells, penSide } from '../park/footprint.ts'
import { drill, gateReport, isBoltHole, seriesBToSpend, sirenCostsM, weekMoves } from '../ratings/funding.ts'
import { SERIES_B_MOMENT } from '../data/advisor.ts'
import { VALUE_CAUSES } from '../data/economy.ts'
import { consoleAdvice } from './advisor.ts'
import { walkers } from './guests.ts'
import { commandCenters, meadowOf, openingGround, parkEntities, penPlans, soundsOf } from './builderView.ts'

const M = CELL_WORLD_METRES

/** R93: Series B while it waits to be spent: what the board paid and what it is for. */
function seriesBMoment(act: OperationsAct): ConsoleView['seriesB'] {
  if (!seriesBToSpend(act)) return null
  const amountM = act.park.rounds.find((r) => r.kind === 'seriesB')?.amountM ?? 0
  const line = SERIES_B_MOMENT.line.replace('{amount}', `$${Math.round(amountM)}M`).replace('{next}', String(act.ops.day + 1))
  return { amountM, title: SERIES_B_MOMENT.title, line }
}
const TICKS_PER_DAY = OPERATIONS.secondsPerDay * TICK_HZ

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
    const out = outside(park, pen, looseCell(park, pen.id))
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
      ...(alarm.state.phase === 'resolved' ? { x: cellX(pen.corner) + half, y: cellY(pen.corner) + half } : out),
      phase: alarm.state.phase,
      secondsLoose: tickInDay === null ? 0 : Math.max(0, tickInDay - alarm.startedTick) / TICK_HZ,
      guestsHurt: alarm.state.phase === 'resolved' && alarm.state.guestsHurt,
      out,
      team: sentTeam(alarm),
      injured: alarm.state.phase === 'resolved' ? (endOf(alarm)?.injured ?? null) !== null : null,
      options,
      atRisk: atRisk(park, pen.id),
      costs: alarm.state.phase === 'loose' ? { ...sirenCostsM(park, risk, pen.id), injuryChance: injuryChance(park, pen.id) } : null,
    }
  }
  /** The operations record of a resolved alarm: the same day's and pen's, in the order they resolved. */
  const endOf = (alarm: Alarm) => {
    const same = ops.alarms.filter((a) => a.day === alarm.day && a.pen === alarm.pen && a.state.phase === 'resolved')
    const records = (park.operations?.events ?? []).filter((e) => e.day === alarm.day && e.pen === alarm.pen)
    return records[records.length - same.length + same.indexOf(alarm)] ?? null
  }
  /** The team as the day draws it, from dispatch through resolution (a resolved alarm's from its record). */
  const sentTeam = (alarm: Alarm): ConsoleTeamView | null => {
    if (alarm.state.phase === 'responding') return teamView(alarm, alarm.state.team)
    const end = alarm.state.phase === 'resolved' ? endOf(alarm) : null
    const route = end ? teamRoute(park, end.team, alarm.pen) : null
    if (!end || !route) return null
    const member = end.rounds !== 'stun' ? null : (end.injured ?? stationMember(park, end.team))
    return teamView(alarm, { station: end.team, rounds: end.rounds, member, route, progressCells: Math.max(0, route.length - 1) })
  }
  const teamView = (alarm: Alarm, team: Team): ConsoleTeamView => {
    // The whole route before the seat's head start (R39), which the rules keep only trimmed.
    const whole = networkRoute(park, [team.station], [gateCell(park, alarm.pen)])
    const full = whole && whole[whole.length - team.route.length] === team.route[0] ? whole : [team.station, ...team.route.filter((c) => c !== team.station)]
    const cells = full.length - team.route.length
    const seat = made.commandCenters.find((c) => c.occupied)
    return {
      station: team.station,
      route: full.map((c) => cellCentreWorld(c, M)),
      progress: Math.min(team.progressCells, Math.max(0, team.route.length - 1)),
      early: cells > 0 && seat ? { center: { x: seat.x, z: seat.z }, cells } : null,
      rounds: team.rounds,
      member: team.member === null ? null : Number(team.member),
    }
  }
  const alarms = ops.alarms.flatMap((a) => alarmView(a) ?? [])

  const out = new Set(alarms.filter((a) => a.phase === 'loose' || a.phase === 'responding').map((a) => Number(a.pen)))
  const killed = new Set(ops.replacing.map(Number))
  const stunned = new Set((park.operations?.events ?? []).filter((e) => e.rounds === 'stun').map((e) => Number(e.pen)))
  const entities: EntityView[] = [
    // An animal stunned in operations lies stunned in its pen on the console (the asset's `stunned` clip).
    // R70: a loose animal is not in its pen: the day's siren draws it outside its fence (its alarm's `out`),
    // and r52's kill leaves its pen empty until the next day.
    ...made.entities.flatMap((e) => {
      const pen = /^pen:(\d+):animal$/.exec(e.key)?.[1]
      if (pen === undefined) return [e]
      if (killed.has(Number(pen)) || out.has(Number(pen))) return []
      return [stunned.has(Number(pen)) ? { ...e, clip: 'stunned' as const } : e]
    }),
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
    guestWalk: park.walk.length < 2 ? [] : [...park.walk, park.walk[0]!].map((c) => cellCentreWorld(c, M)),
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
    sounds: soundsOf(events),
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
      const d = Math.hypot(x + 0.5 - g.x, y + 0.5 - g.y)
      if (best === null || d < best.d) best = { x: x + 0.5, y: y + 0.5, d }
    }
  }
  return best ? { x: best.x, y: best.y } : g
}
