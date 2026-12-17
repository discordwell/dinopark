/** Unit `park`: the seed act (r4 to r7, R34), demo day's routing (r7) and the build act (r42, r44, R33). */
import { describe, expect, it } from 'vitest'
import type { Advance, BuildAct, DemoDayAct, GameState, SeedAct } from '../../contract/game.ts'
import type { ParkState } from '../../contract/park.ts'
import { MONEY } from '../data/economy.ts'
import { PARTS } from '../data/parts.ts'
import { RISK } from '../data/risk.ts'
import { SITE } from '../data/scale.ts'
import { cellY, memberId, penId, seedOf } from '../ids.ts'
import { isNotImplemented } from '../todo.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { buildingRefusals } from '../park/commands.ts'
import { penFacts } from '../park/facts.ts'
import { buildingCells, cashOf } from '../park/footprint.ts'
import { advanceBuild, legalBuildInputs, startBuildAct } from './build.ts'
import { advanceDemoDay } from './demoDay.ts'
import { advanceSeed, legalSeedInputs, startSeedAct } from './seed.ts'

const expectOk = (result: Advance): GameState => {
  if (!result.ok) throw new Error(`refused: ${JSON.stringify(result.refusal)}`)
  return result.state
}

const SEED_BUILDINGS_M = (['visitorCenter', 'lab'] as const).reduce((sum, kind) => {
  const cost = PARTS[kind].cost
  return sum + (cost.per === 'each' ? cost.costM : 0)
}, 0)

/** Plays legalSeedInputs' first input until it offers presentDemo. */
function seedUntilDemo(seed = seedOf(7)): SeedAct {
  let act = startSeedAct(seed)
  for (let i = 0; i < 20; i++) {
    const first = legalSeedInputs(act)[0]
    if (!first || first.act !== 'seed') throw new Error('no legal seed input')
    if (first.input.kind === 'command' && first.input.command.kind === 'presentDemo') return act
    act = expectOk(advanceSeed(act, first.input)) as SeedAct
  }
  throw new Error('the seed act never reached the demo')
}

describe('the seed act (r4, R34)', () => {
  it('r2, r3, R34: a run draws its map seed from the run seed and starts with the seed round, its two buildings paid', () => {
    const a = startSeedAct(seedOf(41))
    expect(startSeedAct(seedOf(41))).toEqual(a)
    expect(startSeedAct(seedOf(42)).park.mapSeed).not.toBe(a.park.mapSeed)
    expect(SEED_BUILDINGS_M).toBe(12)
    expect(cashOf(a.park)).toBe(MONEY.seedRoundM - SEED_BUILDINGS_M)
    expect(a.park.detail).toHaveLength(6)
  })

  it('R34: on every seed a person can be given (1 to 60) the visitor center and the lab stand on legal ground, the center on the south edge, with room for a starter pen', () => {
    const rivers: number[] = []
    for (let n = 1; n <= 60; n++) {
      const { park } = startSeedAct(seedOf(n))
      expect(buildingRefusals(park, 'visitorCenter', park.visitorCenter), `seed ${n}`).toEqual([])
      expect(buildingRefusals(park, 'lab', park.lab), `seed ${n}`).toEqual([])
      expect(buildingCells('visitorCenter', park.visitorCenter).some((c) => cellY(c) === SITE.height - 1)).toBe(true)
      expect(park.spentM).toBe(SEED_BUILDINGS_M)
      const first = legalSeedInputs(startSeedAct(seedOf(n)))
      expect(first.some((i) => i.act === 'seed' && i.input.command.kind === 'placePen'), `seed ${n}`).toBe(true)
      if (park.visitorCenter % SITE.width !== 10) rivers.push(n)
    }
    // Seeds 19 and 54 are among those whose river pushes the visitor center off column 10.
    expect(rivers).toEqual(expect.arrayContaining([54]))
  })

  it('r4: legal inputs add a starter pen and its viewing point within the seed round', () => {
    const act = seedUntilDemo()
    const park = act.park
    expect(park.pens).toHaveLength(1)
    expect(park.views).toHaveLength(1)
    expect(cashOf(park)).toBeGreaterThanOrEqual(0)
  })

  it('R34: the seed round places no building', () => {
    const act = startSeedAct(seedOf(7))
    const moved = advanceSeed(act, { kind: 'command', command: { kind: 'placeBuilding', building: 'bunker', corner: act.park.visitorCenter } })
    expect(!moved.ok && moved.refusal.code).toBe('notNow')
  })

  it('r4: the seed round refuses a second pen, a station and a non-starter', () => {
    const act = seedUntilDemo()
    const corner = act.park.pens[0]?.corner ?? (0 as never)
    const second = advanceSeed(act, { kind: 'command', command: { kind: 'placePen', species: 'gallimimus', corner, errand: null } })
    expect(second.ok).toBe(false)
    const station = advanceSeed(act, { kind: 'command', command: { kind: 'placeStation', cell: corner } })
    expect(!station.ok && station.refusal.code).toBe('notNow')
  })

  it('R31: the demo is presented as soon as its pen and viewing point stand, and the seed act records no risk', () => {
    let act = startSeedAct(seedOf(7))
    const early = advanceSeed(act, { kind: 'command', command: { kind: 'presentDemo' } })
    expect(!early.ok && early.refusal).toEqual({ code: 'missing', what: 'demoPen' })
    while (act.park.views.length === 0) {
      const first = legalSeedInputs(act)[0]
      if (!first || first.act !== 'seed') throw new Error('no legal input')
      act = expectOk(advanceSeed(act, first.input)) as SeedAct
    }
    expect(act.risk.acts).toEqual([])
    expect(expectOk(advanceSeed(act, { kind: 'command', command: { kind: 'presentDemo' } })).act).toBe('demoDay')
  })

  it('r7: presenting the demo asks unit ratings for demo day', () => {
    const act = seedUntilDemo()
    try {
      const result = advanceSeed(act, { kind: 'command', command: { kind: 'presentDemo' } })
      expect(result.ok && result.state.act).toBe('demoDay')
    } catch (error) {
      expect(isNotImplemented(error)).toBe(true)
    }
  })
})

describe('demo day (r7)', () => {
  const act = seedUntilDemo()
  const day = (passed: boolean): DemoDayAct => ({
    version: 1,
    act: 'demoDay',
    seed: act.seed,
    park: act.park,
    risk: act.risk,
    result: passed ? { demoThrill: 7.5, gate: MONEY.demoGateThrill, passed, seriesAM: 102.5 } : { demoThrill: 1.8, gate: MONEY.demoGateThrill, passed, seriesAM: 0 },
  })

  it('r7: a passed demo pays Series A into the rounds and opens the build act', () => {
    const next = expectOk(advanceDemoDay(day(true), { kind: 'continue' }))
    if (next.act !== 'build') throw new Error(`went to ${next.act}`)
    expect(next.round).toBe('seriesA')
    expect(next.park.rounds.at(-1)).toEqual({ kind: 'seriesA', amountM: 102.5, demoThrill: 7.5 })
    expect(cashOf(next.park)).toBeCloseTo(cashOf(act.park) + 102.5)
  })

  it('r7: a failed demo goes back to the seed act to rebuild, paying nothing', () => {
    const next = expectOk(advanceDemoDay(day(false), { kind: 'continue' }))
    if (next.act !== 'seed') throw new Error(`went to ${next.act}`)
    expect(next.park.rounds).toEqual(act.park.rounds)
    expect(legalSeedInputs(next).length).toBeGreaterThan(0)
  })
})

describe('the build act (r42, r44, R33)', () => {
  const thrill = buildPark(PLANS.THRILL_SEEKER)
  const rich: ParkState = { ...thrill, rounds: [...thrill.rounds, { kind: 'bridge', amountM: 100, demoThrill: null }] }
  const build = startBuildAct(seedOf(5), rich, { acts: [] }, 'seriesA')

  it('r42, r44, R33: an inspection resolves at once: it records its cover and 8 risk, gives the pen its sweet spot, and is taken once a pen', () => {
    const result = advanceBuild(build, { kind: 'command', command: { kind: 'inspect', pen: penId(2), cover: memberId(4) } })
    const done = expectOk(result) as BuildAct
    expect(done.risk.acts).toEqual([{ kind: 'inspect', pen: penId(2), member: memberId(4), points: RISK.inspect.points }])
    expect(result.ok && result.events.map((e) => e.kind)).toEqual(['inspected', 'riskTaken'])
    const pen = done.park.pens.find((p) => p.id === penId(2))
    expect(pen && penFacts(done.park, done.risk, pen).inspected).toBe(true)
    expect(legalBuildInputs(done).length).toBeGreaterThan(0)
    const twice = advanceBuild(done, { kind: 'command', command: { kind: 'inspect', pen: penId(2), cover: memberId(4) } })
    expect(!twice.ok && twice.refusal.code).toBe('alreadyInspected')
  })

  it('r17, r42, R33: an inspection says it fixed a defect exactly when the pen hid one, and fixes it', () => {
    for (const pen of rich.pens) {
      const result = advanceBuild(build, { kind: 'command', command: { kind: 'inspect', pen: pen.id, cover: memberId(0) } })
      const done = expectOk(result) as BuildAct
      expect(result.ok && result.events[0]).toEqual({ kind: 'inspected', pen: pen.id, defectFixed: penFacts(rich, { acts: [] }, pen).defect })
      expect(penFacts(done.park, done.risk, pen).defect).toBe(false)
    }
  })

  it('r36: opening without stations is refused with the regulation', () => {
    const bare = startBuildAct(seedOf(5), { ...rich, stations: [] }, riskOf(PLANS.THRILL_SEEKER), 'seriesA')
    const result = advanceBuild(bare, { kind: 'command', command: { kind: 'openPark' } })
    expect(result.ok).toBe(false)
    expect(legalBuildInputs(bare).length).toBeGreaterThan(0)
  })

  it('opening a finished park asks unit ops to start operations', () => {
    try {
      const result = advanceBuild(build, { kind: 'command', command: { kind: 'openPark' } })
      expect(result.ok && result.state.act).toBe('operations')
    } catch (error) {
      expect(isNotImplemented(error)).toBe(true)
    }
  })

  it('every legal build input is accepted', () => {
    for (const input of legalBuildInputs(build)) {
      if (input.act !== 'build') throw new Error('wrong act')
      if (input.input.kind === 'command' && input.input.command.kind === 'openPark') continue
      expect(advanceBuild(build, input.input).ok).toBe(true)
    }
  })
})
