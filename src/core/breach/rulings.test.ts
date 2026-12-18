/**
 * The coordinator's rulings from play, R17 to R23 and R25 (docs/design/02-rulings-from-play.md), on
 * the hand-built corridor level: what each ruling makes the breach do, through `stepAnimals`,
 * `resolveHits`, `reload`, `movePlayer` and `advanceBreach`.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type ActorAttention, type AnimalTickInput, type AnimalTickResult, type BreachState, type FirstPersonInput, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import type { Collider } from '../geom/shapes.ts'
import { FLARE, FODDER, HEADLINE } from '../data/animals.ts'
import { AMMO, DOOR, GROUND, JOB, PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { ALL_05 } from '../data/held.ts'
import { cellCentreWorld, cellOfWorld, flareId, memberId, packId, seedOf, tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { nightLost, resolveHits } from './hits.ts'
import { doorOpen, packsInEarshot, socketsOf } from './power.ts'
import { movePlayer } from './player.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { HOSTILE } from '../../testing/attention.ts'
import { IGNORING, stepAnimals } from './animals/step.ts'
import { startBreach } from './start.ts'
import { openingRunner } from '../../testing/opening.ts'

const level = corridorLevel()
const m = level.cellWorldMetres
const player = corridorBreachState(level).player
const at = (x: number, y: number, over: Partial<PlayerState> = {}): PlayerState => ({ ...player, at: corridorPoint(x, y), ...over })

function input(over: Partial<AnimalTickInput>): AnimalTickInput {
  return {
    tick: tickOf(0),
    player,
    shotFrom: null,
    shotHit: null,
    flareThrown: null,
    noises: [],
    actors: [],
    headline: startHeadline(level),
    activeFlares: [],
    walkedCells: 0,
    doorGrace: false,
    lit: false,
    ...over,
    // These tests were written before the truce (R43): every animal is hostile unless a test says otherwise.
    attention: over.attention ?? (over.actors ?? []).map(() => HOSTILE),
  }
}

/** Steps `ticks` ticks of the animals from `start`, threading actors, the headline and flares. */
function run(lvl: BreachLevel, start: Partial<AnimalTickInput>, ticks: number, each: (t: number) => Partial<AnimalTickInput> = () => ({})) {
  const results: AnimalTickResult[] = []
  let i = input(start)
  for (let t = 0; t < ticks; t++) {
    const r = stepAnimals(lvl, { ...i, tick: tickOf(t), ...each(t), flareThrown: t === 0 ? i.flareThrown : null, noises: t === 0 ? i.noises : [] })
    results.push(r)
    i = { ...i, actors: r.actors, headline: r.headline, activeFlares: r.activeFlares }
  }
  return { results, actors: i.actors, headline: i.headline, events: results.flatMap((r) => r.events), hits: results.flatMap((r) => r.hits) }
}

/** The headline striking from the corridor's first distance, the player at `p`. */
function strikingAt(lvl: BreachLevel, p: PlayerState) {
  const first = lvl.strikeDistances[0] ?? 0
  const s = run(lvl, { player: p }, Math.ceil(first / 0.25), () => ({ walkedCells: 0.25 }))
  expect(s.headline.phase).toBe('striking')
  return s.headline
}

describe('R17: the flare buys time; it does not end a strike', () => {
  const p = at(8, 10)

  it('a flare thrown in a strike draws the headline to it for 20 seconds, and then it hunts you again', () => {
    const striking = strikingAt(level, p)
    const flare = { id: flareId(0), at: corridorPoint(14, 10), secondsLeft: FLARE.burnSeconds }
    const lured = run(level, { player: p, headline: striking, flareThrown: flare, activeFlares: [] }, FLARE.lureSeconds * TICK_HZ - 1)
    expect(lured.events.some((e) => e.kind === 'strikeEnd')).toBe(false)
    expect(lured.hits).toEqual([])
    expect(lured.headline.phase).toBe('striking')
    expect(lured.headline.lure?.secondsLeft).toBeGreaterThan(0)
    // In the open you never break its sight, so when the 20 seconds are up the hunt resumes.
    const after = run(level, { player: p, headline: lured.headline }, 30 * TICK_HZ)
    expect(after.events.find((e) => e.kind === 'strikeEnd')).toEqual({ kind: 'strikeEnd', why: 'member' })
    expect(after.hits[0]).toEqual({ by: 'headline', at: expect.any(Object), cause: { kind: 'headline' }, large: true })
  })

  it('out of its sight for 5 seconds when the 20 seconds are up, the strike ends then, not before', () => {
    // Walls on every side hide you and keep the headline out (R125: a cell that can see you is where it begins).
    const wall: Collider = { id: 'w', shape: { kind: 'box', min: { x: p.at.x + 1, z: 0 }, max: { x: p.at.x + 2, z: 20 * m } }, blocksMove: true, blocksSight: true }
    const west: Collider = { id: 'v', shape: { kind: 'box', min: { x: p.at.x - 2, z: 0 }, max: { x: p.at.x - 1, z: 20 * m } }, blocksMove: true, blocksSight: true }
    const north: Collider = { id: 'n', shape: { kind: 'box', min: { x: p.at.x - 2, z: p.at.z - 2 }, max: { x: p.at.x + 2, z: p.at.z - 1 } }, blocksMove: true, blocksSight: true }
    const south: Collider = { id: 's', shape: { kind: 'box', min: { x: p.at.x - 2, z: p.at.z + 1 }, max: { x: p.at.x + 2, z: p.at.z + 2 } }, blocksMove: true, blocksSight: true }
    const lvl: BreachLevel = { ...level, geometry: { ...level.geometry, colliders: [wall, west, north, south] } }
    const striking = strikingAt(lvl, p)
    const flare = { id: flareId(0), at: corridorPoint(14, 10), secondsLeft: FLARE.burnSeconds }
    const r = run(lvl, { player: p, headline: striking, flareThrown: flare }, FLARE.lureSeconds * TICK_HZ + 2)
    const ended = r.results.findIndex((x) => x.events.some((e) => e.kind === 'strikeEnd'))
    expect(r.results[ended]?.events).toContainEqual({ kind: 'strikeEnd', why: 'lostSight' })
    expect(ended).toBeGreaterThanOrEqual(FLARE.lureSeconds * TICK_HZ - 2)
    expect(r.headline).toMatchObject({ phase: 'away', strikeIndex: 1, lure: null })
  })

  it('a station still ends a lured strike at once (r91)', () => {
    const striking = strikingAt(level, p)
    const flare = { id: flareId(0), at: corridorPoint(14, 10), secondsLeft: FLARE.burnSeconds }
    const lured = run(level, { player: p, headline: striking, flareThrown: flare }, 2 * TICK_HZ)
    const safe = stepAnimals(level, input({ headline: lured.headline, player: { ...p, inside: cell(10, 10) } }))
    expect(safe.events).toContainEqual({ kind: 'strikeEnd', why: 'station' })
  })

  const park = buildPark(PLANS.THRILL_SEEKER)
  const risk = riskOf(PLANS.THRILL_SEEKER)
  const actOf = (breach: BreachState): BreachAct => ({ version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach })
  const quiet = (): BreachState => ({ ...startBreach(park, risk, level), actors: [], phase: 'crossing', opening: null, armed: true, rounds: 12, flares: 1 })
  const enter = (b: BreachState): BreachState => {
    // From just west of the station, walk east into it.
    let state: GameState = actOf({ ...b, player: { ...b.player, at: corridorPoint(9, 10), yaw: -Math.PI / 2, inside: null } })
    for (let i = 0; i < 12 * TICK_HZ && state.act === 'breach' && state.breach.player.inside === null; i++) state = advanceBreach(state, { ...IDLE_INPUT, moveZ: 1 }).state
    if (state.act !== 'breach') throw new Error('left the breach')
    return state.breach
  }

  // Amended round nine (R121, 2026-12-18): rounds no longer refill every visit; the rack gives once.
  it('you carry one flare: a station gives one the first time you come in without one, and never again; its rack gives what it holds once', () => {
    const empty = { ...quiet(), flares: 0, rounds: 3 }
    const first = enter(empty)
    expect(first.flares).toBe(1)
    expect(first.rounds).toBe(AMMO.stationRounds)
    // R121: the fixture's rack holds a rifle's load; the first visit drew all but the 3 you came with.
    const second = enter({ ...first, flares: 0, rounds: 3 })
    expect(second.flares).toBe(0)
    expect(second.rounds).toBe(6)
    expect(enter({ ...second, rounds: 3 }).rounds).toBe(3)
  })

  // R121 (2026-12-18): "a station's rack holds a count, given once ... a rack once taken is empty for the
  // rest of the night ... A station never tops the rifle up to full."
  it('R121: a rack gives its count once, drawn as the rifle has room', () => {
    const racked: BreachLevel = { ...level, stations: level.stations.map((st) => ({ ...st, rounds: 8 })) }
    const enterIn = (b: BreachState): BreachState => {
      let state: GameState = { ...actOf({ ...b, player: { ...b.player, at: corridorPoint(9, 10), yaw: -Math.PI / 2, inside: null } }), level: racked }
      for (let i = 0; i < 12 * TICK_HZ && state.act === 'breach' && state.breach.player.inside === null; i++) state = advanceBreach(state, { ...IDLE_INPUT, moveZ: 1 }).state
      if (state.act !== 'breach') throw new Error('left the breach')
      return state.breach
    }
    const first = enterIn({ ...quiet(), rounds: 3 })
    expect(first.rounds).toBe(11)
    expect(first.racksTaken).toEqual([racked.stations[0]?.cell])
    expect(enterIn({ ...first, rounds: 2 }).rounds).toBe(2)
    // Round nine: with the rifle nearly full you draw what it has room for; the rest stays in the rack.
    const topped = enterIn({ ...quiet(), rounds: AMMO.stationRounds - 1 })
    expect(topped.rounds).toBe(AMMO.stationRounds)
    expect(topped.racksTaken).toEqual([])
    expect(topped.racksLeft).toEqual([{ station: racked.stations[0]?.cell, rounds: 7 }])
    expect(enterIn({ ...topped, rounds: 0 }).rounds).toBe(7)
  })

  it('a station keeps its flare while you still carry one', () => {
    const carrying = enter(quiet())
    expect(carrying.flares).toBe(1)
    expect(enter({ ...carrying, flares: 0 }).flares).toBe(1)
  })
})

describe('R18 and R25: strikes come every 10 to 18 cells, and the list repeats from its start', () => {
  it('the table draws from 10 to 18', () => {
    expect(HEADLINE.strikeCells).toEqual({ min: 10, max: 18 })
  })

  it('after the twelfth strike the next distance is the first again', () => {
    const first = level.strikeDistances[0] ?? 0
    const twelfth = { ...startHeadline(level), strikeIndex: level.strikeDistances.length }
    const r = run(level, { headline: twelfth, player: at(8, 10) }, Math.ceil(first / 0.25), () => ({ walkedCells: 0.25 }))
    expect(r.results.at(-1)?.events.some((e) => e.kind === 'strikeStart')).toBe(true)
    expect(r.events.filter((e) => e.kind === 'strikeStart')).toHaveLength(1)
  })
})

// 05 rules 6 and 7 (step 5), over R19, R28, R61, R87, R90, R95(a) and R115's holds: one kind of job, a short
// pull from any side, red lamps for the packs in earshot that its horn calls one at a time, and the shelter's
// door at K of M.
describe('05 rules 6 and 7: jobs and the sockets', () => {
  const park = buildPark(PLANS.THRILL_SEEKER)
  const risk = riskOf(PLANS.THRILL_SEEKER)
  const box = corridorPoint(12, 10)
  const actOn = (lvl: BreachLevel, over: Partial<BreachState> = {}): BreachAct => {
    const b = startBreach(park, risk, lvl)
    return { version: 1, seed: seedOf(1), act: 'breach', park, risk, level: lvl, breach: { ...b, phase: 'crossing', opening: null, player: { ...b.player, at: { x: box.x + 2, z: box.z } }, ...over } }
  }
  const atRelay = (): BreachAct => actOn(level, { actors: [], attention: [] })
  const hold = (act: BreachAct, use: boolean | ((t: number) => FirstPersonInput), seconds: number) => {
    let state: GameState = act
    const events: (readonly GameEvent[])[] = []
    for (let i = 0; i < Math.round(seconds * TICK_HZ); i++) {
      const next = advanceBreach(state as BreachAct, typeof use === 'function' ? use(i) : { ...IDLE_INPUT, use })
      if (!next.ok) throw new Error('refused')
      events.push(next.events)
      state = next.state
    }
    if (state.act !== 'breach') throw new Error('left the breach')
    return { act: state, events }
  }

  it('a job is pulled by JOB.pullSeconds of use, and letting go keeps what was pulled (R115)', () => {
    expect(JOB.pullSeconds).toBe(3)
    const half = hold(atRelay(), true, JOB.pullSeconds / 2)
    expect(half.act.breach.relaysOn[0]).toBe(false)
    const away = hold(half.act, false, 5)
    expect(away.act.breach.holding).toBeNull()
    expect(away.act.breach.relayProgress[0]).toBeCloseTo(JOB.pullSeconds / 2, 5)
    const nearly = hold(away.act, true, JOB.pullSeconds / 2 - 0.1)
    expect(nearly.act.breach.relaysOn[0]).toBe(false)
    const done = hold(nearly.act, true, 0.2)
    expect(done.act.breach.relaysOn[0]).toBe(true)
  })

  // Stranger K (docs/play/breach-k): "relays take E from one small spot; facing away the bar crawls". R132 (1)
  // and the owner's side: the player may look round while pulling.
  it('a pull runs at one speed from every side within reach, whatever way you face, and while you look round', () => {
    const ticks = (a: BreachAct, each: (t: number) => FirstPersonInput): number => {
      const r = hold(a, each, JOB.pullSeconds + 1)
      return r.events.findIndex((e) => e.some((x) => x.kind === 'jobPulled')) + 1
    }
    const want = Math.round(JOB.pullSeconds * TICK_HZ)
    for (let k = 0; k < 8; k++) {
      const turn = (k * Math.PI) / 4
      const from = { x: box.x + 1.8 * Math.sin(turn), z: box.z + 1.8 * Math.cos(turn) }
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const a = { ...atRelay(), breach: { ...atRelay().breach, player: { ...atRelay().breach.player, at: from, yaw } } }
        expect(ticks(a, () => ({ ...IDLE_INPUT, use: true })), `side ${k}, yaw ${yaw}`).toBe(want)
      }
      const a = { ...atRelay(), breach: { ...atRelay().breach, player: { ...atRelay().breach.player, at: from } } }
      expect(ticks(a, () => ({ ...IDLE_INPUT, use: true, yawDelta: 0.2, pitchDelta: 0.01 })), `side ${k}, looking round`).toBe(want)
    }
  })

  // 05 rule 6: "The box shows a red lamp for each pack in earshot, and the horn calls them, one at a time."
  it("the pull's horn calls each pack in earshot, nearest first, one a blast; a pack out of earshot sleeps", () => {
    const compies = level.packs[0]
    if (!compies) throw new Error('fixture changed')
    const raptor = { ...compies, species: 'velociraptor' as const, behaviour: 'feeding' as const }
    // Two packs within 48 m of the lever (one at it, one a cell east), one 3 cells off.
    const lvl: BreachLevel = { ...level, packs: [raptor, { ...raptor, id: packId(1), cell: cell(13, 10) }, { ...raptor, id: packId(2), cell: cell(15, 10) }] }
    const start = actOn(lvl, { attention: spawnActors(lvl).map(() => IGNORING) })
    const lamps = packsInEarshot(start.breach, lvl.relays[0] as LevelRelay)
    expect(lamps).toEqual([packId(0), packId(1)])
    const pulled = hold(start, (t) => ({ ...IDLE_INPUT, use: t < JOB.pullSeconds * TICK_HZ }), JOB.pullSeconds + JOB.callGapSeconds * 3)
    expect(pulled.events.flat().filter((e) => e.kind === 'jobPulled')).toEqual([{ kind: 'jobPulled', job: 0, at: lvl.relays[0]?.box, packs: 2, done: 1, needed: 1 }])
    const blasts = pulled.events.flatMap((e, t) => (e.some((x) => x.kind === 'noise' && x.noise.kind === 'relay') ? [t] : []))
    expect(blasts).toHaveLength(2)
    expect((blasts[1] ?? 0) - (blasts[0] ?? 0)).toBe(Math.round(JOB.callGapSeconds * TICK_HZ))
    // Each blast calls one pack, the nearest not yet called; past earshot nothing (the animals' side, you out of sight).
    const hidden = { ...start.breach.player, inside: cell(10, 10) }
    const blast = [{ kind: 'relay' as const, at: lvl.relays[0]?.box ?? box, cells: JOB.earshotMetres / m }]
    const calledIn = (r: { actors: readonly Actor[] }) => [0, 1, 2].map((p) => r.actors.filter((x) => x.pack === p).every((x) => x.mode === 'search'))
    const one = stepAnimals(lvl, input({ actors: start.breach.actors, attention: start.breach.attention, player: hidden, noises: blast }))
    expect(calledIn(one)).toEqual([true, false, false])
    const two = stepAnimals(lvl, input({ actors: one.actors, attention: one.attention, player: hidden, noises: blast }))
    expect(calledIn(two)).toEqual([true, true, false])
    const three = stepAnimals(lvl, input({ actors: two.actors, attention: two.attention, player: hidden, noises: blast }))
    expect(calledIn(three)).toEqual([true, true, false])
  })

  it('the first job calls nothing (R101, 05 rule 1): no red lamp, no horn', () => {
    const compies = level.packs[0]
    if (!compies) throw new Error('fixture changed')
    const lvl: BreachLevel = { ...level, relays: level.relays.map((r) => ({ ...r, kind: 'lead' as const })), packs: [{ ...compies, species: 'velociraptor' as const }] }
    const start = actOn(lvl, { attention: spawnActors(lvl).map(() => IGNORING) })
    expect(packsInEarshot(start.breach, lvl.relays[0] as LevelRelay)).toEqual([])
    const pulled = hold(start, true, JOB.pullSeconds + 1)
    expect(pulled.events.flat().find((e) => e.kind === 'jobPulled')).toMatchObject({ packs: 0 })
    expect(pulled.events.flat().some((e) => e.kind === 'noise' && e.noise.kind === 'relay')).toBe(false)
  })

  // 05 rule 7: "The shelter's door opens at K sockets of M jobs, K = M − 2, in any order."
  it("the shelter's door opens at K = M - 2 jobs, any K, with the last socket", () => {
    const extra = (id: number, x: number, y: number): LevelRelay => ({ ...(level.relays[0] as LevelRelay), id: id as LevelRelay['id'], cell: cell(x, y), box: corridorPoint(x, y) })
    const four: BreachLevel = { ...level, relays: [level.relays[0] as LevelRelay, extra(1, 9, 12), extra(2, 5, 12), extra(3, 14, 12)], doorRelays: undefined }
    expect(socketsOf(four)).toBe(2)
    for (const pair of [[0, 1], [2, 3], [3, 0]]) {
      const on = (ids: readonly number[]) => four.relays.map((r) => ids.includes(r.id))
      expect(doorOpen(four, on(pair.slice(0, 1)))).toBe(false)
      expect(doorOpen(four, on(pair))).toBe(true)
    }
    // Pulled through the rules: the second job fills the last socket.
    const one = actOn(four, { actors: [], attention: [], relaysOn: [false, true, false, false], relayProgress: [0, JOB.pullSeconds, 0, 0] })
    const pulled = hold(one, true, JOB.pullSeconds + 0.2).events.flat()
    expect(pulled.find((e) => e.kind === 'jobPulled')).toMatchObject({ job: 0, done: 2, needed: 2 })
    expect(pulled).toContainEqual({ kind: 'lastSocket', at: cellCentreWorld(four.strongpoint, m) })
    expect(pulled).toContainEqual({ kind: 'doorOpen' })
    // Look's ask (21:54Z): the order pulled and what each horn called, kept through a night begun again (R131).
    const state = hold(one, true, JOB.pullSeconds + 0.2).act.breach
    expect(state.pulls).toEqual([{ job: 0, packs: 0 }])
    expect(nightLost({ ...state, hits: [{ tick: state.tick, cause: { kind: 'scatter' }, takenBy: 'player', died: true }] }, four).pulls).toEqual([{ job: 0, packs: 0 }])
  })
})

describe('R21: at night you keep to the path', () => {
  const ahead: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }
  it('meadow and pen ground slow you to 70%, forest to 50%; the walk is firm', () => {
    expect(GROUND).toEqual({ firm: 1, meadow: 0.7, forest: 0.5 })
    const east = -Math.PI / 2
    const on = (x: number, y: number) => distance(movePlayer(level, at(x, y, { yaw: east }), ahead, 1).player.at, corridorPoint(x, y))
    // Row 10 is the corridor's walk; row 12 is open ground; (10, 5) is the headline's empty pen.
    expect(on(7, 10)).toBeCloseTo(PLAYER.walk, 5)
    expect(on(7, 12)).toBeCloseTo(PLAYER.walk * GROUND.meadow, 5)
    expect(on(10, 5)).toBeCloseTo(PLAYER.walk * GROUND.meadow, 5)
    const forest: BreachLevel = { ...level, geometry: { ...level.geometry, groundSpeed: level.geometry.groundSpeed.map((s, c) => (c === cell(7, 12) ? GROUND.forest : s)) } }
    expect(distance(movePlayer(forest, at(7, 12, { yaw: east }), ahead, 1).player.at, corridorPoint(7, 12))).toBeCloseTo(PLAYER.walk * GROUND.forest, 5)
  })
})

describe('R129 (2): a lost night', () => {
  // Found by play (careful seed 59, relays at 90 s): alone and out of flares, the bot died to the same
  // strike 1 cell from the station on every reload, because the reload rewound the list of strike
  // distances to the save's place in it. The strike that killed you is spent; the list runs on, through
  // a lost night as it did through a reload.
  it('a lost night does not rewind the strike list: the next strike is the next draw, not the one that took you', () => {
    const base = corridorBreachState(level)
    const dead: BreachState = { ...base, headline: { ...base.headline, strikeIndex: 4 }, hits: [{ tick: tickOf(5), cause: { kind: 'headline' }, takenBy: 'player', died: true }] }
    expect(nightLost(dead, level).headline.strikeIndex).toBe(4)
  })
})

// R131 (2026-12-18): two strangers each lost their best progress to a restart ("18 minutes undone and
// every relay red again"). A night that begins again keeps what was pulled.
describe('R131: a night that begins again keeps what was pulled', () => {
  it('a job pulled stays pulled, one pulled part-way is as at the door, and a rifle once held is held with its first load', () => {
    const base = corridorBreachState(level)
    const twoRelays = { ...base, relaysOn: [true, false], relayProgress: [JOB.pullSeconds, 1] }
    const died: BreachState = { ...twoRelays, armed: true, rounds: 0, firstLoad: 17, hits: [{ tick: tickOf(5), cause: { kind: 'headline' }, takenBy: 'player', died: true }] }
    const back = nightLost(died, level)
    expect(back.relaysOn).toEqual([true, false])
    expect(back.relayProgress).toEqual([JOB.pullSeconds, base.save.snapshot.relayProgress[1] ?? 0])
    expect([back.armed, back.rounds]).toEqual([true, 17])
    // Never armed: as at the door.
    const unarmed = nightLost({ ...died, armed: false, firstLoad: undefined }, level)
    expect([unarmed.armed, unarmed.rounds]).toEqual([base.save.snapshot.armed, base.save.snapshot.rounds])
  })

  it('the first station records the load it first gives the rifle (held decision 8 off)', () => {
    const at = corridorBreachState(level)
    const b: BreachState = { ...at, armed: false, rounds: 0, waiting: [], player: { ...at.player, at: { ...corridorPoint(10, 10), x: corridorPoint(10, 10).x - m / 2 - 0.05 }, yaw: -Math.PI / 2 } }
    const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: b }
    const next = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1 })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    expect(next.state.breach.armed).toBe(true)
    expect(next.state.breach.firstLoad).toBe(next.state.breach.rounds)
  })
})

describe('R23: one hit, one member', () => {
  const two = { ...corridorBreachState(level), withYou: [memberId(0), memberId(2)] }
  const landing = { by: 'headline' as const, at: { x: 0, z: 0 }, cause: { kind: 'scatter' as const }, large: false }

  it('a member takes at most one hit in a tick; the second goes to another member with you', () => {
    const r = resolveHits(two, { ...level, memberRolls: [0.9, 0.9] }, [landing, landing])
    expect(r.state.hits.map((h) => h.takenBy)).toEqual([memberId(0), memberId(2)])
  })

  it('with nobody else with you, the second hit of the tick goes to you', () => {
    const one = { ...two, withYou: [memberId(0)] }
    const r = resolveHits(one, { ...level, memberRolls: [0.9, 0.9] }, [landing, landing])
    expect(r.state.hits.map((h) => h.takenBy)).toEqual([memberId(0), 'player'])
    // Held decision 6 off: his roll (0.9) lets him live.
    expect(r.state.withYou).toEqual([memberId(0)])
    // On (05 rule 3): the man who stepped in dies whatever his roll.
    const on = resolveHits(one, { ...level, memberRolls: [0.9, 0.9], held05: ALL_05 }, [landing, landing])
    expect(on.state.hits.map((h) => h.takenBy)).toEqual([memberId(0), 'player'])
    expect(on.state.withYou).toEqual([])
    expect(on.state.dead).toEqual([memberId(0)])
  })
})

// R30 (coordinator, 2026-12-17): an inaccurate player died within 6 to 12 seconds of stepping out of
// the bunker, and the restart put every animal back the same way.
describe('R30: the door is not a killing floor', () => {
  const park = buildPark(PLANS.THRILL_SEEKER)
  const risk = riskOf(PLANS.THRILL_SEEKER)
  // A hunting pack 5 cells east of the door (6,10): inside the 6 cells it hunts from, outside the 4 kept clear.
  const hunted: BreachLevel = {
    ...level,
    packs: [...level.packs, { id: packId(1), cell: cell(11, 10), species: 'compy', behaviour: 'hunting', strength: 1, count: 3, cause: { kind: 'scatter' } }],
  }
  const east: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }
  /** Ticks `input` until `stop` or `limit` ticks; returns the act and the tick of the first pack alert (or null). */
  function play(from: BreachAct, each: (a: BreachAct) => FirstPersonInput, limit: number, stop: (a: BreachAct) => boolean = () => false) {
    let a = from
    let alerted: number | null = null
    for (let i = 0; i < limit && !stop(a); i++) {
      const next = advanceBreach(a, each(a))
      if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
      a = next.state
      if (alerted === null && next.events.some((e) => e.kind === 'packAlerted')) alerted = a.breach.tick
    }
    return { act: a, alerted }
  }
  const outside = (): { act: BreachAct; out: number } => {
    const b = startBreach(park, risk, hunted)
    const start: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level: hunted, breach: b }
    // R51: the opening scene ends with the map at the door; the grace starts then.
    const r = play(start, openingRunner, 30 * TICK_HZ, (a) => a.breach.phase === 'crossing')
    expect(r.alerted).toBeNull()
    // R30 is about packs that hunt: here every animal is hostile, as if the truce were broken (R54), and stays so after a restart.
    const b0 = r.act.breach
    const hostile = b0.actors.map(() => HOSTILE)
    const act: BreachAct = { ...r.act, breach: { ...b0, attention: hostile, save: { ...b0.save, snapshot: { ...b0.save.snapshot, attention: hostile } } } }
    return { act, out: act.breach.tick }
  }
  const inDoor = (a: BreachAct): boolean => cellOfWorld(a.breach.player.at, m) === hunted.door

  it('standing in the door\'s cell, no pack hunts you for 10 seconds after you step out; then it comes', () => {
    expect(DOOR.graceSeconds).toBe(10)
    const { act, out } = outside()
    const r = play(act, () => IDLE_INPUT, 15 * TICK_HZ)
    expect(inDoor(r.act)).toBe(true)
    expect(r.alerted).not.toBeNull()
    expect((r.alerted as number) - out).toBeGreaterThanOrEqual(DOOR.graceSeconds * TICK_HZ - 1)
    expect((r.alerted as number) - out).toBeLessThanOrEqual(DOOR.graceSeconds * TICK_HZ + 1)
  })

  it('leaving the door\'s cell ends the grace at once', () => {
    const { act, out } = outside()
    const r = play(act, () => ({ ...east, sprint: true }), 15 * TICK_HZ, (a) => !inDoor(a))
    const left = r.act.breach.tick
    expect(left - out).toBeLessThan(DOOR.graceSeconds * TICK_HZ)
    const alerted = r.alerted ?? play(r.act, () => IDLE_INPUT, 2 * TICK_HZ).alerted
    expect(alerted).not.toBeNull()
    expect((alerted as number) - left).toBeLessThanOrEqual(1)
  })

  it('a restart at the door gives the same 10 seconds', () => {
    const { act } = outside()
    // Out of the door's cell and alone, then taken: the night begins again at the door.
    const away = play(act, () => ({ ...east, sprint: true }), 15 * TICK_HZ, (a) => !inDoor(a)).act
    const died: BreachState = { ...away.breach, withYou: [], hits: [{ tick: away.breach.tick, cause: { kind: 'scatter' }, takenBy: 'player', died: true }] }
    // The night begins whole, its truce kept again (05 rule 3); as above, every animal is made hostile.
    const whole = nightLost(died, hunted)
    const back: BreachAct = { ...away, breach: { ...whole, attention: whole.actors.map(() => HOSTILE), tick: away.breach.tick } }
    expect(inDoor(back)).toBe(true)
    const r = play(back, () => IDLE_INPUT, 15 * TICK_HZ)
    expect((r.alerted as number) - back.breach.tick).toBeGreaterThanOrEqual(DOOR.graceSeconds * TICK_HZ - 1)
  })
})

describe('Round nine: the standoff ends (the brief, 2026-12-18)', () => {
  // A scripted night showed an unarmed player in a dark refuge's doorway and a raptor 3 to 8 m outside,
  // stalking, crouching and leaping short against the door's walls for the rest of the hour. "A stalker
  // that cannot reach its prey for a minute goes for something else."
  it('a raptor that hunts you a minute without reaching you goes back to its food and lets you be', () => {
    const compies = level.packs[0]
    if (!compies) throw new Error('fixture changed')
    const raptors: BreachLevel = { ...level, packs: [{ ...compies, species: 'velociraptor' as const }] }
    // The pack is past a wall it cannot cross that hides nothing: it sees you, and cannot reach you.
    const wall: Collider = { id: 'w', shape: { kind: 'box', min: { x: corridorPoint(10, 10).x, z: 0 }, max: { x: corridorPoint(10, 10).x + 1, z: 20 * m } }, blocksMove: true, blocksSight: false }
    const walled: BreachLevel = { ...raptors, geometry: { ...raptors.geometry, colliders: [wall] } }
    const actors = spawnActors(walled).map((a) => ({ ...a, mode: 'stalk' as const, timer: 0 }))
    const p = at(8, 10)
    const s = run(walled, { actors, player: p }, (FODDER.standoffSeconds + 5) * TICK_HZ)
    expect(s.hits).toEqual([])
    const after = s.results.at(-1)
    expect(after?.actors.every((a) => a.mode === 'feeding' && (a.standoff ?? 0) < 0)).toBe(true)
    expect(after?.attention.every((x) => x.state === 'ignoring')).toBe(true)
    // Before the minute it was still at it.
    const before = s.results[(FODDER.standoffSeconds - 5) * TICK_HZ]
    expect(before?.actors.some((a) => a.mode === 'stalk' || a.mode === 'crouch' || a.mode === 'leap')).toBe(true)
  })
})
