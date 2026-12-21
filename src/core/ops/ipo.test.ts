/**
 * Unit `ops`: the bell, the bridge round and the sale (r57 to r60), the seat's daily risk (R39) and the
 * rebuild (r56), with the other units' functions replaced by stand-ins so these tests do not wait
 * for them. ops.test.ts plays the same act against the real units.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { Advance, GameEvent, OperationsAct } from '../../contract/game.ts'
import type { ConsoleCommand } from '../../contract/operations.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { OpenPark } from '../../contract/park.ts'
import type { GateReport, IpoValuation } from '../../contract/ratings.ts'
import { advanceIpo, ringBell } from '../acts/ipo.ts'
import { advanceOperations, startOperations } from '../acts/operations.ts'
import { FUNDING } from '../data/economy.ts'
import { OPERATIONS } from '../data/operations.ts'
import { RISK, SEAT } from '../data/risk.ts'
import { SITE } from '../data/scale.ts'
import { occupancy, seatDistance, watchedPens } from '../park/facts.ts'
import { cellAt, memberId, penId, seedOf, tickOf, viewId } from '../ids.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'

const stand = vi.hoisted(() => ({ totalM: 700, checked: [] as string[] }))

vi.mock('../ratings/funding.ts', () => ({
  seriesBDue: () => false,
  seriesBFor: () => 0,
  seriesBToSpend: () => false,
  ipoValuation: (): IpoValuation => ({
    ratingM: stand.totalM,
    incidentsM: 0,
    killsM: 0,
    afterOperationsM: stand.totalM,
    drillCells: 5,
    drillLossM: 0,
    seatM: 0,
    totalM: stand.totalM,
    lines: [],
  }),
  gateReport: (): GateReport => {
    const gap = { lever: 'fear', worthM: 1, sentence: 'stand-in' } as const
    return { gate: 'ipo', targetM: 600, valuationM: stand.totalM, reached: stand.totalM >= 600, gaps: [gap, gap] }
  },
}))
vi.mock('../../level/generate.ts', () => ({ generateBreachLevel: () => ({ standIn: 'level' }) }))
// R212: the night's bodies are laid on the level the generator makes; the stand-in level has no ground to lay them on.
vi.mock('../breach/bodies.ts', async (original) => ({ ...(await original<object>()), withBodies: (level: object) => ({ ...level, bodies: 'laid' }) }))
vi.mock('../breach/start.ts', () => ({ startBreach: () => ({ standIn: 'breach' }) }))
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

  it('r59: a public park goes to the breach the level generator makes, with the night\'s bodies laid (R212)', () => {
    const ipo = ringBell(atBell())
    const next = ok(advanceIpo(ipo, { kind: 'continue' }))
    expect(next.state).toMatchObject({ act: 'breach', level: { standIn: 'level', bodies: 'laid' }, breach: { standIn: 'breach' } })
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
    const bridged: OpenPark = { ...opening, operations: { events: [], bridgeRounds: 1 } }
    const ipo = ringBell(atBell(bridged))
    expect(ipo.outcome).toBe('sold')
    expect(ipo.park.operations.bridgeRounds).toBe(2)
    expect(ipo.park.ipo).toMatchObject({ reached: false, pastContainLine: false })
    expect(ok(advanceIpo(ipo, { kind: 'continue' })).state.act).toBe('breach')
  })
})

describe('the seat (R39, r44, r45)', () => {
  /** The park with its command center on a free cell: within the watch of pen 0, or watching no pen. */
  const seatedAt = (near: boolean): OpenPark => {
    const taken = occupancy(opening)
    const pen = opening.pens[0]
    if (!pen) throw new Error('no pen')
    const corner = Array.from({ length: SITE.width * SITE.height }, (_, i) => i as SiteCell).find(
      (c) => !taken.has(c) && (near ? seatDistance(c, pen) <= SEAT.watchCells : watchedPens(opening, c).length === 0),
    )
    if (corner === undefined) throw new Error('no free cell')
    return { ...opening, bunker: corner, otherCenters: [opening.bunker as SiteCell] }
  }

  it('R39, r44: each day begun in a seat that watches a pen records the risk once, naming that pen and the member on watch by turns', () => {
    const park = seatedAt(true)
    const [pen] = watchedPens(park)
    let act = startOperations(seedOf(2), park, freshRisk, 1)
    const started = ok(advanceOperations(act, tick({ kind: 'startDay' })))
    act = started.state as OperationsAct
    const first = park.detail[0]!.id
    expect(started.events).toContainEqual({ kind: 'riskTaken', risk: 'seat', points: RISK.seat.points, member: first })
    expect(act.risk.acts).toEqual([{ kind: 'seat', pen: pen!.id, member: first, points: RISK.seat.points }])
    expect(act.ops.phase).toEqual({ phase: 'day', tickInDay: tickOf(1) })
    let state = act
    while (state.ops.phase.phase === 'day') {
      const loose = state.ops.alarms.find((a) => a.state.phase === 'loose')
      const station = state.park.stations[0]
      const command: ConsoleCommand | null = loose && station !== undefined ? { kind: 'dispatch', alarm: loose.id, station, rounds: 'lethal' } : null
      state = ok(advanceOperations(state, tick(command))).state as OperationsAct
    }
    const second = ok(advanceOperations(state, tick({ kind: 'startDay' }))).state as OperationsAct
    expect(second.risk.acts.map((a) => a.member)).toEqual([first, park.detail[1]!.id])
  })

  it('R39: a day begun in a seat that watches no pen records nothing', () => {
    const started = ok(advanceOperations(startOperations(seedOf(2), seatedAt(false), freshRisk, 1), tick({ kind: 'startDay' })))
    expect((started.state as OperationsAct).risk.acts).toEqual([])
    expect(started.events.some((e) => e.kind === 'riskTaken')).toBe(false)
  })
})

describe('the rebuild (r56)', () => {
  it('r56: between days a builder command goes through the builder with round betweenDays', () => {
    const act = startOperations(seedOf(2), opening, freshRisk, 1)
    const next = ok(advanceOperations(act, tick({ kind: 'rebuild', command: { kind: 'setTier', pen: penId(0), tier: 3 } })))
    const after = next.state as OperationsAct
    expect(stand.checked).toEqual(['setTier:betweenDays'])
    expect(after.park.pens[0]?.tier).toBe(3)
    expect(after.park.operations).toEqual({ events: [], bridgeRounds: 0 })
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
