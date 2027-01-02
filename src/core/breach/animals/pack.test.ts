/**
 * lane/pack, 2026-12-19: the second fight (notes/design/round-6/pack.md; 07 rule 18): a round before the leap wounds, one in
 * the leap kills, the pair runs, keeps its distance in view and follows, and comes in only on easy prey, after its rise and a
 * second in the frame. Today's fight is untouched when the night has not chosen it.
 */
import { describe, expect, it } from 'vitest'
import type { Actor, ActorAttention, AnimalTickInput, BreachState, PlayerState } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import type { ActorId } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../../testing/parks.ts'
import { HUNTER_SIGHT, STRIKE_WARNING, TRUCE, WOUND } from '../../data/animals.ts'
import { NIGHT_PRINT } from '../../data/look.ts'
import { PLAYER } from '../../data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { packId, penId, seedOf, tickOf } from '../../ids.ts'
import { breachView } from '../../view/firstPersonView.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { IGNORING, stepAnimals } from './step.ts'
import { feedingSpot, spawnActors, startHeadline } from './spawn.ts'
import { packEventsOf, preyOf, stepPackAnimals, type Prey } from './pack.ts'

const EAST = -Math.PI / 2
const NOT_EASY: Prey = { empty: false, hurt: false }
const EMPTY: Prey = { empty: true, hurt: false }

/** The corridor with a raptor pair on open ground at (14, 14), and a second pair at (17, 15) when asked. */
function pairsLevel(second = false): BreachLevel {
  const base = corridorLevel()
  const pair = (id: number, x: number, y: number) => ({ id: packId(id), cell: cell(x, y), species: 'velociraptor' as const, behaviour: 'feeding' as const, strength: 2 as const, count: 2, cause: { kind: 'feeding' as const, site: 'lab' as const, view: null } })
  return { ...base, packs: second ? [pair(0, 14, 14), pair(1, 17, 15)] : [pair(0, 14, 14)] }
}

const player = (at: Vec2, yaw = EAST): PlayerState => ({ ...corridorBreachState().player, at, yaw })

function inputOf(level: BreachLevel, actors: readonly Actor[], attention: readonly ActorAttention[], p: PlayerState, tick: number, shotHit: ActorId | null = null): AnimalTickInput {
  return {
    tick: tickOf(tick), player: p, from: p.at, shotFrom: shotHit === null ? null : p.at, shotHit, noises: shotHit === null ? [] : [{ kind: 'shot', at: p.at, cells: TRUCE.noise.shot.cells }],
    actors, attention, headline: startHeadline(level), walkedCells: 0, doorGrace: false, lit: false,
  }
}

/** The pair coming at you: stalking, hostile, 10 m east of a player at (12, 14) facing it. */
function hunting(level: BreachLevel): { actors: Actor[]; attention: ActorAttention[]; p: PlayerState } {
  const p = player(corridorPoint(12, 14))
  const actors = spawnActors(level).map((a, k) => (a.pack === packId(0) ? { ...a, at: { x: p.at.x + 10, z: p.at.z + (k - 0.5) * 2 }, mode: 'stalk' as const, timer: 0 } : a))
  const attention = actors.map((a): ActorAttention => (a.pack === packId(0) ? { state: 'hostile', seconds: 30, by: 'sight', noticed: 5, warned: 3 } : IGNORING))
  return { actors, attention, p }
}

/** Steps the animals `seconds` under the second fight, the player at `p(t)`, the prey `prey(t)`; each tick's result to `see`. */
function play(level: BreachLevel, start: { actors: Actor[]; attention: ActorAttention[] }, seconds: number, p: (t: number) => PlayerState, prey: (t: number) => Prey, see?: (r: ReturnType<typeof stepAnimals>, t: number, me: PlayerState) => void, from = 0) {
  let { actors, attention } = start
  for (let t = from; t < from + seconds * TICK_HZ; t++) {
    const me = p(t)
    const r = stepPackAnimals(level, inputOf(level, actors, attention, me, t), 'wound', prey(t))
    see?.(r, t, me)
    actors = [...r.actors]
    attention = [...r.attention]
  }
  return { actors, attention }
}

const offLookDegrees = (me: PlayerState, at: Vec2): number => {
  const toward = Math.atan2(-(at.x - me.at.x), -(at.z - me.at.z))
  return (Math.abs(Math.atan2(Math.sin(toward - me.yaw), Math.cos(toward - me.yaw))) * 180) / Math.PI
}

describe('the second fight is chosen or it is not there', () => {
  it('a night that has not chosen it steps its animals exactly as today, the round killing', () => {
    const level = pairsLevel()
    const { actors, attention, p } = hunting(level)
    const input = inputOf(level, actors, attention, p, 1, actors[0]!.id)
    expect(stepPackAnimals(level, input, undefined, EMPTY)).toEqual(stepAnimals(level, input))
    expect(stepPackAnimals(level, input, undefined, EMPTY).actors[0]!.mode).toBe('dead')
  })
})

describe('a hit', () => {
  it('before the leap wounds: it lives, hurt, and the pair turns and runs from you', () => {
    const level = pairsLevel()
    const { actors, attention, p } = hunting(level)
    const r = stepPackAnimals(level, inputOf(level, actors, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    const [hit, mate] = [r.actors[0]!, r.actors[1]!]
    expect(hit.mode).toBe('flee')
    expect(hit.damaged).toBe(true)
    expect(hit.turned?.phase).toBe('run')
    expect(mate.mode).toBe('flee')
    expect(mate.damaged).toBeUndefined()
    expect(mate.turned?.phase).toBe('run')
    expect(r.attention[0]!.state).toBe('ignoring')
    // It runs away from you.
    const later = play(level, { actors: [...r.actors], attention: [...r.attention] }, 1, () => p, () => NOT_EASY, undefined, 2)
    expect(distance(later.actors[0]!.at, p.at)).toBeGreaterThan(distance(hit.at, p.at))
  })

  // Actors' ask (16:42Z): the drawing held the wounded one buckled while the rules ran it, and it slid 2 m to catch up.
  it('the wounded one stands buckled where the round met it for WOUND.staggerSeconds, its mate running at once; then it runs', () => {
    const level = pairsLevel()
    const { actors, attention, p } = hunting(level)
    const r = stepPackAnimals(level, inputOf(level, actors, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    const struck = r.actors[0]!.at
    const mateFrom = actors[1]!.at
    const still: number[] = []
    play(level, { actors: [...r.actors], attention: [...r.attention] }, 2, () => p, () => NOT_EASY, (s, t) => {
      if (distance(s.actors[0]!.at, struck) < 1e-9) still.push(t)
    }, 2)
    expect(distance(r.actors[1]!.at, mateFrom)).toBeGreaterThan(0)
    const stood = still.length / TICK_HZ
    expect(stood).toBeGreaterThanOrEqual(WOUND.staggerSeconds - TICK_SECONDS)
    expect(stood).toBeLessThanOrEqual(WOUND.staggerSeconds + TICK_SECONDS)
  })

  it('in the leap kills, and its mate cries and comes (R162 (1)), or runs where the leap is not avenged', () => {
    const level = pairsLevel()
    const { actors, attention, p } = hunting(level)
    const leaping = actors.map((a, k) => (k === 0 ? { ...a, mode: 'leap' as const, timer: 0.5, facing: Math.PI / 2 } : a))
    const r = stepPackAnimals(level, inputOf(level, leaping, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    expect(r.actors[0]!.mode).toBe('dead')
    expect(r.actors[1]!.turned?.phase).toBe(WOUND.mateAvenges && WOUND.avengesLeap ? 'cry' : 'run')
    expect(r.events).toContainEqual({ kind: 'actorDown', actor: actors[0]!.id, by: 'you' })
  })

  it('on one already wounded kills it, whatever it is doing', () => {
    const level = pairsLevel()
    const { actors, attention, p } = hunting(level)
    const hurt = actors.map((a, k) => (k === 0 ? { ...a, damaged: true as const } : a))
    expect(stepPackAnimals(level, inputOf(level, hurt, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY).actors[0]!.mode).toBe('dead')
  })

  it('turns the pairs awake to you near by as well, which saw it; a sleeping pair is left to sleep', () => {
    const level = pairsLevel(true)
    const { actors, attention, p } = hunting(level)
    // The second pair 20 m off, within the shot's earshot and your frame (R169 (2)).
    actors.forEach((a, i) => {
      if (a.pack === packId(1)) actors[i] = { ...a, at: { x: p.at.x + 20, z: p.at.z + i - 8 } }
    })
    const awake = attention.map((att, i) => (actors[i]!.pack === packId(1) ? ({ state: 'warning', seconds: 0, by: 'sight', noticed: 2 } as ActorAttention) : att))
    const r = stepPackAnimals(level, inputOf(level, actors, awake, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    expect(r.actors.filter((a) => a.pack === packId(1)).every((a) => a.turned?.phase === 'run')).toBe(true)
    const asleep = stepPackAnimals(level, inputOf(level, actors, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    expect(asleep.actors.filter((a) => a.pack === packId(1)).every((a) => a.turned === undefined)).toBe(true)
  })
})

// R169 (2): "A pair that turned 48 m away in the dark was not seen turning, and the player cannot know why six pairs walk with them."
describe('a witness turns only where it could be seen turning (R169 (2))', () => {
  /** The second pair awake to you at `at` as the round meets the first; whether it turned. */
  function witness(at: (p: PlayerState, k: number) => Vec2): boolean {
    const level = pairsLevel(true)
    const { actors, attention, p } = hunting(level)
    actors.forEach((a, i) => {
      if (a.pack === packId(1)) actors[i] = { ...a, at: at(p, i) }
    })
    const awake = attention.map((att, i) => (actors[i]!.pack === packId(1) ? ({ state: 'warning', seconds: 0, by: 'sight', noticed: 2 } as ActorAttention) : att))
    const r = stepPackAnimals(level, inputOf(level, actors, awake, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    return r.actors.filter((a) => a.pack === packId(1)).every((a) => a.turned?.phase === 'run')
  }

  it('one in your frame within the night\'s sight turns', () => {
    expect(WOUND.witnessesTurn).toBe('seen')
    expect(witness((p, i) => ({ x: p.at.x + NIGHT_PRINT.far - 4, z: p.at.z + i - 8 }))).toBe(true)
  })

  it('one beside or behind you, or farther than the night shows, does not, though it is awake within WOUND.witnessMetres', () => {
    expect(witness((p, i) => ({ x: p.at.x + i - 8, z: p.at.z - 20 }))).toBe(false)
    expect(witness((p, i) => ({ x: p.at.x - 20, z: p.at.z + i - 8 }))).toBe(false)
    expect(NIGHT_PRINT.far + 4).toBeLessThan(WOUND.witnessMetres)
    expect(witness((p, i) => ({ x: p.at.x + NIGHT_PRINT.far + 4, z: p.at.z + i - 8 }))).toBe(false)
  })
})

describe('a turned pair', () => {
  /** Wounded at tick 1, then the player walks east along row 14 at a walk. */
  function turnedAndWalking(level: BreachLevel) {
    const { actors, attention, p } = hunting(level)
    const r = stepPackAnimals(level, inputOf(level, actors, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    const walk = (t: number): PlayerState => player({ x: p.at.x + Math.max(0, t - 2) * TICK_SECONDS * 2, z: p.at.z })
    return { start: { actors: [...r.actors], attention: [...r.attention] }, walk }
  }

  it('runs, then keeps its distance inside your frame and walks with you, and lands nothing while you are not easy prey', () => {
    const level = pairsLevel()
    const { start, walk } = turnedAndWalking(level)
    let hits = 0
    const kept: { off: number; gap: number; hurt: boolean }[] = []
    play(level, start, 40, walk, () => NOT_EASY, (r, t, me) => {
      hits += r.hits.length
      if (t > 15 * TICK_HZ) for (const a of r.actors) if (a.pack === packId(0)) kept.push({ off: offLookDegrees(me, a.at), gap: distance(a.at, me.at), hurt: a.damaged === true })
      if (t > WOUND.runSeconds * TICK_HZ + 2 * TICK_HZ) for (const a of r.actors) if (a.pack === packId(0)) expect(a.turned?.phase).toBe('keep')
    }, 2)
    expect(hits).toBe(0)
    // In the frame (half its field), at its distance, the wounded farther.
    for (const k of kept) expect(k.off).toBeLessThanOrEqual(NIGHT_PRINT.fovDegrees / 2)
    for (const k of kept) expect(Math.abs(k.gap - (k.hurt ? WOUND.keepHurtMetres : WOUND.keepMetres))).toBeLessThan(WOUND.keepSlackMetres + WOUND.fanMetres)
  })

  // Found in the browser (R162's round): each follower stepped back to 20 degrees off the look as the player turned to it.
  it('stands while you turn your sight onto it, so a round can be put on it', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    const target = kept.actors[1]!
    const toward = Math.atan2(-(target.at.x - p.at.x), -(target.at.z - p.at.z))
    const turnTicks = Math.round(0.3 * TICK_HZ)
    const look = (t: number): PlayerState => player(p.at, p.yaw + (Math.atan2(Math.sin(toward - p.yaw), Math.cos(toward - p.yaw)) * Math.min(1, (t - t0) / turnTicks)))
    const after = play(level, kept, 1, look, () => NOT_EASY, undefined, t0)
    expect(offLookDegrees(look(t0 + TICK_HZ), after.actors[1]!.at)).toBeLessThan(3)
  })

  it('rises on easy prey with its warning, comes after it, and strikes only after a second in your frame', () => {
    const level = pairsLevel()
    const { start, walk } = turnedAndWalking(level)
    const kept = play(level, start, 15, walk, () => NOT_EASY, undefined, 2)
    const still = walk(15 * TICK_HZ + 2)
    let rose: number | null = null
    let cameIn: number | null = null
    let hit: { t: number; by: ActorId } | null = null
    const framed = new Map<number, number>()
    play(level, kept, 30, () => still, () => EMPTY, (r, t, me) => {
      for (const a of r.actors) {
        if (a.pack !== packId(0)) continue
        if (a.turned?.phase === 'rise' && rose === null) rose = t
        if (a.turned?.phase === 'in' && cameIn === null) cameIn = t
        framed.set(a.id, offLookDegrees(me, a.at) <= NIGHT_PRINT.fovDegrees / 2 ? (framed.get(a.id) ?? 0) + 1 : 0)
      }
      if (rose !== null && r.attention.some((att, i) => r.actors[i]!.pack === packId(0) && att.state === 'warning')) expect(r.actors.find((a) => a.pack === packId(0) && a.turned?.phase === 'rise')).toBeDefined()
      const h = r.hits[0]
      if (hit === null && h !== undefined && h.by !== 'headline') hit = { t, by: h.by }
    }, 15 * TICK_HZ + 2)
    expect(rose).not.toBeNull()
    expect(cameIn).not.toBeNull()
    expect((cameIn! - rose!) / TICK_HZ).toBeGreaterThanOrEqual(TRUCE.warnBeforeAttackSeconds - TICK_SECONDS)
    expect(hit).not.toBeNull()
    expect(hit!.t).toBeGreaterThan(cameIn!)
    expect((framed.get(hit!.by as number) ?? 0) / TICK_HZ).toBeGreaterThanOrEqual(STRIKE_WARNING.framedSeconds - TICK_SECONDS)
  })

  it('that has risen settles back to following when you are no longer easy prey before its warning is done', () => {
    const level = pairsLevel()
    const { start, walk } = turnedAndWalking(level)
    const kept = play(level, start, 15, walk, () => NOT_EASY, undefined, 2)
    const still = walk(15 * TICK_HZ + 2)
    const t0 = 15 * TICK_HZ + 2
    const phases: string[] = []
    play(level, kept, 6, () => still, (t) => (t < t0 + TICK_HZ ? EMPTY : NOT_EASY), (r) => {
      phases.push(r.actors[0]!.turned?.phase ?? 'whole')
    }, t0)
    expect(phases).toContain('rise')
    expect(phases).not.toContain('in')
    expect(phases[phases.length - 1]).toBe('keep')
  })
})

/** Wounded at tick 1 and left to run and follow a still player for 15 s; the state then. */
function following(level: BreachLevel) {
  const { actors, attention, p } = hunting(level)
  const r = stepPackAnimals(level, inputOf(level, actors, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY)
  return { kept: play(level, { actors: [...r.actors], attention: [...r.attention] }, 15, () => p, () => NOT_EASY, undefined, 2), p, t0: 15 * TICK_HZ + 2 }
}

const inFrameOf = (me: PlayerState, at: Vec2): boolean => offLookDegrees(me, at) <= NIGHT_PRINT.fovDegrees / 2

describe('a kill costs (R162 (1))', () => {
  it('a second round on the wounded one as it follows kills it; its mate does not run but cries in your frame and comes, the rifle full', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    const [hurt, mate] = [kept.actors[0]!, kept.actors[1]!]
    expect(hurt.damaged).toBe(true)
    const shot = stepPackAnimals(level, inputOf(level, kept.actors, kept.attention, p, t0, hurt.id), 'wound', NOT_EASY)
    expect(shot.actors[0]!.mode).toBe('dead')
    expect(shot.actors[1]!.turned).toMatchObject({ phase: 'cry', avenges: hurt.id })
    expect(shot.actors[1]!.mode).not.toBe('flee')
    let cried: number | null = null
    let cameIn: number | null = null
    let inFrameFor = 0
    const hits: number[] = []
    play(level, { actors: [...shot.actors], attention: [...shot.attention] }, 20, () => p, () => NOT_EASY, (r, t, me) => {
      const a = r.actors[mate.id]!
      if (cried === null && a.turned?.phase === 'rise') {
        cried = t
        // It cried where you see it, having stood a second there.
        expect(inFrameOf(me, a.at)).toBe(true)
        expect(inFrameFor / TICK_HZ).toBeGreaterThanOrEqual(STRIKE_WARNING.framedSeconds - TICK_SECONDS)
      }
      inFrameFor = inFrameOf(me, a.at) ? inFrameFor + 1 : 0
      if (cameIn === null && a.turned?.phase === 'in') cameIn = t
      for (const h of r.hits) if (h.by === mate.id) hits.push(t)
    }, t0 + 1)
    expect(cried).not.toBeNull()
    expect(cameIn).not.toBeNull()
    expect((cameIn! - cried!) / TICK_HZ).toBeGreaterThanOrEqual(TRUCE.warnBeforeAttackSeconds - TICK_SECONDS)
    // Whatever the rifle holds, it came, and it lands on a player who only stood.
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0]!).toBeGreaterThan(cameIn!)
  })

  it('it cries only once it has stood a second in your frame: behind you, it comes round first', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    const shot = stepPackAnimals(level, inputOf(level, kept.actors, kept.attention, p, t0, kept.actors[0]!.id), 'wound', NOT_EASY)
    // The player turns its back on the mate.
    const away = player(p.at, EAST + Math.PI)
    expect(inFrameOf(away, shot.actors[1]!.at)).toBe(false)
    let cried: number | null = null
    play(level, { actors: [...shot.actors], attention: [...shot.attention] }, 20, () => away, () => NOT_EASY, (r, t, me) => {
      const a = r.actors[1]!
      if (cried === null && a.turned?.phase === 'rise') {
        cried = t
        expect(inFrameOf(me, a.at)).toBe(true)
      }
    }, t0 + 1)
    expect(cried).not.toBeNull()
    expect((cried! - t0) / TICK_HZ).toBeGreaterThan(STRIKE_WARNING.framedSeconds)
  })

  // Found in R162's table (the finisher's cry waited up to 457 s, then 33 s on exposed 9): a mate that came into the frame
  // at its edge stood there, the walking player left it behind out of the frame, and it came back to the edge, never a
  // second in. It stands only well inside the frame (R154's margin), so it comes round as a follower does and cries.
  it('it cries within seconds of the kill while you walk on, not stood at the frame\'s edge', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    const shot = stepPackAnimals(level, inputOf(level, kept.actors, kept.attention, p, t0, kept.actors[0]!.id), 'wound', NOT_EASY)
    // The player turns its back on the mate and walks away west, looking west, at a walk (3 m/s).
    const walk = (t: number): PlayerState => player({ x: p.at.x - (t - t0) * TICK_SECONDS * 3, z: p.at.z }, EAST + Math.PI)
    let cried: number | null = null
    play(level, { actors: [...shot.actors], attention: [...shot.attention] }, 30, walk, () => NOT_EASY, (r, t, me) => {
      const a = r.actors[1]!
      if (cried === null && a.turned?.phase === 'rise') {
        cried = t
        expect(inFrameOf(me, a.at)).toBe(true)
      }
    }, t0 + 1)
    // Before: it never cried in the 30 s. Now 8.5 s: half a circle round you at a raptor's pace less your walk, and a second.
    expect(cried).not.toBeNull()
    expect((cried! - t0) / TICK_HZ).toBeLessThan(10)
  })

  // Found in R164's table (finisher, exposed 1): a mate left behind round buildings cried 244 s after the kill, far from it.
  it('a mate that has not stood in your frame within a hunt\'s anger (HUNTER_SIGHT.hostileForSeconds) lets go and follows', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    const shot = stepPackAnimals(level, inputOf(level, kept.actors, kept.attention, p, t0, kept.actors[0]!.id), 'wound', NOT_EASY)
    // In a station the frame never counts (R139), so it never cries.
    const inside = { ...p, inside: cell(10, 10) }
    const phases: string[] = []
    play(level, { actors: [...shot.actors], attention: [...shot.attention] }, HUNTER_SIGHT.hostileForSeconds + 2, () => inside, () => NOT_EASY, (r) => phases.push(r.actors[1]!.turned?.phase ?? ''), t0 + 1)
    expect(phases.slice(0, Math.round((HUNTER_SIGHT.hostileForSeconds - 1) * TICK_HZ)).every((x) => x === 'cry')).toBe(true)
    expect(phases.at(-1)).toBe('keep')
  })

  it('the mate hit before its leap is wounded like any other and follows alone', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    const shot = stepPackAnimals(level, inputOf(level, kept.actors, kept.attention, p, t0, kept.actors[0]!.id), 'wound', NOT_EASY)
    const cry = play(level, { actors: [...shot.actors], attention: [...shot.attention] }, 1.5, () => p, () => NOT_EASY, undefined, t0 + 1)
    const t1 = t0 + 1 + Math.round(1.5 * TICK_HZ)
    const r = stepPackAnimals(level, inputOf(level, cry.actors, cry.attention, p, t1, cry.actors[1]!.id), 'wound', NOT_EASY)
    expect(r.actors[1]!).toMatchObject({ damaged: true, mode: 'flee', turned: { phase: 'run' } })
    expect(r.actors[1]!.turned?.avenges).toBeUndefined()
    const later = play(level, { actors: [...r.actors], attention: [...r.attention] }, 10, () => p, () => NOT_EASY, undefined, t1 + 1)
    expect(later.actors[1]!.turned?.phase).toBe('keep')
  })

  it('names the cry and the coming as events, from the state', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    const b = (actors: readonly Actor[], tick: number): BreachState => ({ ...corridorBreachState(), fight: 'wound', actors, tick: tickOf(tick), armed: true, rounds: 4 })
    let states: { before: BreachState; after: BreachState }[] = []
    let actors = kept.actors
    let attention = kept.attention
    for (let t = t0; t < t0 + 15 * TICK_HZ; t++) {
      const r = stepPackAnimals(level, inputOf(level, actors, attention, p, t, t === t0 ? actors[0]!.id : null), 'wound', NOT_EASY)
      states = [...states, { before: b(actors, t), after: b(r.actors, t + 1) }]
      actors = [...r.actors]
      attention = [...r.attention]
    }
    const events = states.flatMap(({ before, after }) => packEventsOf(before, after))
    expect(events.filter((e) => e.kind === 'packCries')).toEqual([expect.objectContaining({ kind: 'packCries', pack: packId(0), actor: kept.actors[1]!.id })])
    expect(events.filter((e) => e.kind === 'packComes')).toEqual([expect.objectContaining({ kind: 'packComes', pack: packId(0), why: 'avenge' })])
    expect(events.some((e) => e.kind === 'packRuns')).toBe(false)
  })
})

describe('a watcher has teeth only where it was seen or heard (R162 (2))', () => {
  /** A follower pair keeping still 16 m behind the player, never framed, its follow begun long ago. */
  function unseen(level: BreachLevel) {
    const { kept, p, t0 } = following(level)
    const behind = (k: number): Vec2 => ({ x: p.at.x - WOUND.keepMetres, z: p.at.z + (k - 0.5) * WOUND.fanMetres })
    const actors = kept.actors.map((a, k) => (a.pack === packId(0) ? (({ framed: _f, ...rest }) => ({ ...rest, at: behind(k), turned: { phase: 'keep' as const, since: tickOf(0) } }))(a) : a))
    return { start: { actors, attention: kept.attention }, p, t0 }
  }

  it('on the empty rifle, one not seen lately does not rise where it stands; it comes into your frame and rises from there', () => {
    const level = pairsLevel()
    const { start, p, t0 } = unseen(level)
    let rose: number | null = null
    play(level, start, 20, () => p, () => EMPTY, (r, t, me) => {
      const a = r.actors[0]!
      if (rose === null && a.turned?.phase === 'rise') {
        rose = t
        expect(inFrameOf(me, a.at)).toBe(true)
      }
    }, t0)
    expect(rose).not.toBeNull()
    expect(rose!).toBeGreaterThan(t0)
  })

  it('one seen a moment ago, or heard, rises at once', () => {
    const level = pairsLevel()
    const { start, p, t0 } = unseen(level)
    const seenAgo = start.actors.map((a) => (a.pack === packId(0) ? { ...a, framed: { seconds: 1, at: tickOf(t0 - 2 * TICK_HZ) } } : a))
    const r = stepPackAnimals(level, inputOf(level, seenAgo, start.attention, p, t0), 'wound', EMPTY)
    expect(r.actors[0]!.turned?.phase).toBe('rise')
    const heard = start.actors.map((a) => (a.pack === packId(0) ? { ...a, turned: { phase: 'keep' as const, since: tickOf(t0 - 2 * TICK_HZ) } } : a))
    expect(stepPackAnimals(level, inputOf(level, heard, start.attention, p, t0), 'wound', EMPTY).actors[0]!.turned?.phase).toBe('rise')
    const longAgo = start.actors.map((a) => (a.pack === packId(0) ? { ...a, framed: { seconds: 1, at: tickOf(t0 - Math.round((WOUND.seenSeconds + 1) * TICK_HZ)) } } : a))
    expect(stepPackAnimals(level, inputOf(level, longAgo, start.attention, p, t0), 'wound', EMPTY).actors[0]!.turned?.phase).toBe('keep')
  })
})

describe('a pair that has risen', () => {
  // Found in R162's table (skilled, sprawling 4): a player on a station's threshold, inside one tick and out the next, made
  // the risen pair settle and rise again every tick (a packRises and a packFollows each tick) for 50 minutes.
  it('holds its warning while you step in and out of a station, and comes after it once', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    const threshold = (t: number): PlayerState => ({ ...p, inside: t % 2 === 0 ? null : cell(12, 14) })
    let cameIn = false
    const sinces = new Set<number>()
    play(level, kept, 6, threshold, () => EMPTY, (r) => {
      const a = r.actors[0]!
      if (a.turned?.phase === 'rise') sinces.add(a.turned.since as number)
      if (a.turned?.phase === 'in') cameIn = true
    }, t0)
    expect(sinces.size).toBe(1)
    expect(cameIn).toBe(true)
  })
})

/**
 * R167 (1), 2026-12-19. Found in R164's table: a first-timer stranded empty at a station's door; each time it stepped out a
 * follower rose and came, and it stepped back in, for the whole night (1 of 120 careful nights, 2 of 30 finisher nights).
 */
describe('a pair a station\'s door refuses', () => {
  const STATION = cell(12, 14)
  /**
   * Steps a following pair, the rifle empty, a player who goes inside each time the pair comes in (as the stranded bot did)
   * and out again once it has let go; `look` turns the player onto the pair once it has given up. Avenged: the pair comes as
   * a mate crying for a kill. Each tick's actors and attention of pack 0, the player and the events, from its first tick.
   */
  function refused(look: boolean, seconds: number, avenged = false, stays = false) {
    const level = pairsLevel()
    const { kept, t0 } = following(level)
    // Near enough the pair's food that, gone back to it as the hunt let it go, it still sees you (WOUND.riseMetres).
    const p = player(corridorPoint(13, 14))
    let actors = avenged ? kept.actors.map((a) => (a.pack === packId(0) && a.turned !== undefined ? { ...a, turned: { ...a.turned, avenges: 99 as ActorId } } : a)) : kept.actors
    let attention = kept.attention
    const ticks: { t: number; pair: Actor[]; att: ActorAttention[]; actors: Actor[]; attention: ActorAttention[]; me: PlayerState; events: string[] }[] = []
    let before = { ...corridorBreachState(level), fight: 'wound' as const, actors, attention, tick: tickOf(t0 - 1) }
    for (let t = t0; t < t0 + seconds * TICK_HZ; t++) {
      const pair = actors.filter((a) => a.pack === packId(0))
      const quit = pair.find((a) => a.turned?.phase === 'quit')
      // Not looking, it faces away from where the pair keeps once the door has refused it.
      const yaw = quit === undefined ? p.yaw : look ? Math.atan2(-(quit.at.x - p.at.x), -(quit.at.z - p.at.z)) : p.yaw + Math.PI
      // Staying, the player keeps inside once the pair has given it up, as the first-timer did on sprawling 9.
      const given = pair.some((a) => a.turned?.phase === 'quit' || a.turned?.phase === 'gone')
      const me: PlayerState = { ...p, inside: pair.some((a) => a.turned?.phase === 'in') || (stays && given) ? STATION : null, yaw }
      const r = stepPackAnimals(level, inputOf(level, actors, attention, me, t), 'wound', EMPTY)
      actors = [...r.actors]
      attention = [...r.attention]
      const after = { ...before, actors, attention, tick: tickOf(t) }
      ticks.push({ t, pair: actors.filter((a) => a.pack === packId(0)), att: attention.filter((_, i) => actors[i]!.pack === packId(0)), actors, attention, me, events: packEventsOf(before, after).map((e) => e.kind) })
      before = after
    }
    return { level, ticks }
  }
  const phaseOf = (k: { pair: Actor[] }): string => k.pair[0]!.turned?.phase ?? 'whole'

  it('the second time running gives you up: it stands, seen go it turns, its eyes out, and walks back to its food; then follows again', () => {
    const { level, ticks } = refused(true, 400)
    const quitAt = ticks.findIndex((k) => phaseOf(k) === 'quit')
    expect(quitAt).toBeGreaterThan(0)
    // It came in twice, and the door refused it both times.
    const comings = ticks.slice(0, quitAt).filter((k, i) => i > 0 && phaseOf(k) === 'in' && phaseOf(ticks[i - 1]!) !== 'in').length
    expect(comings).toBe(2)
    for (const a of ticks[quitAt]!.pair) expect(a.turned?.phase).toBe('quit')
    expect(ticks[quitAt]!.events).toContain('packGivesUp')
    const goneAt = ticks.findIndex((k) => phaseOf(k) === 'gone')
    expect(goneAt).toBeGreaterThan(quitAt)
    // It stood facing you, its eyes on you, as long as a rise shows its warning, then turned.
    expect((goneAt - quitAt) / TICK_HZ).toBeCloseTo(TRUCE.warnBeforeAttackSeconds, 1)
    const act = (k: (typeof ticks)[number]): BreachAct => {
      const b = corridorBreachState(level)
      return { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: { ...b, fight: 'wound', phase: 'crossing', opening: null, player: k.me, actors: k.actors, attention: k.attention } }
    }
    const eyes = (k: (typeof ticks)[number]): number => breachView(act(k), []).glints.filter((g) => k.pair.some((a) => g.key === `actor:${a.id}`)).length
    expect(eyes(ticks[goneAt - 1]!)).toBeGreaterThan(0)
    // Turned: facing away from you, its eyes out, going back to its food.
    for (const k of ticks.slice(goneAt, goneAt + 5 * TICK_HZ)) {
      expect(eyes(k)).toBe(0)
      for (const a of k.pair) expect(Math.cos(a.facing - Math.atan2(-(k.me.at.x - a.at.x), -(k.me.at.z - a.at.z)))).toBeLessThan(0)
    }
    const pack = level.packs[0]!
    const home = (k: (typeof ticks)[number]): number => distance(k.pair[0]!.at, feedingSpot(level, pack, 0))
    expect(home(ticks[goneAt + 10 * TICK_HZ]!)).toBeLessThanOrEqual(home(ticks[goneAt]!))
    expect(home(ticks[goneAt + 10 * TICK_HZ]!)).toBeLessThan(1)
    // On the empty rifle and in its sight, it does not rise while it has given you up; at WOUND.givesUpSeconds it follows.
    const backAt = ticks.findIndex((k, i) => i > goneAt && phaseOf(k) !== 'gone')
    expect(phaseOf(ticks[backAt]!)).toBe('keep')
    expect((backAt - quitAt) / TICK_HZ).toBeCloseTo(WOUND.givesUpSeconds, 0)
    expect(ticks[backAt]!.pair[0]!.turned?.refused).toBeUndefined()
  })

  // Found in round four's table (sprawling 9, the first-timer, givesUpSeconds 60): one that stood at the door until it had
  // been a second in your frame stood there the whole time a player kept inside, and rose the moment it followed again.
  it('goes though you stay inside and never look at it, and is not at the door when it follows again', () => {
    const { level, ticks } = refused(false, 200, false, true)
    const quitAt = ticks.findIndex((k) => phaseOf(k) === 'quit')
    expect(quitAt).toBeGreaterThan(0)
    const goneAt = ticks.findIndex((k, i) => i > quitAt && phaseOf(k) !== 'quit')
    const standing = ticks.slice(quitAt, goneAt)
    expect(phaseOf(ticks[goneAt]!)).toBe('gone')
    expect(standing.length / TICK_HZ).toBeLessThanOrEqual(TRUCE.warnBeforeAttackSeconds + TICK_SECONDS)
    for (const k of standing) expect(k.att.every((a) => a.state === 'ignoring')).toBe(true)
    const backAt = ticks.findIndex((k, i) => i > quitAt && phaseOf(k) === 'keep')
    expect(backAt).toBeGreaterThan(quitAt)
    const home = feedingSpot(level, level.packs[0]!, 0)
    expect(distance(ticks[backAt]!.pair[0]!.at, home)).toBeLessThan(1)
  })

  // Actors' ask (20:35Z): at its run's pace it was out of the frame in 2 s and read as gone, not as leaving.
  it('going, it stands while it turns from you, then walks home at your walk', () => {
    const level = pairsLevel()
    const pack = level.packs[0]!
    const p = player(corridorPoint(6, 14))
    const actors = spawnActors(level).map((a): Actor => (a.pack === pack.id ? { ...a, at: { x: feedingSpot(level, pack, 0).x - 20, z: feedingSpot(level, pack, 0).z }, mode: 'wander', turned: { phase: 'gone', since: tickOf(100), until: tickOf(100_000) } } : a))
    const at: Vec2[] = []
    play(level, { actors, attention: actors.map(() => IGNORING) }, 4, () => p, () => NOT_EASY, (r) => at.push(r.actors.find((a) => a.pack === pack.id)!.at), 100)
    const turn = Math.round(WOUND.goneTurnSeconds * TICK_HZ)
    for (const x of at.slice(0, turn - 1)) expect(x).toEqual(actors.find((a) => a.pack === pack.id)!.at)
    for (let i = turn; i < at.length; i++) expect(distance(at[i]!, at[i - 1]!)).toBeLessThanOrEqual(PLAYER.walk * TICK_SECONDS + 1e-9)
    expect(distance(at[at.length - 1]!, at[0]!)).toBeGreaterThan(PLAYER.walk * 2)
  })

  it('once is not enough, nor twice with a coming in between that met no door', () => {
    const level = pairsLevel()
    const { kept, p, t0 } = following(level)
    let { actors, attention } = kept
    let comings = 0
    const phases = new Set<string>()
    for (let t = t0; t < t0 + 400 * TICK_HZ; t++) {
      const was = actors[0]!.turned?.phase
      // Every other coming in finds the player gone down a keeper's tunnel, not behind a station's door.
      const shut = comings % 2 === 1
      const me: PlayerState = { ...p, inside: shut && was === 'in' ? STATION : null, underground: !shut && was === 'in' ? penId(0) : null }
      const r = stepPackAnimals(level, inputOf(level, actors, attention, me, t), 'wound', EMPTY)
      actors = [...r.actors]
      attention = [...r.attention]
      if (actors[0]!.turned?.phase === 'in' && was !== 'in') comings++
      phases.add(actors[0]!.turned?.phase ?? 'whole')
    }
    expect(comings).toBeGreaterThanOrEqual(4)
    expect(phases).not.toContain('quit')
  })

  // Its coming is not counted: once the hunt lets it go (R162 (1) as built) it follows as one no door has refused.
  it('a mate crying for a kill is refused by nothing', () => {
    const { ticks } = refused(true, 300, true)
    const inAt = ticks.findIndex((k) => phaseOf(k) === 'in')
    expect(inAt).toBeGreaterThan(0)
    expect(ticks[inAt]!.pair[0]!.turned?.avenges).toBeDefined()
    const backAt = ticks.findIndex((k, i) => i > inAt && phaseOf(k) !== 'in')
    expect(ticks.slice(inAt, backAt).every((k) => k.me.inside !== null || k === ticks[inAt])).toBe(true)
    for (const k of ticks.slice(inAt, backAt)) for (const a of k.pair) expect(a.turned?.shut).toBeUndefined()
    expect(phaseOf(ticks[backAt]!)).toBe('keep')
    expect(ticks[backAt]!.pair[0]!.turned?.refused).toBeUndefined()
  })
})

describe('easy prey', () => {
  // Measured (notes/design/round-6/pack-table.md): with the whole hurt as easy prey a slow player's one hurt brought every
  // follower in again and again until it mended, 17 to 37 rises a night and 4 nights in 10 lost; 07's "when the player is hit".
  it('is the rifle empty, or the moment just after a hit, not the whole of a hurt', () => {
    const b = corridorBreachState()
    const hit = { tick: tickOf(100), cause: { kind: 'headline' as const }, takenBy: 'player' as const, died: false }
    expect(preyOf({ ...b, rounds: 0 })).toEqual({ empty: true, hurt: false })
    expect(preyOf({ ...b, tick: tickOf(110), hits: [hit], hurt: { at: tickOf(100), by: 0 as ActorId } }).hurt).toBe(true)
    expect(preyOf({ ...b, tick: tickOf(100 + 5 * TICK_HZ), hits: [hit], hurt: { at: tickOf(100), by: 0 as ActorId } }).hurt).toBe(false)
  })
})

describe('no more than WOUND.followersMost pairs walk with you (R169 (2))', () => {
  const n0 = WOUND.followersMost + 1
  /** WOUND.followersMost + 1 pairs following a still player, pair k keeping 16 + 2k m east of it; from pair `risingFrom` on, rising. */
  function crowd(risingFrom = Infinity) {
    const n = n0
    const base = corridorLevel()
    const pack = (id: number) => ({ id: packId(id), cell: cell(20 + id, 14 + id), species: 'velociraptor' as const, behaviour: 'feeding' as const, strength: 2 as const, count: 2, cause: { kind: 'feeding' as const, site: 'lab' as const, view: null } })
    const level: BreachLevel = { ...base, packs: Array.from({ length: n }, (_, k) => pack(k)) }
    const p = player(corridorPoint(12, 14))
    const actors = spawnActors(level).map((a): Actor => {
      if (a.pack === null) return a
      const k = a.pack as number
      const phase = k >= risingFrom ? 'rise' : 'keep'
      return { ...a, at: { x: p.at.x + 16 + 2 * k, z: p.at.z + (indexOf(level, a) - 0.5) * WOUND.fanMetres }, mode: 'wander', turned: { phase, since: tickOf(phase === 'rise' ? 20 * TICK_HZ - 1 : 0) } }
    })
    const attention = actors.map(() => IGNORING)
    return { level, p, actors, attention, n }
  }
  const indexOf = (level: BreachLevel, a: Actor): number => spawnActors(level).filter((x) => x.pack === a.pack).findIndex((x) => x.id === a.id)

  it('one over, the farthest keeping goes home as a pair that gives you up goes, and stays there', () => {
    const { level, p, actors, attention, n } = crowd()
    const far = packId(n - 1)
    const phases: string[] = []
    const pair = (r: { actors: readonly Actor[] }): Actor[] => r.actors.filter((a) => a.pack === far)
    let last: Actor[] = []
    play(level, { actors, attention }, WOUND.givesUpSeconds + 60, () => p, () => NOT_EASY, (r) => {
      phases.push(pair(r)[0]!.turned?.phase ?? 'night')
      last = pair(r)
      // The rest keep with you.
      for (const a of r.actors) if (a.pack !== null && a.pack !== far) expect(a.turned?.phase).toBe('keep')
    }, 1)
    expect(phases[0]).toBe('quit')
    // It stands facing you as long as a rise shows its warning, then turns and goes, its eyes out, and stays gone.
    expect(phases.indexOf('gone') / TICK_HZ).toBeCloseTo(TRUCE.warnBeforeAttackSeconds, 1)
    expect(phases.slice(phases.indexOf('gone')).every((ph) => ph === 'gone')).toBe(true)
    const home = level.packs.find((k) => k.id === far)!
    last.forEach((a, i) => expect(distance(a.at, feedingSpot(level, home, i))).toBeLessThan(0.5))
  })

  it('it does not come back: there is never more than WOUND.followersMost with you', () => {
    const { level, p, actors, attention } = crowd()
    play(level, { actors, attention }, WOUND.givesUpSeconds + 30, () => p, () => NOT_EASY, (r) => {
      const walking = new Set(r.actors.filter((a) => a.pack !== null && a.mode !== 'dead' && a.turned !== undefined && a.turned.phase !== 'quit' && a.turned.phase !== 'gone').map((a) => a.pack))
      expect(walking.size).toBeLessThanOrEqual(WOUND.followersMost)
    }, 1)
  })

  it('a pair that has risen is not called off; the farthest keeping goes instead', () => {
    const { level, p, actors, attention, n } = crowd(n0 - 1)
    // Facing away and the rifle empty: the riser comes on, and those keeping, not seen lately, do not rise with it.
    const away = { ...p, yaw: p.yaw + Math.PI }
    const r = stepPackAnimals(level, inputOf(level, actors, attention, away, 20 * TICK_HZ), 'wound', EMPTY)
    expect(r.actors.filter((a) => a.pack === packId(n - 1)).every((a) => a.turned?.phase === 'rise')).toBe(true)
    expect(r.actors.filter((a) => a.turned?.phase === 'quit').map((a) => a.pack)).toEqual([packId(n - 2), packId(n - 2)])
  })
})
