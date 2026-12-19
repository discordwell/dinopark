/**
 * lane/pack, 2026-12-19: the second fight (docs/design/round-6/pack.md; 07 rule 18): a round before the leap wounds, one in
 * the leap kills, the pair runs, keeps its distance in view and follows, and comes in only on easy prey, after its rise and a
 * second in the frame. Today's fight is untouched when the night has not chosen it.
 */
import { describe, expect, it } from 'vitest'
import type { Actor, ActorAttention, AnimalTickInput, PlayerState } from '../../../contract/breach.ts'
import type { ActorId } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../../testing/levels.ts'
import { cell } from '../../../testing/parks.ts'
import { STRIKE_WARNING, TRUCE, WOUND } from '../../data/animals.ts'
import { NIGHT_PRINT } from '../../data/look.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { packId, tickOf } from '../../ids.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { IGNORING, stepAnimals } from './step.ts'
import { spawnActors, startHeadline } from './spawn.ts'
import { preyOf, stepPackAnimals, type Prey } from './pack.ts'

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

  it('in the leap kills, and its mate runs', () => {
    const level = pairsLevel()
    const { actors, attention, p } = hunting(level)
    const leaping = actors.map((a, k) => (k === 0 ? { ...a, mode: 'leap' as const, timer: 0.5, facing: Math.PI / 2 } : a))
    const r = stepPackAnimals(level, inputOf(level, leaping, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    expect(r.actors[0]!.mode).toBe('dead')
    expect(r.actors[1]!.turned?.phase).toBe('run')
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
    // The second pair 20 m off, within the shot's earshot.
    actors.forEach((a, i) => {
      if (a.pack === packId(1)) actors[i] = { ...a, at: { x: p.at.x + i, z: p.at.z - 20 } }
    })
    const awake = attention.map((att, i) => (actors[i]!.pack === packId(1) ? ({ state: 'warning', seconds: 0, by: 'sight', noticed: 2 } as ActorAttention) : att))
    const r = stepPackAnimals(level, inputOf(level, actors, awake, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    expect(r.actors.filter((a) => a.pack === packId(1)).every((a) => a.turned?.phase === 'run')).toBe(true)
    const asleep = stepPackAnimals(level, inputOf(level, actors, attention, p, 1, actors[0]!.id), 'wound', NOT_EASY)
    expect(asleep.actors.filter((a) => a.pack === packId(1)).every((a) => a.turned === undefined)).toBe(true)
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
    for (const k of kept) expect(Math.abs(k.gap - (k.hurt ? WOUND.keepHurtMetres : WOUND.keepMetres))).toBeLessThan(WOUND.fanMetres + 1)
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

describe('easy prey', () => {
  // Measured (docs/design/round-6/pack-table.md): with the whole hurt as easy prey a slow player's one hurt brought every
  // follower in again and again until it mended, 17 to 37 rises a night and 4 nights in 10 lost; 07's "when the player is hit".
  it('is the rifle empty, or the moment just after a hit, not the whole of a hurt', () => {
    const b = corridorBreachState()
    const hit = { tick: tickOf(100), cause: { kind: 'headline' as const }, takenBy: 'player' as const, died: false }
    expect(preyOf({ ...b, rounds: 0 })).toEqual({ empty: true, hurt: false })
    expect(preyOf({ ...b, tick: tickOf(110), hits: [hit], hurt: { at: tickOf(100), by: 0 as ActorId } }).hurt).toBe(true)
    expect(preyOf({ ...b, tick: tickOf(100 + 5 * TICK_HZ), hits: [hit], hurt: { at: tickOf(100), by: 0 as ActorId } }).hurt).toBe(false)
  })
})
