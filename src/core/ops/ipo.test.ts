/**
 * Unit `ops`: the bell, the bridge round and the sale (r57 to r60), the test ride (r43) and the
 * rebuild (r56), with the other units' functions replaced by stand-ins so these tests do not wait
 * for them. ops.test.ts plays the same act against the real units.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { Advance, GameEvent, OperationsAct, PenWalk } from '../../contract/game.ts'
import type { ConsoleCommand } from '../../contract/operations.ts'
import type { OpenPark } from '../../contract/park.ts'
import type { GateReport, IpoValuation } from '../../contract/ratings.ts'
import { advanceIpo, ringBell } from '../acts/ipo.ts'
import { advanceOperations, startOperations } from '../acts/operations.ts'
import { FUNDING } from '../data/economy.ts'
import { OPERATIONS } from '../data/operations.ts'
import { RISK } from '../data/risk.ts'
import { cellAt, memberId, penId, seedOf, tickOf, viewId } from '../ids.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'

const stand = vi.hoisted(() => ({ totalM: 700, checked: [] as string[] }))

vi.mock('../ratings/funding.ts', () => ({
  ipoValuation: (): IpoValuation => ({
    ratingM: stand.totalM,
    incidentsM: 0,
    killsM: 0,
    afterOperationsM: stand.totalM,
    drillCells: 5,
    drillLossM: 0,
    testRideM: 0,
    totalM: stand.totalM,
    lines: [],
  }),
  gateReport: (): GateReport => {
    const gap = { lever: 'fear', worthM: 1, sentence: 'stand-in' } as const
    return { gate: 'ipo', targetM: 600, valuationM: stand.totalM, reached: stand.totalM >= 600, gaps: [gap, gap] }
  },
}))
vi.mock('../../level/generate.ts', () => ({ generateBreachLevel: () => ({ standIn: 'level' }) }))
vi.mock('../breach/start.ts', () => ({ startBreach: () => ({ standIn: 'breach' }) }))
vi.mock('../park/penWalk.ts', () => ({
  startTestRide: (_park: unknown, deck: number): PenWalk =>
    ({ pen: deck === 0 ? 0 : 2, purpose: 'testRide', tick: 0, player: {}, animal: { at: { x: 0, z: 0 }, facing: 0, moving: false }, gate: { x: 0, z: 0 }, sweetSpot: { at: { x: 0, z: 0 }, found: false }, defect: null }) as unknown as PenWalk,
  stepPenWalk: (walk: PenWalk) => ({ walk: { ...walk, tick: walk.tick + 1 }, events: [], done: false }),
}))
vi.mock('../park/commands.ts', () => ({
  checkCommand: (_park: unknown, _risk: unknown, command: BuilderCommand, round: string) => {
    stand.checked.push(`${command.kind}:${round}`)
    return command.kind === 'setTier' ? { ok: true, costM: 1, riskPoints: 0 } : { ok: false, refusals: [{ code: 'notNow', command: command.kind, round }] }
  },
  applyCommand: (park: OpenPark, risk: unknown, command: BuilderCommand) => {
    if (command.kind !== 'setTier') throw new Error('stand-in applies setTier only')
    return { park: { ...park, spentM: park.spentM + 1, pens: park.pens.map((p) => (p.id === command.pen ? { ...p, tier: command.tier } : p)) }, risk, events: [{ kind: 'placed', command: 'setTier', costM: 1 }] }
  },
}))

const plan = PLANS.THRILL_SEEKER
const opening: OpenPark = { ...buildPark(plan), operations: null, ipo: null }
const freshRisk = { acts: [] }

const tick = (command: ConsoleCommand | null) => ({ kind: 'tick', input: { command } }) as const

function ok(next: Advance): { state: Advance['state']; events: readonly GameEvent[] } {
  if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
  return next
}

/** The act after its last day, ready for the bell. */
function atBell(park: OpenPark = opening): OperationsAct {
  const act = startOperations(seedOf(4), park, riskOf(plan), 1)
  return { ...act, ops: { ...act.ops, day: act.ops.lastDay } }
}

beforeEach(() => {
  stand.totalM = 700
  stand.checked = []
})

describe('the bell (r58 to r60)', () => {
  it('r59, r60: past the gate the park goes public; the contain line needs $850M', () => {
    const next = ok(advanceOperations(atBell(), tick({ kind: 'ringBell' })))
    expect(next.events).toEqual([{ kind: 'actChanged', from: 'operations', to: 'ipo' }])
    if (next.state.act !== 'ipo') throw new Error('not the IPO')
    expect(next.state.outcome).toBe('public')
    expect(next.state.park.ipo).toMatchObject({ valuationM: 700, reached: true, pastContainLine: false, drillCells: 5 })
    stand.totalM = FUNDING.containLineM
    expect(ringBell(atBell()).park.ipo.pastContainLine).toBe(true)
  })

  it('r59: a public park goes to the breach the level generator makes', () => {
    const ipo = ringBell(atBell())
    const next = ok(advanceIpo(ipo, { kind: 'continue' }))
    expect(next.state).toMatchObject({ act: 'breach', level: { standIn: 'level' }, breach: { standIn: 'breach' } })
    expect(next.events).toEqual([{ kind: 'actChanged', from: 'ipo', to: 'breach' }])
  })

  it('r59: the first miss pays the $20M bridge round and returns to the builder for three more days', () => {
    stand.totalM = FUNDING.ipoGateM - 1
    const ipo = ringBell(atBell())
    expect(ipo.outcome).toBe('bridge')
    expect(ipo.park.operations.bridgeRounds).toBe(1)
    const next = ok(advanceIpo(ipo, { kind: 'continue' }))
    if (next.state.act !== 'build') throw new Error('not the build act')
    expect(next.state.round).toBe('bridge')
    expect(next.state.park.rounds.at(-1)).toEqual({ kind: 'bridge', amountM: FUNDING.bridgeRoundM, demoThrill: null })
    const again = startOperations(seedOf(4), { ...ipo.park, rounds: next.state.park.rounds }, ipo.risk, OPERATIONS.days + 1)
    expect(again.ops.lastDay).toBe(OPERATIONS.days + FUNDING.bridgeDays)
  })

  it('r59: the second miss sells the park, and the breach still comes', () => {
    stand.totalM = FUNDING.ipoGateM - 1
    const bridged: OpenPark = { ...opening, operations: { events: [], testRideDay: null, bridgeRounds: 1 } }
    const ipo = ringBell(atBell(bridged))
    expect(ipo.outcome).toBe('sold')
    expect(ipo.park.operations.bridgeRounds).toBe(2)
    expect(ipo.park.ipo).toMatchObject({ reached: false, pastContainLine: false })
    expect(ok(advanceIpo(ipo, { kind: 'continue' })).state.act).toBe('breach')
  })
})

describe('the test ride (r43, r44, r45)', () => {
  it('r43: chosen between days, it runs the next day on the deck, records the risk once, and ends with the day', () => {
    let act = startOperations(seedOf(2), opening, freshRisk, 1)
    act = ok(advanceOperations(act, tick({ kind: 'testRide', deck: viewId(5), spotter: memberId(5) }))).state as OperationsAct
    const started = ok(advanceOperations(act, tick({ kind: 'startDay' })))
    act = started.state as OperationsAct
    expect(started.events).toContainEqual({ kind: 'riskTaken', points: RISK.testRide.points, member: memberId(5) })
    expect(started.events).toContainEqual({ kind: 'walkStarted', pen: penId(2), purpose: 'testRide' })
    expect(act.walk?.purpose).toBe('testRide')
    expect(act.risk.acts).toEqual([{ kind: 'testRide', pen: null, member: memberId(5), points: RISK.testRide.points }])
    expect(act.park.operations?.testRideDay).toBe(1)
    // The day runs under walk ticks too (the startDay tick ran the first).
    const walked = ok(advanceOperations(act, { kind: 'walk', input: IDLE_INPUT })).state as OperationsAct
    expect(walked.walk?.tick).toBe(1)
    expect(walked.ops.phase).toEqual({ phase: 'day', tickInDay: tickOf(2) })
    // Run the day out, answering nothing but alarms with the first station.
    let state = walked
    const events: GameEvent[] = []
    while (state.ops.phase.phase === 'day') {
      const loose = state.ops.alarms.find((a) => a.state.phase === 'loose')
      const station = state.park.stations[0]
      const command: ConsoleCommand | null = loose && station !== undefined ? { kind: 'dispatch', alarm: loose.id, station, rounds: 'lethal' } : null
      const next = ok(advanceOperations(state, tick(command)))
      events.push(...next.events)
      state = next.state as OperationsAct
    }
    expect(state.walk).toBeNull()
    expect(events).toContainEqual({ kind: 'walkEnded', pen: penId(2) })
    expect(advanceOperations(state, tick({ kind: 'testRide', deck: viewId(0), spotter: memberId(4) }))).toMatchObject({ ok: false, refusal: { code: 'testRideTaken' } })
  })
})

describe('the rebuild (r56)', () => {
  it('r56: between days a builder command goes through the builder with round betweenDays', () => {
    const act = startOperations(seedOf(2), opening, freshRisk, 1)
    const next = ok(advanceOperations(act, tick({ kind: 'rebuild', command: { kind: 'setTier', pen: penId(0), tier: 3 } })))
    const after = next.state as OperationsAct
    expect(stand.checked).toEqual(['setTier:betweenDays'])
    expect(after.park.pens[0]?.tier).toBe(3)
    expect(after.park.operations).toEqual({ events: [], testRideDay: null, bridgeRounds: 0 })
    expect(next.events).toEqual([{ kind: 'placed', command: 'setTier', costM: 1 }])
    const station = cellAt(1, 1)
    if (station === null) throw new Error('off site')
    expect(advanceOperations(act, tick({ kind: 'rebuild', command: { kind: 'placeStation', cell: station } }))).toMatchObject({
      ok: false,
      refusal: { code: 'rebuild', refusal: { code: 'notNow' } },
    })
  })

  it('r56: refused while a day runs', () => {
    const act = ok(advanceOperations(startOperations(seedOf(2), opening, freshRisk, 1), tick({ kind: 'startDay' }))).state as OperationsAct
    expect(advanceOperations(act, tick({ kind: 'rebuild', command: { kind: 'setTier', pen: penId(0), tier: 3 } }))).toMatchObject({ ok: false, refusal: { code: 'notBetweenDays' } })
  })
})
