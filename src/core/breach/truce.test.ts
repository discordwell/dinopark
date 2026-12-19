/**
 * R43, R54: the truce. Every animal or pack starts ignoring you; a loud act makes what hears it
 * hostile for a time; a quiet player is left alone, though a large animal still hurts what blunders
 * into it. What stands: a relay's hold wakes its packs (R19, now by its noise; rulings.test.ts).
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type ActorAttention, type AnimalTickInput, type BreachState, type Noise, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HUNTER_SIGHT, TRUCE } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { JOB } from '../data/breach.ts'
import { packId, seedOf, tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { corridorBreachState, corridorLevel, corridorPoint, corridorWithAnimal } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING, stepAnimals } from './animals/step.ts'
import { startBreach } from './start.ts'

const level = corridorLevel()
const m = level.cellWorldMetres
const player = corridorBreachState(level).player
const at = (x: number, y: number, over: Partial<PlayerState> = {}): PlayerState => ({ ...player, at: corridorPoint(x, y), ...over })
/** The corridor with its pack at (12, 10) made velociraptors: R72 leaves the compies out of every loud act. */
const raptors: BreachLevel = { ...level, packs: level.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
/** The raptor pack at (12, 10) and a second one at (17, 10). */
const twoPacks: BreachLevel = { ...raptors, packs: [...raptors.packs, { ...(raptors.packs[0] as BreachLevel['packs'][number]), id: packId(1), cell: cell(17, 10) }] }

function base(lvl: BreachLevel, over: Partial<AnimalTickInput>): AnimalTickInput {
  const actors = over.actors ?? spawnActors(lvl)
  return {
    tick: tickOf(0),
    player,
    shotFrom: null,
    shotHit: null,
    flareThrown: null,
    noises: [],
    actors,
    attention: actors.map(() => IGNORING),
    headline: startHeadline(lvl),
    activeFlares: [],
    walkedCells: 0,
    doorGrace: false,
    lit: false,
    ...over,
  }
}

/** Ticks the animals, threading actors and attention; `each` adds to every tick's input. */
function run(lvl: BreachLevel, start: Partial<AnimalTickInput>, ticks: number, each: (t: number) => Partial<AnimalTickInput> = () => ({})) {
  let i = base(lvl, start)
  const events = []
  const hits = []
  for (let t = 0; t < ticks; t++) {
    const r = stepAnimals(lvl, { ...i, tick: tickOf(t), ...each(t), noises: t === 0 ? i.noises : (each(t).noises ?? []) })
    events.push(...r.events)
    hits.push(...r.hits)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, activeFlares: r.activeFlares }
  }
  return { actors: i.actors, attention: i.attention, events, hits }
}

const noise = (kind: Noise['kind'], x: number, y: number): Noise => ({ kind, at: corridorPoint(x, y), cells: TRUCE.noise[kind].cells })
const statesOf = (attention: readonly ActorAttention[]) => attention.map((a) => a.state)

describe('R43: the truce is the resting state', () => {
  test('every animal starts ignoring you', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const real = generateBreachLevel(park, risk, seedOf(1))
    const b = startBreach(park, risk, real)
    expect(b.attention).toHaveLength(b.actors.length)
    expect(b.attention.every((a) => a.state === 'ignoring')).toBe(true)
  })

  test('a quiet player walking right past a feeding pack is left alone', () => {
    // From (10, 10) to (14, 10), through the pack at (12, 10), at a walk.
    const r = run(level, { player: at(10, 10) }, 8 * 4 * TICK_HZ, (t) => ({ player: { ...player, at: { x: corridorPoint(10, 10).x + (t / TICK_HZ) * 3, z: corridorPoint(10, 10).z } } }))
    expect(r.events.some((e) => e.kind === 'packAlerted')).toBe(false)
    expect(r.hits).toEqual([])
    expect(statesOf(r.attention).every((s) => s === 'ignoring')).toBe(true)
  })
})

describe('R54: loud acts', () => {
  // 05 rule 5: "A shot wakes the nearest sleeping pack in earshot. Stand, and it comes now; walk on, and it waits
  // where the shot was." A shot is heard 48 m off (2 cells).
  test('a shot wakes the nearest pack in its 48 m, which comes to where it was fired, warning; a pack beyond hears nothing', () => {
    expect(TRUCE.noise.shot.cells * level.cellWorldMetres).toBe(48)
    const r = run(twoPacks, { player: at(10, 10), noises: [noise('shot', 10, 10)] }, 1)
    const actors = spawnActors(twoPacks)
    const near = actors.filter((a) => a.pack === packId(0)).map((a) => r.attention[a.id]?.state)
    const far = actors.filter((a) => a.pack === packId(1)).map((a) => r.attention[a.id]?.state)
    expect(near).toEqual(['warning', 'warning', 'warning'])
    expect(r.attention[0]?.by).toBe('shot')
    expect(r.actors.slice(0, 3).every((a) => a.mode === 'search' && a.searchAt?.x === corridorPoint(10, 10).x)).toBe(true)
    expect(far).toEqual(['ignoring', 'ignoring', 'ignoring'])
    // Stood your ground (hidden in the station, where you fired): it comes when its warning runs out.
    const ticks = Math.round((TRUCE.wakeWarnSeconds + 0.2) * TICK_HZ)
    const stood = run(twoPacks, { player: at(10, 10, { inside: cell(10, 10) }), noises: [noise('shot', 10, 10)] }, ticks)
    expect(statesOf(stood.attention.slice(0, 3))).toEqual(['hostile', 'hostile', 'hostile'])
    // Walked on (out of its sight, past TRUCE.standMetres from the shot): it waits where the shot was.
    const away = { ...at(10, 10, { inside: cell(10, 10) }), at: { x: corridorPoint(10, 10).x, z: corridorPoint(10, 10).z - TRUCE.standMetres - 4 } }
    const walked = run(twoPacks, { player: at(10, 10, { inside: cell(10, 10) }), noises: [noise('shot', 10, 10)] }, ticks, (t) => (t > 0 ? { player: away } : {}))
    expect(statesOf(walked.attention.slice(0, 3))).toEqual(['warning', 'warning', 'warning'])
    expect(walked.actors.slice(0, 3).every((a) => a.mode === 'search')).toBe(true)
  })

  test('a sprint is heard close by; a walk is not', () => {
    const ran = run(raptors, { player: at(11, 10), noises: [noise('sprint', 11, 10)] }, 1)
    expect(statesOf(ran.attention).every((s) => s === 'warning')).toBe(true)
    const walked = run(raptors, { player: at(11, 10) }, 1)
    expect(statesOf(walked.attention).every((s) => s === 'ignoring')).toBe(true)
  })

  // Round ten, stranger H (sprawling, unarmed): ran down the road as the opening taught, and a pack that
  // was leaving H alone took four of the detail and H in 40 s, three times in twenty minutes.
  test('unarmed, a sprint is answered by a warning you can heed: stop and it lapses; keep on past TRUCE.heedSeconds and it comes', () => {
    expect(TRUCE.heedSeconds).toBeGreaterThanOrEqual(TRUCE.warnBeforeAttackSeconds)
    expect(TRUCE.heedSeconds).toBeLessThan(TRUCE.wakeWarnSeconds)
    const lapse = Math.round((TRUCE.wakeWarnSeconds + 0.5) * TICK_HZ)
    const heeded = run(raptors, { player: at(11, 10), noises: [noise('sprint', 11, 10)], unarmed: true }, lapse)
    expect(statesOf(heeded.attention).every((s) => s === 'ignoring')).toBe(true)
    expect(heeded.hits).toEqual([])
    const again = Math.round((TRUCE.heedSeconds + 0.1) * TICK_HZ)
    const keptOn = run(raptors, { player: at(11, 10), noises: [noise('sprint', 11, 10)], unarmed: true }, again + 2, (t) => (t === again ? { noises: [noise('sprint', 11, 10)] } : {}))
    expect(statesOf(keptOn.attention)).toEqual(['hostile', 'hostile', 'hostile'])
    // Too soon to have heard the hiss: a second footfall inside heedSeconds does not turn it.
    const soon = run(raptors, { player: at(11, 10), noises: [noise('sprint', 11, 10)], unarmed: true }, 12, (t) => (t === 10 ? { noises: [noise('sprint', 11, 10)] } : {}))
    expect(statesOf(soon.attention)).toEqual(['warning', 'warning', 'warning'])
    // Armed, the warning turns by itself, as before.
    const armed = run(raptors, { player: at(11, 10), noises: [noise('sprint', 11, 10)] }, lapse)
    expect(statesOf(armed.attention)).toEqual(['hostile', 'hostile', 'hostile'])
  })

  // R115 (2026-12-18) amends R87: the horn sounds when the hold begins, not when the relay comes on.
  test('the tick makes the noises: a shot, a sprint, a flare, a pulled job\'s horn (05 rule 6: the pull itself is quiet); R63: a station door is quiet', () => {
    const b: BreachState = { ...corridorBreachState(level), player: at(9, 10, { yaw: -Math.PI / 2 }) }
    const act = (over: Partial<BreachState>): BreachAct => ({ version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: { ...b, ...over } })
    const kinds = (a: BreachAct, input = IDLE_INPUT): string[] => {
      const next = advanceBreach(a, input)
      if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
      return next.state.breach.noises.map((n) => n.kind)
    }
    expect(kinds(act({}))).toEqual([])
    expect(kinds(act({}), { ...IDLE_INPUT, moveZ: 1 })).toEqual([])
    expect(kinds(act({}), { ...IDLE_INPUT, fire: true })).toEqual(['shot'])
    expect(kinds(act({}), { ...IDLE_INPUT, moveZ: 1, sprint: true })).toEqual(['sprint'])
    expect(kinds(act({}), { ...IDLE_INPUT, flare: true })).toEqual(['flare'])
    // 05 rule 6: a pull is quiet; its horn blasts from the tick after it is pulled, once a pack in earshot (rulings.test.ts).
    expect(kinds(act({ player: at(12, 10) }), { ...IDLE_INPUT, use: true })).toEqual([])
    expect(kinds(act({ player: at(12, 10), relayProgress: [JOB.pullSeconds - 1 / TICK_HZ] }), { ...IDLE_INPUT, use: true })).toEqual([])
    expect(kinds(act({ player: at(12, 10), horn: { at: at(12, 10).at, left: 1, next: b.tick } }))).toEqual(['relay'])
    // R63: walking east from the station's doorstep into it makes no noise (a station door once woke packs 34 m off).
    const doorstep = { ...corridorPoint(10, 10), x: corridorPoint(10, 10).x - m / 2 - 0.05 }
    const going = act({ player: { ...player, at: doorstep, yaw: -Math.PI / 2 } })
    const next = advanceBreach(going, { ...IDLE_INPUT, moveZ: 1 })
    expect(next.ok && next.state.act === 'breach' && next.state.breach.player.inside).toBe(cell(10, 10))
    expect(kinds(going, { ...IDLE_INPUT, moveZ: 1 })).toEqual([])
  })

  test('with no new cause, hostility runs out and the pack goes back to feeding', () => {
    // You shoot and step into the station: the pack comes, loses you, and after the shot's time ignores you again.
    const safe = at(10, 10, { inside: cell(10, 10) })
    const seconds = TRUCE.noise.shot.seconds
    // 05 rule 5: fired from where you stand, so it comes.
    const r = run(raptors, { player: safe, noises: [noise('shot', 10, 10)] }, Math.round((TRUCE.wakeWarnSeconds + seconds + 1) * TICK_HZ))
    expect(statesOf(r.attention).every((s) => s === 'ignoring')).toBe(true)
    expect(r.actors.every((a) => a.mode === 'feeding')).toBe(true)
    const early = run(raptors, { player: safe, noises: [noise('shot', 10, 10)] }, Math.round((TRUCE.wakeWarnSeconds + seconds - 1) * TICK_HZ))
    expect(statesOf(early.attention).every((s) => s === 'hostile')).toBe(true)
  })
})

describe('R73: one act wakes one thing', () => {
  /** Two raptor packs both within a shot's reach of (14, 10): the corridor's at (12, 10), 2 cells off, and one at (15, 10), 1 cell off. */
  const both: BreachLevel = { ...raptors, packs: [...raptors.packs, { ...(raptors.packs[0] as BreachLevel['packs'][number]), id: packId(1), cell: cell(15, 10) }] }
  const byPack = (r: { attention: readonly ActorAttention[] }, pack: number) => spawnActors(both).filter((a) => a.pack === packId(pack)).map((a) => r.attention[a.id]?.state)

  test('of two packs that hear a shot, only the nearer wakes', () => {
    const r = run(both, { player: at(14, 10, { inside: cell(10, 10) }), noises: [noise('shot', 14, 10)] }, 1)
    expect(byPack(r, 1)).toEqual(['warning', 'warning', 'warning'])
    expect(byPack(r, 0)).toEqual(['ignoring', 'ignoring', 'ignoring'])
  })

  // 05 rule 5 (over R73's "wakes nobody new while one is awake"): every shot wakes the nearest pack still asleep.
  test('a second shot while the first pack is awake wakes the next pack in earshot', () => {
    const shots = (t: number): Partial<AnimalTickInput> => ({ noises: t === TICK_HZ ? [noise('shot', 14, 10)] : [] })
    const r = run(both, { player: at(14, 10, { inside: cell(10, 10) }), noises: [noise('shot', 14, 10)] }, TICK_HZ - 1, shots)
    expect(byPack(r, 1)).toEqual(['warning', 'warning', 'warning'])
    expect(byPack(r, 0)).toEqual(['ignoring', 'ignoring', 'ignoring'])
    const again = run(both, { player: at(14, 10, { inside: cell(10, 10) }), actors: r.actors, attention: r.attention, noises: [noise('shot', 14, 10)] }, 1)
    expect(byPack(again, 0)).toEqual(['warning', 'warning', 'warning'])
  })

  test('the pack you hit wakes at once, and no other wakes; R81: it warns before it turns', () => {
    const target = spawnActors(both).find((a) => a.pack === packId(0))
    const shot = { player: at(14, 10, { inside: cell(10, 10) }), shotHit: target?.id ?? null, noises: [noise('shot', 14, 10)] }
    const r = run(both, shot, 1)
    expect(byPack(r, 0)).toEqual(['warning', 'warning', 'warning'])
    expect(r.attention[target?.id ?? 0]?.by).toBe('shot')
    expect(byPack(r, 1)).toEqual(['ignoring', 'ignoring', 'ignoring'])
    expect(byPack(run(both, shot, Math.round(TRUCE.warnBeforeAttackSeconds * TICK_HZ) - 2), 0)).toEqual(['warning', 'warning', 'warning'])
    expect(byPack(run(both, shot, Math.round(TRUCE.warnBeforeAttackSeconds * TICK_HZ) + 2), 0)).toEqual(['hostile', 'hostile', 'hostile'])
  })
})

describe('R72: the small ones never hunt you for noise', () => {
  const loud = ['shot', 'sprint', 'flare', 'relay'] as const
  test.each(loud)('a %s beside a compy pack scatters it from where it was, and it never turns on you', (kind) => {
    const r = run(level, { player: at(11, 10), noises: [noise(kind, 11, 10)] }, 1)
    expect(statesOf(r.attention).every((s) => s === 'ignoring')).toBe(true)
    expect(r.events.some((e) => e.kind === 'packAlerted')).toBe(false)
    const scattered = r.events.flatMap((e) => (e.kind === 'scatter' ? [e] : []))
    expect(scattered.map((e) => e.actor).sort()).toEqual(spawnActors(level).map((a) => a.id))
    expect(scattered.every((e) => e.noise === kind && e.from.x === corridorPoint(11, 10).x)).toBe(true)
    expect(r.actors.every((a) => a.mode === 'flee')).toBe(true)
  })

  test('scattered, they run away from the act, then go back to their food; nobody is hurt', () => {
    const start = spawnActors(level)
    const from = corridorPoint(11, 10)
    const fled = run(level, { player: at(11, 10), noises: [noise('shot', 11, 10)] }, 2 * TICK_HZ)
    fled.actors.forEach((a, i) => expect(distance(a.at, from)).toBeGreaterThan(distance((start[i] as typeof a).at, from) + 5))
    const back = run(level, { player: at(9, 10), noises: [noise('shot', 11, 10)] }, 20 * TICK_HZ)
    expect(back.actors.every((a) => a.mode === 'feeding')).toBe(true)
    expect(back.hits).toEqual([])
  })

  test('a compy you shoot scatters with its pack; it does not come for you', () => {
    const actors = spawnActors(level)
    const r = run(level, { player: at(10, 10), shotFrom: at(10, 10).at, shotHit: actors[0]?.id ?? null, noises: [noise('shot', 10, 10)] }, 3 * TICK_HZ)
    expect(r.events.some((e) => e.kind === 'packAlerted' || e.kind === 'leap')).toBe(false)
    expect(statesOf(r.attention).every((s) => s === 'ignoring')).toBe(true)
  })

  test('a gallimimus flock scatters from a shot too', () => {
    const flock = corridorWithAnimal('gallimimus', 'loose')
    const p = { ...player, at: { x: 22 * m, z: 14 * m - 2 * m } }
    const r = run(flock, { player: p, noises: [{ kind: 'shot', at: p.at, cells: TRUCE.noise.shot.cells }] }, 1)
    expect(r.events.some((e) => e.kind === 'scatter')).toBe(true)
    expect(statesOf(r.attention).every((s) => s === 'ignoring')).toBe(true)
  })
})

describe('R54: large animals under the truce', () => {
  const lvl = corridorWithAnimal('triceratops', 'loose')
  const penMiddle = { x: 22 * m, z: 14 * m }

  test('an ignoring triceratops lets you stand in its territory in plain sight', () => {
    const r = run(lvl, { player: { ...player, at: { x: penMiddle.x, z: penMiddle.z - 3 * m } } }, 15 * TICK_HZ)
    expect(r.events.some((e) => e.kind === 'charge')).toBe(false)
    expect(r.hits).toEqual([])
  })

  test('but it hurts what blunders into it', () => {
    const actors = spawnActors(lvl)
    const close = { ...player, at: { x: (actors[0]?.at.x ?? 0) + TRUCE.blunderMetres - 1, z: actors[0]?.at.z ?? 0 } }
    const r = run(lvl, { player: close }, 15 * TICK_HZ, () => ({ player: close }))
    expect(r.events.some((e) => e.kind === 'charge')).toBe(true)
  })

  // R73: a loud act wakes the nearest hunter that hears it; a plant-eater only hurts what blunders into it.
  test('a shot in its ground does not turn it on you', () => {
    const p = { ...player, at: { x: penMiddle.x, z: penMiddle.z - 3 * m } }
    const r = run(lvl, { player: p, noises: [{ kind: 'shot', at: p.at, cells: TRUCE.noise.shot.cells }] }, 15 * TICK_HZ)
    expect(r.events.some((e) => e.kind === 'charge')).toBe(false)
    expect(statesOf(r.attention).every((s) => s === 'ignoring')).toBe(true)
  })
})

// Regression (the oracle's 00:34Z, compact night 1, skilled): a pack rose and lay down every tick for 25 s, its sight
// clock crossing the warning mark on the ticks you stepped nearer and back under it on the ticks you stepped away.
describe('05 rule 4: a risen pack settles only when its clock has run back to nothing', () => {
  test('walking past a raptor pack at the edge of its rise, it rises once and stays risen until you are gone', () => {
    // Standing 10 m off in its sight, its clock passes the warning mark; then each tick you step nearer, then away.
    const near = { ...player, at: { x: corridorPoint(12, 10).x - 10, z: corridorPoint(12, 10).z } }
    const rise = run(raptors, { player: near }, Math.round(HUNTER_SIGHT.warnSeconds * TICK_HZ))
    expect(new Set(statesOf(rise.attention))).toEqual(new Set(['warning']))
    const back = { ...near, at: { x: near.at.x - 0.1, z: near.at.z } }
    let dance = { actors: rise.actors, attention: rise.attention }
    const seen = new Set<string>()
    for (let t = 0; t < 30; t++) {
      dance = run(raptors, { player: t % 2 === 0 ? back : near, from: t % 2 === 0 ? near.at : back.at, actors: dance.actors, attention: dance.attention }, 1)
      for (const s of statesOf(dance.attention)) seen.add(s)
    }
    expect(seen).toEqual(new Set(['warning']))
    // Backing away all the way, its clock runs back to nothing and it settles.
    const gone = at(6, 10)
    const settle = run(raptors, { player: gone, from: near.at, actors: dance.actors, attention: dance.attention }, Math.ceil((HUNTER_SIGHT.hostileSeconds / HUNTER_SIGHT.backRate) * TICK_HZ) + 2, () => ({ from: near.at }))
    expect(new Set(statesOf(settle.attention))).toEqual(new Set(['ignoring']))
  })
})
