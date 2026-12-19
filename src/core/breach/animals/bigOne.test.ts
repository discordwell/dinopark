/**
 * 05 rules 8 and 11 (05 step 7): the big one hears horns from the second socket and comes, calling; it searches
 * where the horn was, then goes home; a station is safe; seeing you it charges; three hits turn it home, otherwise
 * its hit hurts you, or (hurt) a man steps in and his shot stuns it (05 rule 3, Addendum 15). The siren sends it to the shelter's door and wakes the sleeping packs near
 * the way home, two at most. On the hand-built corridor (src/testing/levels.ts), its T. rex the big one.
 */
import { describe, expect, it } from 'vitest'
import type { ActorAttention, AnimalTickInput, AnimalTickResult, HeadlineState, PlayerState } from '../../../contract/breach.ts'
import { IDLE_INPUT } from '../../../contract/breach.ts'
import type { BreachLevel, LevelPack } from '../../../contract/level.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { BIG_ONE, REACH } from '../../data/animals.ts'
import { BAND_05 } from '../../data/frontBack.ts'
import { JOB } from '../../data/breach.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { cellCentreWorld, cellOfWorld, packId, seedOf, tickOf } from '../../ids.ts'
import { distance } from '../../geom/vec2.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../../testing/parks.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { IGNORING, bigOneHears, sirenWakes, stepAnimals } from './step.ts'
import { penCentre, spawnActors, startHeadline } from './spawn.ts'

const plain = corridorLevel()
const level: BreachLevel = { ...plain, bigOne: { pen: plain.headline.pen, species: 'tyrannosaurus' } }
const home = startHeadline(level)
const you = corridorBreachState(level).player
const at = (x: number, y: number, over: Partial<PlayerState> = {}): PlayerState => ({ ...you, at: corridorPoint(x, y), ...over })
const inStation = at(10, 10, { inside: cell(10, 10) })
const door = cellCentreWorld(level.strongpointStep, level.cellWorldMetres)

function input(over: Partial<AnimalTickInput>): AnimalTickInput {
  return { tick: tickOf(0), player: you, shotFrom: null, shotHit: null, noises: [], actors: [], attention: [], headline: home, walkedCells: 0, doorGrace: false, lit: false, ...over }
}

/** Steps `ticks` ticks from tick `from`, threading the headline; `each` adds to one tick's input. */
function run(lvl: BreachLevel, headline: HeadlineState, player: PlayerState, ticks: number, each: (t: number) => Partial<AnimalTickInput> = () => ({}), from = 0) {
  const results: AnimalTickResult[] = []
  let h = headline
  for (let t = from; t < from + ticks; t++) {
    const r = stepAnimals(lvl, input({ tick: tickOf(t), headline: h, player, ...each(t) }))
    results.push(r)
    h = r.headline
  }
  return { results, headline: h, events: results.flatMap((r) => r.events), hits: results.flatMap((r) => r.hits) }
}

const job = corridorPoint(12, 10)

describe('05 rule 8: the big one hears horns', () => {
  it('from the second socket on, within BIG_ONE.hearMetres, it comes to the horn, calling; not before, not farther, not with none', () => {
    expect(distance(home.at, job)).toBeLessThan(BIG_ONE.hearMetres)
    expect(bigOneHears(level, home, tickOf(0), job, BIG_ONE.hearsFromSocket - 1, false)).toEqual({ headline: home, events: [] })
    const heard = bigOneHears(level, home, tickOf(0), job, BIG_ONE.hearsFromSocket, false)
    expect(heard.headline).toMatchObject({ phase: 'called', goal: job })
    expect(heard.events).toEqual([{ kind: 'bigOneCalls', from: home.at }])
    const far = { x: home.at.x + BIG_ONE.hearMetres + 1, z: home.at.z }
    expect(bigOneHears(level, home, tickOf(0), far, 3, false).events).toEqual([])
    expect(bigOneHears(plain, home, tickOf(0), job, 3, false).events).toEqual([])
  })

  it('it searches where the horn was for BIG_ONE.searchSeconds, then goes home; a station is safe', () => {
    const called = bigOneHears(level, home, tickOf(0), job, 2, false).headline
    const r = run(level, called, inStation, 120 * TICK_HZ)
    const arrived = r.results.findIndex((x) => x.headline.until !== undefined)
    expect(arrived).toBeGreaterThan(0)
    expect(distance(r.results[arrived]!.headline.at, job)).toBeLessThanOrEqual(REACH.largeMetres + 1e-9)
    const until = r.results[arrived]!.headline.until as number
    expect(until - arrived).toBe(BIG_ONE.searchSeconds * TICK_HZ)
    expect(r.results[until - 1]!.headline.phase).toBe('called')
    expect(r.results[until]!.headline.phase).toBe('away')
    expect(r.events.some((e) => e.kind === 'strikeStart')).toBe(false)
    expect(r.hits).toEqual([])
  })

  // Round twenty-one (the quiet wait): a player who waited it out sees and hears it give up; the event says so, once.
  it('giving up its search it says so once, from where it stood, toward its pen (bigOneLeaves)', () => {
    const called = bigOneHears(level, home, tickOf(0), job, 2, false).headline
    const r = run(level, called, inStation, 120 * TICK_HZ)
    const leaves = r.events.filter((e) => e.kind === 'bigOneLeaves')
    expect(leaves).toHaveLength(1)
    const at = r.results.findIndex((x) => x.events.some((e) => e.kind === 'bigOneLeaves'))
    expect(r.results[at]!.headline.phase).toBe('away')
    expect(leaves[0]).toEqual({ kind: 'bigOneLeaves', from: r.results[at - 1]!.headline.at, home: penCentre(level, level.bigOne!.pen) })
  })

  it('a night with no big one keeps it at home whatever you do', () => {
    const r = run(plain, home, at(10, 7), 10 * TICK_HZ, () => ({ shotBigOne: true }))
    expect(r.headline).toEqual(home)
    expect(r.events).toEqual([])
  })
})

describe('05 rule 8: the charge', () => {
  const searching: HeadlineState = { ...home, phase: 'called', goal: corridorPoint(8, 8), at: corridorPoint(8, 9) }
  const standing = at(8, 10)

  it('it charges when it sees you within 05 rule 4\'s sight, and a station ends the charge: it searches where it lost you', () => {
    // 24 m off: past its sight in the dark (HUNTER_SIGHT.darkMetres), within it in the light.
    expect(stepAnimals(level, input({ headline: searching, player: standing })).events).toEqual([])
    const seen = stepAnimals(level, input({ headline: searching, player: standing, lit: true }))
    expect(seen.events).toContainEqual({ kind: 'strikeStart', from: searching.at })
    expect(seen.headline).toMatchObject({ phase: 'striking', hits: 0 })
    const safe = stepAnimals(level, input({ tick: tickOf(1), headline: seen.headline, player: inStation }))
    expect(safe.events).toContainEqual({ kind: 'strikeEnd', why: 'station' })
    expect(safe.headline).toMatchObject({ phase: 'called', goal: seen.headline.at })
    expect(safe.hits).toEqual([])
  })

  it('three hits turn it home to rest BIG_ONE.restSeconds, deaf to horns until then', () => {
    const striking: HeadlineState = { ...home, phase: 'striking', hits: 0, at: corridorPoint(8, 5) }
    const shots = new Set([0, 10, 20])
    const r = run(level, striking, standing, 21, (t) => (shots.has(t) ? { shotBigOne: true } : {}))
    expect(r.events).toContainEqual({ kind: 'strikeEnd', why: 'turned' })
    expect(r.hits).toEqual([])
    expect(r.headline).toMatchObject({ phase: 'away', until: 20 + BIG_ONE.restSeconds * TICK_HZ })
    expect(bigOneHears(level, r.headline, tickOf(100), job, 4, false).events).toEqual([])
    expect(bigOneHears(level, r.headline, tickOf(20 + BIG_ONE.restSeconds * TICK_HZ), job, 4, false).events).toHaveLength(1)
  })

  // Round twenty (actors' 13:58Z (2)): the view draws a turned big one limping from the tick it turned until it is home.
  it('turned, it carries turnedAt, the tick three hits turned it, until it is home; whole after', () => {
    const striking: HeadlineState = { ...home, phase: 'striking', hits: 0, at: corridorPoint(8, 5) }
    const shots = new Set([0, 10, 20])
    const turned = run(level, striking, standing, 21, (t) => (shots.has(t) ? { shotBigOne: true } : {}))
    expect(turned.headline.turnedAt).toBe(20)
    const rest = BIG_ONE.restSeconds * TICK_HZ
    const walking = run(level, turned.headline, standing, rest + 5, () => ({}), 21)
    expect(walking.headline.phase).toBe('away')
    expect(walking.headline.turnedAt).toBe(20)
    const back = run(level, walking.headline, inStation, 120 * TICK_HZ, () => ({}), 21 + rest + 5)
    expect(distance(back.headline.at, penCentre(level, level.bigOne!.pen))).toBeLessThan(0.01)
    expect(back.headline.turnedAt).toBeUndefined()
    // Never turned: never carries it.
    expect(run(level, home, standing, 5).headline.turnedAt).toBeUndefined()
  })

  // 05 rule 3, Addendum 15 (the owner, 2026-12-19: "yes you can take a hit yourself." and "Larger threats are stunned and
  // damaged but not killed."): its hit on you well hurts and it goes home to rest; on you hurt a man steps in (strikeEnd
  // 'member') and breach-core lays it down stunned (hits.test.ts).
  it('reaching you, a hit lands and it goes home to rest where it struck: \'hurt\' on you well, \'member\' on you hurt', () => {
    const striking: HeadlineState = { ...home, phase: 'striking', hits: 2, at: corridorPoint(9, 10) }
    for (const [landing, why] of [['hurts', 'hurt'], ['saves', 'member']] as const) {
      const r = run(level, striking, standing, 10 * TICK_HZ, () => ({ landing }))
      expect(r.hits[0]).toEqual({ by: 'headline', at: expect.any(Object), cause: { kind: 'headline' }, large: true })
      expect(r.hits).toHaveLength(1)
      const fed = r.results.findIndex((x) => x.hits.length > 0)
      expect(r.results[fed]!.events).toContainEqual({ kind: 'strikeEnd', why })
      expect(r.results[fed]!.headline).toMatchObject({ phase: 'away', until: fed + BIG_ONE.restSeconds * TICK_HZ })
      expect(r.headline.at).toEqual(r.results[fed]!.headline.at)
    }
  })

  it('Addendum 15: a big one under the spell of its hurting hit lands nothing; damaged, two hits turn it', () => {
    const striking: HeadlineState = { ...home, phase: 'striking', hits: 2, at: corridorPoint(9, 10) }
    const spelled = run(level, striking, standing, 2 * TICK_HZ, () => ({ spell: { by: 'headline', pack: null, until: tickOf(10 ** 6) } }))
    expect(spelled.hits).toEqual([])
    const damaged: HeadlineState = { ...home, phase: 'striking', hits: 0, damaged: true, at: corridorPoint(8, 5) }
    const shots = new Set([0, 10])
    const r = run(level, damaged, standing, 11, (t) => (shots.has(t) ? { shotBigOne: true } : {}))
    expect(r.events).toContainEqual({ kind: 'strikeEnd', why: 'turned' })
  })

  it('05 rule 2: the rifle kills nothing larger: a round that hits it at home brings it on', () => {
    const r = stepAnimals(level, input({ headline: home, player: standing, shotBigOne: true }))
    expect(r.headline).toMatchObject({ phase: 'striking', hits: 1 })
  })

  it('a round fired at it in the breach hits it (`shot.bigOne`)', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const big = { ...home, phase: 'striking' as const, hits: 0, at: corridorPoint(8, 8) }
    const breach = { ...corridorBreachState(level), headline: big, player: { ...at(8, 10), yaw: 0 } }
    const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk: riskOf(PLANS.THRILL_SEEKER), level, breach }
    const next = advanceBreach(act, { ...IDLE_INPUT, fire: true })
    if (!next.ok || next.state.act !== 'breach') throw new Error('refused')
    expect(next.events).toContainEqual(expect.objectContaining({ kind: 'shot', hit: null, bigOne: true }))
    expect(next.state.breach.headline.hits).toBe(1)
  })
})

describe('05 rule 11: the siren', () => {
  it('the last socket sends it to the shelter\'s door, feeding or not; it waits there BIG_ONE.doorWaitSeconds and wanders home; no horn calls it after', () => {
    const feeding: HeadlineState = { ...home, until: tickOf(10_000) }
    const siren = bigOneHears(level, feeding, tickOf(0), job, 4, true)
    expect(siren.headline).toMatchObject({ phase: 'called', goal: door, siren: true })
    expect(siren.events).toEqual([{ kind: 'bigOneCalls', from: home.at }])
    expect(bigOneHears(level, siren.headline, tickOf(1), job, 5, false).events).toEqual([])
    const r = run(level, siren.headline, inStation, 150 * TICK_HZ)
    const arrived = r.results.findIndex((x) => x.headline.until !== undefined)
    expect(distance(r.results[arrived]!.headline.at, door)).toBeLessThanOrEqual(REACH.largeMetres + 1e-9)
    expect((r.results[arrived]!.headline.until as number) - arrived).toBe(BIG_ONE.doorWaitSeconds * TICK_HZ)
    expect(r.headline).toMatchObject({ phase: 'away', siren: true })
    const charging: HeadlineState = { ...home, phase: 'striking', hits: 1 }
    expect(bigOneHears(level, charging, tickOf(0), job, 4, true).headline).toEqual({ ...charging, siren: true })
  })

  it(`it wakes the sleeping packs near your way home, nearest first, ${BAND_05.sirenWakes} at most, to wait beside it`, () => {
    const pack = plain.packs[0] as LevelPack
    const raptors = (id: number, x: number, y: number): LevelPack => ({ ...pack, id: packId(id), cell: cell(x, y), species: 'velociraptor', strength: 2, count: 2 })
    // The way home from (7, 10) runs round the station by row 9 to the door's step (14, 10): pack 2 feeds on it,
    // pack 1 a cell off, pack 0 a cell and a half off the step, pack 3 far away.
    const lvl: BreachLevel = { ...level, packs: [raptors(0, 13, 11), raptors(1, 9, 8), raptors(2, 11, 9), raptors(3, 25, 18)] }
    const actors = spawnActors(lvl)
    const attention: ActorAttention[] = actors.map(() => IGNORING)
    const woke = sirenWakes(lvl, actors, attention, corridorPoint(7, 10))
    const wokenPacks = new Set(woke.actors.filter((a) => a.mode === 'search').map((a) => a.pack))
    expect([...wokenPacks].sort()).toEqual([packId(1), packId(2)])
    for (const a of woke.actors.filter((x) => x.mode === 'search')) {
      expect(a.timer).toBe(BIG_ONE.sirenWokenSeconds)
      const way = cellOfWorld(a.searchAt!, lvl.cellWorldMetres)!
      expect(cellCentreWorld(way, lvl.cellWorldMetres)).toEqual(a.searchAt)
      expect(distance(a.searchAt!, a.at)).toBeLessThanOrEqual(JOB.earshotMetres)
      expect(woke.attention[a.id]).toMatchObject({ state: 'warning', by: 'shot' })
    }
    // A pack already awake is not counted among the sleeping.
    const awake = attention.map((x, i) => (actors[i]?.pack === packId(1) ? { ...x, state: 'warning' as const } : x))
    expect(new Set(sirenWakes(lvl, actors, awake, corridorPoint(7, 10)).actors.filter((a) => a.mode === 'search').map((a) => a.pack))).toEqual(new Set([packId(0), packId(2)]))
    expect(penCentre(lvl, lvl.headline.pen)).toEqual(home.at)
  })
})
