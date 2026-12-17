/**
 * Unit `ops`. The operations act (r46 to r56, R8, R9): console days at 30 Hz, alarms, teams,
 * stun or lethal, rebuilding between days, the test ride, and the bell.
 *
 * Before the first day `ops.day` is `firstDay - 1` (no day played yet) and the act waits between
 * days. A day's clock stops while an alarm waits for a dispatch (section 6: "the day pauses"),
 * and the day ends only once every breach on it is resolved. `ops.schedule` holds the breaches of
 * the day that have not yet sounded.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { Advance, GameEvent, GameInput, GameRefusal, OperationsAct, OperationsInput } from '../../contract/game.ts'
import type { MemberId, Seed, SiteCell, ViewId } from '../../contract/ids.ts'
import type { Alarm, ConsoleCommand, OperationsState, OpsSpeed, Team } from '../../contract/operations.ts'
import type { OpenPark, OperationsEvent, OperationsRecord, ParkState, Rounds, RiskRecord } from '../../contract/park.ts'
import { FUNDING } from '../data/economy.ts'
import { OPERATIONS, STUN } from '../data/operations.ts'
import { RISK } from '../data/risk.ts'
import { TICK_HZ } from '../data/scale.ts'
import { alarmId, tickOf } from '../ids.ts'
import { applyCommand, checkCommand } from '../park/commands.ts'
import { startTestRide, stepPenWalk } from '../park/penWalk.ts'
import { createRng } from '../rng.ts'
import { gateCell, hurtChance, incidentView, injuredMembers, routeSteps, stunMember, teamRoute } from '../ops/response.ts'
import { rollDay, TICKS_PER_DAY } from '../ops/schedule.ts'
import { ringBell } from './ipo.ts'

/** A team's progress counts as arrived within this much of the gate (float steps of 1/TICK_HZ). */
const ARRIVAL_SLACK = 1e-9

const EMPTY_RECORD: OperationsRecord = { events: [], testRideDay: null, bridgeRounds: 0 }

export const operationsRecord = (park: ParkState): OperationsRecord => park.operations ?? EMPTY_RECORD

/** Opens the park: day `firstDay` (1, or 7 after a bridge round) waits between days for `startDay`. */
export function startOperations(seed: Seed, park: OpenPark, risk: RiskRecord, firstDay: number): OperationsAct {
  const record = operationsRecord(park)
  return {
    version: 1,
    act: 'operations',
    seed,
    park: { ...park, operations: record },
    risk,
    walk: null,
    ops: {
      day: firstDay - 1,
      // r46, r59: six days, and three more after each bridge round.
      lastDay: OPERATIONS.days + record.bridgeRounds * FUNDING.bridgeDays,
      phase: { phase: 'betweenDays' },
      speed: 1,
      alarms: [],
      schedule: [],
      // r48 counts breaches over the whole of operations, bridge days included.
      consoleBreaches: record.events.length,
      replacing: [],
      testRide: null,
    },
  }
}

type Step = { readonly ok: true; readonly act: OperationsAct } | { readonly ok: false; readonly refusal: GameRefusal }

/**
 * One tick or one walk tick. A day runs OPERATIONS.secondsPerDay seconds at speed 1; its breaches
 * are rolled at its start (r47, r48). A resolved alarm appends an OperationsEvent to park.operations.
 * `ringBell` after the last day calls `ringBell` from unit `ratings`.
 */
export function advanceOperations(act: OperationsAct, input: OperationsInput): Advance {
  const events: GameEvent[] = []
  let current = act
  if (input.kind === 'walk') {
    if (current.walk === null) return { ok: false, state: act, refusal: { code: 'noWalk' } }
    const stepped = stepPenWalk(current.walk, current.park, input.input)
    events.push(...stepped.events)
    current = { ...current, walk: stepped.walk }
  } else if (input.input.command !== null) {
    const command = input.input.command
    if (command.kind === 'ringBell') {
      const refusal = bellRefusal(current)
      if (refusal) return { ok: false, state: act, refusal }
      const ipo = ringBell(current)
      return { ok: true, state: ipo, events: [{ kind: 'actChanged', from: 'operations', to: 'ipo' }] }
    }
    const step = applyConsole(current, command, events)
    if (!step.ok) return { ok: false, state: act, refusal: step.refusal }
    current = step.act
  }
  return { ok: true, state: runTick(current, events), events }
}

function bellRefusal(act: OperationsAct): GameRefusal | null {
  if (act.ops.phase.phase === 'day') return { code: 'dayRunning' }
  if (act.ops.day < act.ops.lastDay) return { code: 'daysLeft', days: act.ops.lastDay - act.ops.day }
  return null
}

const withOps = (act: OperationsAct, ops: Partial<OperationsState>): OperationsAct => ({ ...act, ops: { ...act.ops, ...ops } })

function applyConsole(act: OperationsAct, command: Exclude<ConsoleCommand, { kind: 'ringBell' }>, events: GameEvent[]): Step {
  switch (command.kind) {
    case 'setSpeed':
      return { ok: true, act: withOps(act, { speed: command.speed }) }
    case 'dispatch':
      return dispatch(act, command.alarm, command.station, command.rounds, events)
    case 'startDay':
      return startDay(act, events)
    case 'testRide':
      return chooseTestRide(act, command.deck, command.spotter)
    case 'rebuild':
      return rebuild(act, command.command, events)
  }
}

// ---------------------------------------------------------------- the console's commands

/** r49, r55: send a station's team with stun or lethal rounds. */
function dispatch(act: OperationsAct, id: Alarm['id'], station: SiteCell, rounds: Rounds, events: GameEvent[]): Step {
  const alarm = act.ops.alarms.find((a) => a.id === id)
  if (!alarm) return { ok: false, refusal: { code: 'noSuchAlarm', alarm: id } }
  if (alarm.state.phase !== 'loose') return { ok: false, refusal: { code: 'alreadyAnswered', alarm: id } }
  if (!act.park.stations.includes(station)) return { ok: false, refusal: { code: 'notAStation', cell: station } }
  const out = teamsOut(act.ops)
  if (out.some((t) => t.station === station)) return { ok: false, refusal: { code: 'stationBusy', station } }
  const route = teamRoute(act.park, station, alarm.pen) ?? [station, gateCell(act.park, alarm.pen)]
  const unavailable = [...injuredMembers(act.park), ...out.flatMap((t) => (t.member === null ? [] : [t.member]))]
  const team: Team = { station, rounds, member: stunMember(act.park, alarm.pen, rounds, unavailable), route, progressCells: 0 }
  events.push({ kind: 'dispatched', alarm: id, station, rounds })
  const alarms = act.ops.alarms.map((a) => (a.id === id ? { ...a, state: { phase: 'responding' as const, team } } : a))
  return { ok: true, act: withOps(act, { alarms }) }
}

const teamsOut = (ops: OperationsState): Team[] => ops.alarms.flatMap((a) => (a.state.phase === 'responding' ? [a.state.team] : []))

/** r46 to r48: the next day opens, its breaches rolled; the test ride starts if it is today (r43). */
function startDay(act: OperationsAct, events: GameEvent[]): Step {
  if (act.ops.phase.phase === 'day') return { ok: false, refusal: { code: 'dayRunning' } }
  if (act.ops.day >= act.ops.lastDay) return { ok: false, refusal: { code: 'noDaysLeft' } }
  const day = act.ops.day + 1
  // r52: yesterday's kills are replaced overnight, so every pen rolls today.
  const opsToday: OperationsState = { ...act.ops, day, replacing: [], alarms: [], phase: { phase: 'day', tickInDay: tickOf(0) } }
  const schedule = rollDay(act.seed, act.park, act.risk, opsToday, day)
  let next: OperationsAct = { ...act, ops: { ...opsToday, schedule } }
  events.push({ kind: 'dayStarted', day })
  const ride = act.ops.testRide
  if (ride !== null && ride.day === day) {
    // A rebuild may have taken the deck away since the ride was chosen; then the ride is off.
    const deckStands = act.park.views.some((v) => v.id === ride.deck && v.kind === 'deck')
    next = deckStands ? beginTestRide(next, ride.deck, ride.spotter, day, events) : withOps(next, { testRide: null })
  }
  return { ok: true, act: next }
}

/** r43, r44, r45: the ride is a risky act, recorded as it begins, naming its spotter. */
function beginTestRide(act: OperationsAct, deck: ViewId, spotter: MemberId, day: number, events: GameEvent[]): OperationsAct {
  const walk = startTestRide(act.park, deck, act.seed)
  const points = RISK.testRide.points
  events.push({ kind: 'riskTaken', points, member: spotter }, { kind: 'walkStarted', pen: walk.pen, purpose: 'testRide' })
  return {
    ...act,
    walk,
    risk: { acts: [...act.risk.acts, { kind: 'testRide', pen: null, member: spotter, points }] },
    park: { ...act.park, operations: { ...operationsRecord(act.park), testRideDay: day } },
  }
}

/** r43: between days, chosen for the next day, once per run. */
function chooseTestRide(act: OperationsAct, deck: ViewId, spotter: MemberId): Step {
  if (act.ops.phase.phase === 'day') return { ok: false, refusal: { code: 'notBetweenDays' } }
  if (testRideTaken(act)) return { ok: false, refusal: { code: 'testRideTaken' } }
  if (act.ops.day >= act.ops.lastDay) return { ok: false, refusal: { code: 'noDaysLeft' } }
  if (!act.park.views.some((v) => v.id === deck && v.kind === 'deck')) return { ok: false, refusal: { code: 'notADeck', view: deck } }
  if (!act.park.detail.some((m) => m.id === spotter)) return { ok: false, refusal: { code: 'noSuchMember', member: spotter } }
  return { ok: true, act: withOps(act, { testRide: { deck, spotter, day: act.ops.day + 1 } }) }
}

export const testRideTaken = (act: OperationsAct): boolean =>
  act.ops.testRide !== null || operationsRecord(act.park).testRideDay !== null || act.risk.acts.some((a) => a.kind === 'testRide')

/** r56: between days, any builder command at full price, through the builder's own checks. */
function rebuild(act: OperationsAct, command: BuilderCommand, events: GameEvent[]): Step {
  if (act.ops.phase.phase === 'day') return { ok: false, refusal: { code: 'notBetweenDays' } }
  const check = checkCommand(act.park, act.risk, command, 'betweenDays')
  if (!check.ok) return { ok: false, refusal: { code: 'rebuild', refusal: check.refusals[0] } }
  const applied = applyCommand(act.park, act.risk, command, 'betweenDays')
  if ('refusals' in applied) return { ok: false, refusal: { code: 'rebuild', refusal: applied.refusals[0] } }
  const park = asOpen(applied.park)
  if (typeof park === 'string') return { ok: false, refusal: { code: 'rebuild', refusal: { code: 'missing', what: park } } }
  events.push(...applied.events)
  return { ok: true, act: { ...act, park: { ...park, operations: operationsRecord(act.park) }, risk: applied.risk } }
}

/** The park still has every building, or the first one it lost. */
function asOpen(park: ParkState): OpenPark | 'visitorCenter' | 'lab' | 'bunker' | 'strongpoint' {
  const { visitorCenter, lab, bunker, strongpoint } = park
  if (visitorCenter === null) return 'visitorCenter'
  if (lab === null) return 'lab'
  if (bunker === null) return 'bunker'
  if (strongpoint === null) return 'strongpoint'
  return { ...park, visitorCenter, lab, bunker, strongpoint }
}

// ---------------------------------------------------------------- the clock

/** `speed` steps of the day at 1/TICK_HZ seconds each; speed 0 holds everything. */
function runTick(act: OperationsAct, events: GameEvent[]): OperationsAct {
  let current = act
  for (let i = 0; i < act.ops.speed && current.ops.phase.phase === 'day'; i++) current = substep(current, events)
  return current
}

function substep(act: OperationsAct, events: GameEvent[]): OperationsAct {
  if (act.ops.phase.phase !== 'day') return act
  let current = soundAlarms(act, act.ops.phase.tickInDay, events)
  current = walkTeams(current, events)
  const ops = current.ops
  if (ops.phase.phase !== 'day') return current
  // Section 6: the day pauses while a breach waits for a team.
  const waiting = ops.alarms.some((a) => a.state.phase === 'loose')
  const tickInDay = waiting ? ops.phase.tickInDay : tickOf(Math.min(TICKS_PER_DAY, ops.phase.tickInDay + 1))
  const open = ops.schedule.length > 0 || ops.alarms.some((a) => a.state.phase !== 'resolved')
  if (tickInDay >= TICKS_PER_DAY && !open) return endDay(current, events)
  return withOps(current, { phase: { phase: 'day', tickInDay } })
}

/** r48: breaches due by now sound, up to the fourth on the console; keepers catch the rest. */
function soundAlarms(act: OperationsAct, now: number, events: GameEvent[]): OperationsAct {
  const due = act.ops.schedule.filter((s) => s.tick <= now)
  if (due.length === 0) return act
  const alarms = [...act.ops.alarms]
  let consoleBreaches = act.ops.consoleBreaches
  const unresolved = alarms.filter((a) => a.state.phase !== 'resolved').length
  let nextId = operationsRecord(act.park).events.length + unresolved
  for (const breach of due) {
    if (consoleBreaches >= OPERATIONS.maxConsoleBreaches) {
      events.push({ kind: 'keepersCaught', pen: breach.pen })
      continue
    }
    const id = alarmId(nextId++)
    consoleBreaches++
    alarms.push({ id, pen: breach.pen, day: act.ops.day, startedTick: tickOf(now), state: { phase: 'loose' } })
    events.push({ kind: 'siren', alarm: id, pen: breach.pen })
  }
  return withOps(act, { alarms, consoleBreaches, schedule: act.ops.schedule.filter((s) => s.tick > now) })
}

/** r49: teams walk one cell a second, and resolve the breach at the gate. */
function walkTeams(act: OperationsAct, events: GameEvent[]): OperationsAct {
  let current = act
  for (const alarm of act.ops.alarms) {
    if (alarm.state.phase !== 'responding') continue
    const team = alarm.state.team
    const progressCells = team.progressCells + OPERATIONS.teamCellsPerSecond / TICK_HZ
    if (progressCells + ARRIVAL_SLACK >= routeSteps(team.route)) {
      current = resolve(current, alarm, team, events)
    } else {
      const moved: Alarm = { ...alarm, state: { phase: 'responding', team: { ...team, progressCells } } }
      current = withOps(current, { alarms: current.ops.alarms.map((a) => (a.id === alarm.id ? moved : a)) })
    }
  }
  return current
}

/** r50 to r55: guests hurt, the incident, the kill or the stun, and the member injured. */
function resolve(act: OperationsAct, alarm: Alarm, team: Team, events: GameEvent[]): OperationsAct {
  const { park, seed } = act
  const day = alarm.day
  const pathCells = routeSteps(team.route)
  const hurt = createRng(seed).fork(`ops:hurt:${day}:pen:${alarm.pen}`).next() < hurtChance(park, alarm.pen, pathCells, team.rounds)
  const incident = hurt ? incidentView(park, alarm.pen) : null
  const injured = team.member !== null && createRng(seed).fork(`ops:injury:${day}:pen:${alarm.pen}`).next() < STUN.injuryChance ? team.member : null
  events.push({ kind: 'arrived', alarm: alarm.id })
  if (incident !== null) events.push({ kind: 'guestsHurt', alarm: alarm.id, at: incident })
  if (injured !== null) events.push({ kind: 'memberInjured', member: injured })
  events.push({ kind: 'resolved', alarm: alarm.id, rounds: team.rounds })
  const record: OperationsEvent = { day, pen: alarm.pen, team: team.station, rounds: team.rounds, pathCells, incident, injured }
  const operations = operationsRecord(park)
  const resolved: Alarm = { ...alarm, state: { phase: 'resolved', guestsHurt: hurt } }
  return {
    ...act,
    park: { ...park, operations: { ...operations, events: [...operations.events, record] } },
    ops: {
      ...act.ops,
      alarms: act.ops.alarms.map((a) => (a.id === alarm.id ? resolved : a)),
      // r52: a lethal response kills the animal; its replacement arrives the next day.
      replacing: team.rounds === 'lethal' ? [...act.ops.replacing, alarm.pen] : act.ops.replacing,
    },
  }
}

function endDay(act: OperationsAct, events: GameEvent[]): OperationsAct {
  events.push({ kind: 'dayEnded', day: act.ops.day })
  if (act.walk !== null) events.push({ kind: 'walkEnded', pen: act.walk.pen })
  return { ...withOps(act, { phase: { phase: 'betweenDays' }, schedule: [] }), walk: null }
}

// ---------------------------------------------------------------- legal inputs

const tick = (command: ConsoleCommand | null): GameInput => ({ act: 'operations', input: { kind: 'tick', input: { command } } })
const walkTick = (input: FirstPersonInput): GameInput => ({ act: 'operations', input: { kind: 'walk', input } })

/** An idle tick is always legal during a day; between days `startDay` or `ringBell` is. */
export function legalOperationsInputs(act: OperationsAct): GameInput[] {
  const ops = act.ops
  if (ops.phase.phase === 'betweenDays') return [tick({ kind: ops.day < ops.lastDay ? 'startDay' : 'ringBell' })]
  const out: GameInput[] = []
  if (ops.speed === 0) out.push(tick({ kind: 'setSpeed', speed: 1 as OpsSpeed }))
  // Section 6: the day pauses while an alarm waits, so a dispatch must be on offer or the day never ends.
  const alarm = ops.alarms.find((a) => a.state.phase === 'loose')
  if (alarm) {
    const busy = new Set(teamsOut(ops).map((t) => t.station))
    const station = act.park.stations.find((s) => !busy.has(s))
    if (station !== undefined) for (const rounds of ['stun', 'lethal'] as const) out.push(tick({ kind: 'dispatch', alarm: alarm.id, station, rounds }))
  }
  out.push(tick(null))
  if (act.walk !== null) out.push(walkTick(IDLE_INPUT))
  return out
}
