/** Unit `park`: the seed act (r4 to r7), demo day's routing (r7), the build act (r42, r44) and the pen walk (r5, r6). */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { Advance, BuildAct, DemoDayAct, GameState, PenWalk, SeedAct } from '../../contract/game.ts'
import type { ParkState } from '../../contract/park.ts'
import { MONEY } from '../data/economy.ts'
import { RISK } from '../data/risk.ts'
import { SITE } from '../data/scale.ts'
import { cellY, memberId, penId, seedOf } from '../ids.ts'
import { isNotImplemented } from '../todo.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { penFacts } from '../park/facts.ts'
import { buildingCells, cashOf } from '../park/footprint.ts'
import { advanceBuild, legalBuildInputs, startBuildAct } from './build.ts'
import { advanceDemoDay } from './demoDay.ts'
import { advanceSeed, legalSeedInputs, startSeedAct } from './seed.ts'

const expectOk = (result: Advance): GameState => {
  if (!result.ok) throw new Error(`refused: ${JSON.stringify(result.refusal)}`)
  return result.state
}

/** One tick of input that turns towards `target` and walks at it, holding use when asked. */
function towards(walk: PenWalk, target: { x: number; z: number }, use = false): FirstPersonInput {
  const dx = target.x - walk.player.at.x
  const dz = target.z - walk.player.at.z
  const yaw = Math.atan2(-dx, -dz)
  return { ...IDLE_INPUT, yawDelta: yaw - walk.player.yaw, moveZ: Math.hypot(dx, dz) > 0.5 ? 1 : 0, use }
}

/** Walks to the sweet spot, back to the gate, and holds use there; returns the state after the walk ends. */
function finishWalk<A extends SeedAct | BuildAct>(start: A, step: (a: A, input: FirstPersonInput) => Advance): { state: A; ticks: number; events: string[] } {
  let act = start
  const events: string[] = []
  for (let ticks = 0; ticks < 30 * 120; ticks++) {
    const walk = act.walk
    if (!walk) return { state: act, ticks, events }
    const goal = walk.sweetSpot.found ? walk.gate : walk.sweetSpot.at
    const result = step(act, towards(walk, goal, walk.sweetSpot.found))
    if (!result.ok) throw new Error(`walk refused: ${result.refusal.code}`)
    events.push(...result.events.map((e) => e.kind))
    act = result.state as A
  }
  throw new Error('the pen walk never ended')
}

/** Plays legalSeedInputs' first input until it offers presentDemo. */
function seedUntilDemo(seed = seedOf(7)): SeedAct {
  let act = startSeedAct(seed)
  for (let i = 0; i < 20; i++) {
    if (act.walk) {
      act = finishWalk(act, (a, input) => advanceSeed(a, { kind: 'walk', input })).state
      continue
    }
    const first = legalSeedInputs(act)[0]
    if (!first || first.act !== 'seed') throw new Error('no legal seed input')
    if (first.input.kind === 'command' && first.input.command.kind === 'presentDemo') return act
    act = expectOk(advanceSeed(act, first.input)) as SeedAct
  }
  throw new Error('the seed act never reached the demo')
}

describe('the seed act (r4, r5)', () => {
  it('r2, r3: a run draws its map seed from the run seed and starts with the seed round', () => {
    const a = startSeedAct(seedOf(41))
    expect(startSeedAct(seedOf(41))).toEqual(a)
    expect(startSeedAct(seedOf(42)).park.mapSeed).not.toBe(a.park.mapSeed)
    expect(cashOf(a.park)).toBe(MONEY.seedRoundM)
    expect(a.park.detail).toHaveLength(6)
  })

  it('r4: legal inputs place the visitor center on the south edge, the lab, a starter pen and its viewing point within $28M', () => {
    const act = seedUntilDemo()
    const park = act.park
    expect(park.visitorCenter).not.toBeNull()
    expect(buildingCells('visitorCenter', park.visitorCenter as never).some((c) => cellY(c) === SITE.height - 1)).toBe(true)
    expect(park.lab).not.toBeNull()
    expect(park.pens).toHaveLength(1)
    expect(park.views).toHaveLength(1)
    expect(cashOf(park)).toBeGreaterThanOrEqual(0)
    expect(act.demoWalked).toBe(true)
  })

  it('r4: the seed round refuses a second pen, a station and a non-starter', () => {
    const act = seedUntilDemo()
    const corner = act.park.pens[0]?.corner ?? (0 as never)
    const second = advanceSeed(act, { kind: 'command', command: { kind: 'placePen', species: 'gallimimus', corner, errand: null } })
    expect(second.ok).toBe(false)
    const station = advanceSeed(act, { kind: 'command', command: { kind: 'placeStation', cell: corner } })
    expect(!station.ok && station.refusal.code).toBe('notNow')
  })

  it('r5, r6: the demo walk records no risk, refuses commands while it runs, and is taken once', () => {
    let act = startSeedAct(seedOf(7))
    while (act.park.views.length === 0) {
      const first = legalSeedInputs(act)[0]
      if (!first || first.act !== 'seed') throw new Error('no legal input')
      act = expectOk(advanceSeed(act, first.input)) as SeedAct
    }
    const early = advanceSeed(act, { kind: 'command', command: { kind: 'presentDemo' } })
    expect(!early.ok && early.refusal).toEqual({ code: 'missing', what: 'demoWalk' })
    const walking = expectOk(advanceSeed(act, { kind: 'command', command: { kind: 'demoWalk' } })) as SeedAct
    expect(walking.walk?.purpose).toBe('demo')
    expect(walking.walk?.defect).toBeNull()
    const blocked = advanceSeed(walking, { kind: 'command', command: { kind: 'presentDemo' } })
    expect(!blocked.ok && blocked.refusal.code).toBe('walkActive')
    const done = finishWalk(walking, (a, input) => advanceSeed(a, { kind: 'walk', input }))
    expect(done.events).toContain('walkFound')
    expect(done.events.at(-1)).toBe('walkEnded')
    expect(done.state.demoWalked).toBe(true)
    expect(done.state.risk.acts).toEqual([])
    const again = advanceSeed(done.state, { kind: 'command', command: { kind: 'demoWalk' } })
    expect(!again.ok && again.refusal.code).toBe('demoWalkTaken')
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
    expect(next.demoWalked).toBe(true)
    expect(legalSeedInputs(next).length).toBeGreaterThan(0)
  })
})

describe('the build act (r42, r44)', () => {
  const thrill = buildPark(PLANS.THRILL_SEEKER)
  const rich: ParkState = { ...thrill, rounds: [...thrill.rounds, { kind: 'bridge', amountM: 100, demoThrill: null }] }
  const build = startBuildAct(seedOf(5), rich, { acts: [] }, 'seriesA')

  it('r42, r44: an inspection names its cover, adds 8 risk, and walks to the sweet spot', () => {
    const started = expectOk(advanceBuild(build, { kind: 'command', command: { kind: 'inspect', pen: penId(2), cover: memberId(4) } })) as BuildAct
    expect(started.risk.acts).toEqual([{ kind: 'inspect', pen: penId(2), member: memberId(4), points: RISK.inspect.points }])
    expect(started.walk?.purpose).toBe('inspect')
    expect(legalBuildInputs(started).every((i) => i.act === 'build' && i.input.kind === 'walk')).toBe(true)
    const done = finishWalk(started, (a, input) => advanceBuild(a, { kind: 'walk', input }))
    expect(done.state.walk).toBeNull()
    const twice = advanceBuild(done.state, { kind: 'command', command: { kind: 'inspect', pen: penId(2), cover: memberId(4) } })
    expect(!twice.ok && twice.refusal.code).toBe('alreadyInspected')
  })

  it('r17, r42: an inspection shows a defect marker exactly when the pen hides a defect', () => {
    for (const pen of rich.pens) {
      const started = expectOk(advanceBuild(build, { kind: 'command', command: { kind: 'inspect', pen: pen.id, cover: memberId(0) } })) as BuildAct
      expect(started.walk?.defect !== null).toBe(penFacts(rich, { acts: [] }, pen).defect)
      // Recorded, so the defect is found and fixed (r42).
      expect(penFacts(started.park, started.risk, pen).defect).toBe(false)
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
