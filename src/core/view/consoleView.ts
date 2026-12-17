/** Unit `park-screens`. The console's view model (R9): a small live map, alarms with their options, teams. */
import type { GameEvent, OperationsAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { Alarm } from '../../contract/operations.ts'
import type { ConsoleAlarmView, ConsoleView, EntityView } from '../../contract/view.ts'
import { CONSOLE_LINES } from '../data/advisor.ts'
import { FUNDING } from '../data/economy.ts'
import { OPERATIONS } from '../data/operations.ts'
import { RISK } from '../data/risk.ts'
import { CELL_WORLD_METRES, SITE, TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { cellX, cellY } from '../ids.ts'
import { atRisk, hurtChance, looseCell, teamRoute } from '../ops/response.ts'
import { penSide } from '../park/footprint.ts'
import { drill, gateReport, isBoltHole } from '../ratings/funding.ts'
import { consoleAdvice } from './advisor.ts'
import { walkers } from './guests.ts'
import { commandCenters, freeMember, openingGround, parkEntities, penPlans, soundsOf } from './builderView.ts'

const M = CELL_WORLD_METRES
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

export function consoleView(act: OperationsAct, events: readonly GameEvent[]): ConsoleView {
  const { park, risk, ops } = act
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
      // R70: a loose animal is outside its pen, at the gate where the team meets it.
      ...(alarm.state.phase === 'resolved' ? { x: cellX(pen.corner) + half, y: cellY(pen.corner) + half } : { x: cellX(looseCell(park, pen.id)) + 0.5, y: cellY(looseCell(park, pen.id)) + 0.5 }),
      phase: alarm.state.phase,
      secondsLoose: tickInDay === null ? 0 : Math.max(0, tickInDay - alarm.startedTick) / TICK_HZ,
      guestsHurt: alarm.state.phase === 'resolved' && alarm.state.guestsHurt,
      options,
      atRisk: atRisk(park, pen.id),
    }
  }
  const alarms = ops.alarms.flatMap((a) => alarmView(a) ?? [])

  const teams = ops.alarms.flatMap((a) => {
    if (a.state.phase !== 'responding') return []
    const { x, y } = alongRoute(a.state.team.route, a.state.team.progressCells)
    return [{ key: `team:${a.id}`, x, y, rounds: a.state.team.rounds }]
  })

  const stunned = new Set((park.operations?.events ?? []).filter((e) => e.rounds === 'stun').map((e) => Number(e.pen)))
  const entities: EntityView[] = [
    // An animal stunned in operations lies stunned in its pen on the console (the asset's `stunned` clip).
    ...parkEntities(park, risk, 'dim').map((e) => {
      const pen = /^pen:(\d+):animal$/.exec(e.key)?.[1]
      return pen !== undefined && stunned.has(Number(pen)) ? { ...e, clip: 'stunned' as const } : e
    }),
    ...alarms.filter((a) => a.phase !== 'resolved').map((a) => marker(`alarm:${a.alarm}`, 'marker.incident', a.x, a.y)),
    ...teams.map((t) => marker(t.key, 'marker.team', t.x, t.y)),
  ]

  const speciesOf = (pen: number) => {
    const p = park.pens.find((q) => q.id === pen)
    return p ? SPECIES[p.species].name : `pen ${pen}`
  }
  const log = (park.operations?.events ?? []).map((e) => {
    const parts = [`Day ${e.day}: ${speciesOf(e.pen)} out, ${e.rounds} team from (${cellX(e.team)}, ${cellY(e.team)}), ${e.pathCells} cells`]
    if (e.incident !== null) parts.push('guests hurt')
    // R37: the first half names no member of the detail.
    if (e.injured !== null) parts.push('a guard injured')
    return parts.join(', ')
  })

  const gate = gateReport(park, risk, 'ipo')
  const spotter = ops.testRide?.spotter ?? freeMember(park, risk)
  const taken = ops.testRide !== null || park.operations?.testRideDay != null || risk.acts.some((a) => a.kind === 'testRide')
  const rodeOn = park.operations?.testRideDay ?? null
  const rideStatus =
    ops.testRide !== null ? CONSOLE_LINES.rideBooked.replace('{day}', String(ops.testRide.day))
    : rodeOn !== null ? CONSOLE_LINES.rideDone.replace('{day}', String(rodeOn)).replace('{n}', String(Math.round(FUNDING.testRideValuationShare * 100)))
    : null
  const drilled = drill(park, risk)
  const lastDayDone = betweenDays && ops.day >= ops.lastDay

  return {
    site: { width: SITE.width, height: SITE.height, terrain: park.terrain },
    entities,
    pens: penPlans(park, risk),
    opening: openingGround(park),
    commandCenters: commandCenters(park),
    day: ops.day,
    lastDay: ops.lastDay,
    dayProgress: tickInDay === null ? null : Math.min(1, tickInDay / TICKS_PER_DAY),
    speed: ops.speed,
    alarms,
    teams,
    valuationM: gate.valuationM,
    gate,
    log,
    canRebuild: betweenDays,
    canStartDay: betweenDays && !lastDayDone,
    canRingBell: lastDayDone,
    testRide: {
      decks: park.views.filter((v) => v.kind === 'deck').map((v) => v.id),
      warning: RISK.testRide.warning,
      spotter,
      taken,
      status: rideStatus,
    },
    drill: { cells: drilled.cells, lossPercent: drilled.lossShare * 100, boltHole: isBoltHole(park) },
    advice: consoleAdvice(act),
    dayReport: betweenDays ? (ops.report ?? null) : null,
    guests: tickInDay === null ? [] : walkers(park.walk, M, tickInDay / TICK_HZ),
    sounds: soundsOf(events),
  }
}
