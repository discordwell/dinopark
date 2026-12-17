/**
 * Unit `ops`: small breaches (r47, table 3.4), the team and guests hurt (r49, r50), standing
 * orders (R9) and the operations act through six days to the IPO bell (r46, r48, r57 to r59).
 * Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { Advance, GameEvent, GameState, OperationsAct, OperationsInput } from '../../contract/game.ts'
import type { ConsoleCommand, StandingOrders } from '../../contract/operations.ts'
import type { OpenPark } from '../../contract/park.ts'
import { FUNDING } from '../data/economy.ts'
import { HURT, OPERATIONS, SMALL_BREACH, STUN } from '../data/operations.ts'
import { TICK_HZ } from '../data/scale.ts'
import { advanceGame } from '../game.ts'
import { alarmId, memberId, penId, seedOf, tickOf, viewId } from '../ids.ts'
import { allPenFacts } from '../park/facts.ts'
import { pending } from '../../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceOperations, legalOperationsInputs, startOperations } from '../acts/operations.ts'
import { breachPoints } from './chance.ts'
import { ordersToCommand } from './orders.ts'
import { hurtChance, incidentView, nearStrongpoint, stunMember, teamRoute } from './response.ts'
import { rollDay, TICKS_PER_DAY } from './schedule.ts'

const LIVE = true
const test = pending('ops', LIVE)
/** The bell calls unit `ratings` (ipoValuation, gateReport): switch on when that unit lands. ipo.test.ts covers the bell with stand-ins. */
const LIVE_WITH_RATINGS = false
const testWithRatings = pending('ops', LIVE_WITH_RATINGS)

const thrill = buildPark(PLANS.THRILL_SEEKER)
const thrillRisk = riskOf(PLANS.THRILL_SEEKER)
const opening: OpenPark = { ...thrill, operations: null, ipo: null }

describe('small breaches (r47, table 3.4)', () => {
  test('the stegosaurus: wire fence, strength 2, a deck, inspected: 13 points', () => {
    // 3 x (2 - 1 + 2) = 9, +4 for its feeding deck; the inspection found any defect.
    expect(breachPoints(thrill, thrillRisk, penId(0)).points).toBe(13)
  })

  test('the dilophosaurus: electric, strength 1, hungry, inspected: 7 points', () => {
    // 3 x (1 - 2 + 2) = 3, +4 hungry (section 9 has it hungry).
    expect(breachPoints(thrill, thrillRisk, penId(1)).points).toBe(7)
  })

  test('the factors sum to the points, and no pen falls below the floor', () => {
    for (const plan of Object.values(PLANS)) {
      const park = buildPark(plan)
      const risk = riskOf(plan)
      for (const pen of park.pens) {
        const { points, factors } = breachPoints(park, risk, pen.id)
        expect(points).toBeGreaterThanOrEqual(SMALL_BREACH.floor)
        const sum = factors.filter((f) => f.op === 'plus').reduce((s, f) => s + f.value, 0)
        expect(points).toBe(Math.max(SMALL_BREACH.floor, sum))
      }
    }
  })

  test('an uninspected pen with a defect breaches 6 points more (r17)', () => {
    const facts = allPenFacts(thrill, { acts: [] })
    for (const pen of thrill.pens) {
      const blind = breachPoints(thrill, { acts: [] }, pen.id).points
      const seen = breachPoints(thrill, thrillRisk, pen.id).points
      expect(blind - seen).toBe(facts.get(pen.id)?.defect ? SMALL_BREACH.defect : 0)
    }
  })
})

describe('the response (r49, r50)', () => {
  test('stun is half as much again as lethal; the first 3 cells are free; never over 70%', () => {
    expect(hurtChance(opening, penId(0), 3, 'lethal')).toBe(0)
    const lethal = hurtChance(opening, penId(0), 6, 'lethal')
    expect(hurtChance(opening, penId(0), 6, 'stun')).toBeCloseTo(lethal * 1.5, 10)
    expect(hurtChance(opening, penId(0), 200, 'stun')).toBeLessThanOrEqual(0.7)
  })

  test('the team walks from its station to the pen along walk and roads', () => {
    const route = teamRoute(opening, cell(14, 10), penId(1))
    expect(route).not.toBeNull()
    expect(route?.[0]).toBe(cell(14, 10))
    expect(route?.at(-1)).toBe(allPenFacts(thrill, thrillRisk).get(penId(1))?.gate)
  })
})

describe('the operations act', () => {
  testWithRatings('standing orders play six days to the IPO bell, with at least two breaches (r46, r48)', () => {
    const orders = { rounds: 'stunUnlessStrength3', station: 'nearest', rebuild: [], testRide: null } as const
    let state: GameState = startOperations(seedOf(5), opening, thrillRisk, 1)
    const budget = OPERATIONS.days * OPERATIONS.secondsPerDay * 30 * 2 + 1000
    let steps = 0
    while (state.act === 'operations' && steps < budget) {
      const command = ordersToCommand(state, orders)
      const next: Advance = advanceGame(state, { act: 'operations', input: { kind: 'tick', input: { command } } })
      if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
      state = next.state
      steps++
    }
    expect(state.act).toBe('ipo')
    if (state.act !== 'ipo') return
    expect(state.park.operations.events.length).toBeGreaterThanOrEqual(OPERATIONS.minBreaches)
    expect(state.valuation.totalM).toBeGreaterThan(0)
  })
})

// ---------------------------------------------------------------- the unit's own rules, on hand-built states

const orders: StandingOrders = { rounds: 'stunUnlessStrength3', station: 'nearest', rebuild: [], testRide: null }

const tickInput = (command: ConsoleCommand | null): OperationsInput => ({ kind: 'tick', input: { command } })

function step(act: OperationsAct, command: ConsoleCommand | null): { act: OperationsAct; events: readonly GameEvent[] } {
  const next = advanceOperations(act, tickInput(command))
  if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
  if (next.state.act !== 'operations') throw new Error(`left operations for ${next.state.act}`)
  return { act: next.state, events: next.events }
}

/** Plays under standing orders until the bell is the only thing left, collecting every event. */
function playToBell(seed: number, park: OpenPark = opening): { act: OperationsAct; events: GameEvent[]; ticks: number } {
  let act = startOperations(seedOf(seed), park, thrillRisk, 1)
  const events: GameEvent[] = []
  let ticks = 0
  for (;;) {
    const command = ordersToCommand(act, orders)
    if (command?.kind === 'ringBell') return { act, events, ticks }
    const next = step(act, command)
    act = next.act
    events.push(...next.events)
    if (++ticks > 20000) throw new Error('operations did not reach the bell')
  }
}

/** A day already running with the given schedule, at speed 1. */
function dayWith(schedule: readonly { tick: number; pen: number }[], consoleBreaches = 0): OperationsAct {
  const act = startOperations(seedOf(3), opening, thrillRisk, 1)
  return {
    ...act,
    ops: {
      ...act.ops,
      day: 1,
      consoleBreaches,
      phase: { phase: 'day', tickInDay: tickOf(0) },
      schedule: schedule.map((s) => ({ tick: tickOf(s.tick), pen: penId(s.pen) })),
    },
  }
}

describe('a day on the console (r46, r48, r49)', () => {
  test('r46: six days of 30 seconds at 30 Hz, waiting between days, then the bell', () => {
    const { act, events, ticks } = playToBell(5)
    expect(act.ops.day).toBe(OPERATIONS.days)
    expect(act.ops.phase.phase).toBe('betweenDays')
    expect(events.filter((e) => e.kind === 'dayStarted').map((e) => (e.kind === 'dayStarted' ? e.day : 0))).toEqual([1, 2, 3, 4, 5, 6])
    expect(ticks).toBeGreaterThanOrEqual(OPERATIONS.days * TICKS_PER_DAY)
    expect(legalOperationsInputs(act)).toEqual([{ act: 'operations', input: tickInput({ kind: 'ringBell' }) }])
  })

  test('r48: every seed reaches at least two console breaches and at most four', () => {
    for (let seed = 0; seed < 25; seed++) {
      const events = playToBell(seed).act.park.operations?.events ?? []
      expect(events.length).toBeGreaterThanOrEqual(OPERATIONS.minBreaches)
      expect(events.length).toBeLessThanOrEqual(OPERATIONS.maxConsoleBreaches)
    }
  })

  test('r47, r48: the same seed rolls the same days; day 6 forces the likeliest pens', () => {
    const before = startOperations(seedOf(9), opening, thrillRisk, 1).ops
    expect(rollDay(seedOf(9), opening, thrillRisk, before, 3)).toEqual(rollDay(seedOf(9), opening, thrillRisk, before, 3))
    for (let seed = 0; seed < 40; seed++) {
      const day6 = rollDay(seedOf(seed), opening, thrillRisk, before, OPERATIONS.days)
      expect(day6.length).toBeGreaterThanOrEqual(OPERATIONS.minBreaches)
      for (const b of day6) expect(b.tick).toBeLessThan(TICKS_PER_DAY)
    }
    // With two breaches already, day 6 forces nothing: some seed then rolls fewer than two.
    const done = { ...before, consoleBreaches: OPERATIONS.minBreaches }
    const counts = Array.from({ length: 40 }, (_, seed) => rollDay(seedOf(seed), opening, thrillRisk, done, OPERATIONS.days).length)
    expect(Math.min(...counts)).toBeLessThan(OPERATIONS.minBreaches)
  })

  test('r48: after the fourth console breach, keepers catch the rest', () => {
    const { events, act } = step(dayWith([{ tick: 0, pen: 0 }, { tick: 0, pen: 1 }], OPERATIONS.maxConsoleBreaches - 1), null)
    expect(events.filter((e) => e.kind === 'siren')).toHaveLength(1)
    expect(events).toContainEqual({ kind: 'keepersCaught', pen: penId(1) })
    expect(act.ops.consoleBreaches).toBe(OPERATIONS.maxConsoleBreaches)
  })

  test('the day pauses while a breach waits for a team (section 6)', () => {
    let act = step(dayWith([{ tick: 0, pen: 0 }]), null).act
    for (let i = 0; i < 10; i++) act = step(act, null).act
    expect(act.ops.phase).toEqual({ phase: 'day', tickInDay: 0 })
    expect(act.ops.alarms[0]?.state.phase).toBe('loose')
  })

  test('speed 2 runs the day twice as fast; speed 0 holds it', () => {
    let fast = step(dayWith([]), { kind: 'setSpeed', speed: 2 }).act
    fast = step(fast, null).act
    expect(fast.ops.phase).toEqual({ phase: 'day', tickInDay: 4 })
    const held = step(step(dayWith([]), { kind: 'setSpeed', speed: 0 }).act, null).act
    expect(held.ops.phase).toEqual({ phase: 'day', tickInDay: 0 })
    expect(legalOperationsInputs(held)[0]).toEqual({ act: 'operations', input: tickInput({ kind: 'setSpeed', speed: 1 }) })
  })

  test('r49: the team walks one cell a second, then the breach is resolved and recorded', () => {
    const station = cell(9, 8)
    const route = teamRoute(opening, station, penId(1)) ?? []
    let act = step(dayWith([{ tick: 0, pen: 1 }]), null).act
    const alarm = act.ops.alarms[0]
    if (!alarm) throw new Error('no alarm')
    act = step(act, { kind: 'dispatch', alarm: alarm.id, station, rounds: 'lethal' }).act
    let ticks = 1
    while (act.ops.alarms[0]?.state.phase === 'responding') {
      act = step(act, null).act
      ticks++
    }
    expect(ticks).toBe((route.length - 1) * TICK_HZ)
    expect(act.park.operations?.events).toHaveLength(1)
    expect(act.park.operations?.events[0]).toMatchObject({ day: 1, pen: penId(1), team: station, rounds: 'lethal', pathCells: route.length - 1, injured: null })
    expect(act.ops.replacing).toEqual([penId(1)])
  })

  test('r49: dispatch refusals', () => {
    let act = step(dayWith([{ tick: 0, pen: 0 }, { tick: 0, pen: 1 }]), null).act
    const [a, b] = act.ops.alarms
    if (!a || !b) throw new Error('no alarms')
    const refuse = (command: ConsoleCommand) => {
      const next = advanceOperations(act, tickInput(command))
      return next.ok ? null : next.refusal
    }
    expect(refuse({ kind: 'dispatch', alarm: alarmId(99), station: cell(9, 8), rounds: 'stun' })).toEqual({ code: 'noSuchAlarm', alarm: 99 })
    expect(refuse({ kind: 'dispatch', alarm: a.id, station: cell(0, 0), rounds: 'stun' })).toEqual({ code: 'notAStation', cell: cell(0, 0) })
    act = step(act, { kind: 'dispatch', alarm: a.id, station: cell(14, 10), rounds: 'stun' }).act
    expect(refuse({ kind: 'dispatch', alarm: a.id, station: cell(9, 8), rounds: 'stun' })).toEqual({ code: 'alreadyAnswered', alarm: a.id })
    expect(refuse({ kind: 'dispatch', alarm: b.id, station: cell(14, 10), rounds: 'stun' })).toEqual({ code: 'stationBusy', station: cell(14, 10) })
    expect(refuse({ kind: 'startDay' })).toEqual({ code: 'dayRunning' })
    expect(refuse({ kind: 'ringBell' })).toEqual({ code: 'dayRunning' })
    expect(refuse({ kind: 'testRide', deck: viewId(0), spotter: memberId(5) })).toEqual({ code: 'notBetweenDays' })
  })

  test('r52, r53: a kill waits for its replacement until the next day; a stun goes home', () => {
    const killed = { ...startOperations(seedOf(1), opening, thrillRisk, 1).ops, replacing: [penId(2)] }
    expect(rollDay(seedOf(1), opening, thrillRisk, killed, 6).some((b) => b.pen === penId(2))).toBe(false)
    const { act } = playToBell(2)
    const lethal = act.park.operations?.events.filter((e) => e.rounds === 'lethal') ?? []
    expect(lethal.length).toBeGreaterThan(0)
    for (const e of lethal) expect(e.pen).toBe(penId(2))
  })
})

describe('guests hurt and members (r50, r51, r55)', () => {
  test('r50: 6% a cell beyond the third', () => {
    // The stegosaurus pen is more than 10 cells from the strongpoint: no halving.
    expect(nearStrongpoint(opening, penId(0))).toBe(false)
    expect(hurtChance(opening, penId(0), 4, 'lethal')).toBeCloseTo(HURT.perPathCellPercent / 100, 10)
    expect(hurtChance(opening, penId(0), 9, 'lethal')).toBeCloseTo((6 * HURT.perPathCellPercent) / 100, 10)
    expect(hurtChance(opening, penId(0), 200, 'lethal')).toBeCloseTo(HURT.maxPercent / 100, 10)
  })

  test('r50, r41: halved within 10 cells of the strongpoint, after the 70% cap', () => {
    expect(nearStrongpoint(opening, penId(2))).toBe(true)
    expect(hurtChance(opening, penId(2), 9, 'stun')).toBeCloseTo(hurtChance(opening, penId(0), 9, 'stun') * HURT.strongpointMultiplier, 10)
    expect(hurtChance(opening, penId(2), 200, 'stun')).toBeCloseTo((HURT.maxPercent * HURT.strongpointMultiplier) / 100, 10)
  })

  test('r51: the incident is at the first viewing point on the walk that faces the pen', () => {
    // Section 9: the dilophosaurus's incident is at its first platform on the walk, (15, 12).
    expect(incidentView(thrill, penId(1))).toBe(viewId(2))
    expect(incidentView(thrill, penId(2))).toBe(viewId(4))
  })

  test('r55: a strength-3 stun takes the first uninjured member after the first', () => {
    expect(stunMember(thrill, penId(2), 'stun', [])).toBe(memberId(1))
    expect(stunMember(thrill, penId(2), 'stun', [memberId(1)])).toBe(memberId(2))
    expect(stunMember(thrill, penId(2), 'lethal', [])).toBeNull()
    expect(stunMember(thrill, penId(0), 'stun', [])).toBeNull()
  })

  test('r50, r55: across many seeds, long paths hurt guests and strength-3 stuns injure about 30%', () => {
    // A park whose only station is far from the T. rex: a long walk, and a stun on strength 3.
    const far: OpenPark = { ...opening, stations: [cell(9, 8)] }
    const stunAll: StandingOrders = { ...orders, rounds: 'stun' }
    let stuns = 0
    let injuries = 0
    let hurt = 0
    let alarms = 0
    for (let seed = 0; seed < 300; seed++) {
      let act = dayWith([{ tick: 0, pen: 2 }])
      act = { ...act, seed: seedOf(seed), park: far }
      while (act.ops.phase.phase === 'day') act = step(act, ordersToCommand(act, stunAll)).act
      for (const e of act.park.operations?.events ?? []) {
        alarms++
        stuns++
        if (e.injured !== null) injuries++
        if (e.incident !== null) hurt++
      }
    }
    expect(alarms).toBe(300)
    const steps = (teamRoute(far, cell(9, 8), penId(2))?.length ?? 0) - 1
    const expected = hurtChance(far, penId(2), steps, 'stun')
    expect(expected).toBeGreaterThan(0)
    expect(hurt / alarms).toBeGreaterThan(expected - 0.08)
    expect(hurt / alarms).toBeLessThan(expected + 0.08)
    expect(injuries / stuns).toBeGreaterThan(STUN.injuryChance - 0.08)
    expect(injuries / stuns).toBeLessThan(STUN.injuryChance + 0.08)
  })
})

describe('between days', () => {
  test('r43: the test ride is chosen between days, on a deck, once', () => {
    const act = startOperations(seedOf(1), opening, thrillRisk, 1)
    const refuse = (a: OperationsAct, command: ConsoleCommand) => {
      const next = advanceOperations(a, tickInput(command))
      return next.ok ? null : next.refusal
    }
    // The fixture's risk record already holds the ride (section 9).
    expect(refuse(act, { kind: 'testRide', deck: viewId(0), spotter: memberId(5) })).toEqual({ code: 'testRideTaken' })
    const fresh = startOperations(seedOf(1), opening, { acts: [] }, 1)
    expect(refuse(fresh, { kind: 'testRide', deck: viewId(1), spotter: memberId(5) })).toEqual({ code: 'notADeck', view: viewId(1) })
    expect(refuse(fresh, { kind: 'testRide', deck: viewId(0), spotter: memberId(9) })).toEqual({ code: 'noSuchMember', member: memberId(9) })
    const chosen = step(fresh, { kind: 'testRide', deck: viewId(0), spotter: memberId(5) }).act
    expect(chosen.ops.testRide).toEqual({ deck: viewId(0), spotter: memberId(5), day: 1 })
    expect(refuse(chosen, { kind: 'testRide', deck: viewId(5), spotter: memberId(5) })).toEqual({ code: 'testRideTaken' })
  })

  test('the bell waits for the last day; startDay stops there', () => {
    const act = startOperations(seedOf(1), opening, thrillRisk, 1)
    expect(advanceOperations(act, tickInput({ kind: 'ringBell' }))).toMatchObject({ ok: false, refusal: { code: 'daysLeft', days: 6 } })
    const last = { ...act, ops: { ...act.ops, day: act.ops.lastDay } }
    expect(advanceOperations(last, tickInput({ kind: 'startDay' }))).toMatchObject({ ok: false, refusal: { code: 'noDaysLeft' } })
  })

  test('a walk tick with no test ride running is refused', () => {
    const act = startOperations(seedOf(1), opening, thrillRisk, 1)
    expect(advanceOperations(act, { kind: 'walk', input: IDLE_INPUT })).toMatchObject({ ok: false, refusal: { code: 'noWalk' } })
  })

  test('r59: after a bridge round operations runs days 7 to 9 and keeps counting breaches', () => {
    const bridged: OpenPark = { ...opening, operations: { events: thrill.operations.events, testRideDay: null, bridgeRounds: 1 } }
    const act = startOperations(seedOf(1), bridged, thrillRisk, OPERATIONS.days + 1)
    expect(act.ops.day).toBe(OPERATIONS.days)
    expect(act.ops.lastDay).toBe(OPERATIONS.days + FUNDING.bridgeDays)
    expect(act.ops.consoleBreaches).toBe(thrill.operations.events.length)
  })

  test('JSON round trip of a running day', () => {
    const act = step(dayWith([{ tick: 0, pen: 1 }]), null).act
    expect(JSON.parse(JSON.stringify(act))).toEqual(act)
  })
})

describe('determinism', () => {
  test('the same seed plays the same week; another seed plays another', () => {
    const a = playToBell(11)
    expect(playToBell(11)).toEqual(a)
    const weeks = new Set(Array.from({ length: 6 }, (_, s) => JSON.stringify(playToBell(s).act.park.operations)))
    expect(weeks.size).toBeGreaterThan(1)
  })
})
