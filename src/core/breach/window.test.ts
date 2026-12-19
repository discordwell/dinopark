/**
 * 05 rule 2 and section 7's table (round twelve, step 1: the verb). A raptor that comes gives a window to
 * shoot in: 3 s while you stand in a lamp's light, 1.5 s in the dark, and 1.5 s more for the first of a
 * pack, which stands in your view before it leaps (R125). The window runs from the moment it stands at its
 * leap's distance (FODDER.stalkMetres) to the moment its leap lands; this measures it in the whole core
 * (advanceBreach), standing still and looking at it. One hit drops one raptor, a first shot at one that
 * has not seen you never misses, and the rifle drops nothing larger.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { FODDER, HUNTER_SIGHT } from '../data/animals.ts'
import { AMMO, PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { seedOf, tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { advanceBreach } from '../acts/breach.ts'
import { corridorBreachState, corridorLevel, corridorPoint, corridorWithAnimal } from '../../testing/levels.ts'
import { HOSTILE } from '../../testing/attention.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { IGNORING } from './animals/step.ts'
import { spawnActors } from './animals/spawn.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const base = corridorLevel()
const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
/** You stand on the walk at (9, 10), facing east down it; the walk's lamps burn all night (05 step 5), and the dark is the walk with none. */
const you = corridorPoint(9, 10)
const EAST = -Math.PI / 2

/** The pack placed `ahead` metres east of you, hunting you, and you lit or not, with nobody of the detail. */
function act(ahead: number, lit: boolean, edit: (actors: Actor[]) => Actor[] = (a) => a): BreachAct {
  const s = corridorBreachState(level)
  const lvl: BreachLevel = lit ? level : { ...level, relays: level.relays.map((r) => ({ ...r, lamps: [] })) }
  const actors = edit(spawnActors(level).map((a, k) => ({ ...a, at: { x: you.x + ahead, z: you.z + (k - 1) * 1.5 }, mode: 'stalk' as const, timer: 0 })))
  const breach: BreachState = {
    ...s,
    player: { ...s.player, at: you, yaw: EAST },
    withYou: [],
    actors,
    attention: actors.map(() => HOSTILE),
  }
  return { version: 1, seed: seedOf(7), act: 'breach', park, risk, level: lvl, breach }
}

/** Stand still facing east until the first hit lands (hurting you); the tick each actor first stood within its leap of you, and the hit's tick. */
function standing(start: BreachAct): { near: Map<number, number>; hit: number | null; events: GameEvent[][] } {
  let state: GameState = start
  const near = new Map<number, number>()
  const events: GameEvent[][] = []
  for (let t = 1; t <= 20 * TICK_HZ && state.act === 'breach'; t++) {
    const next = advanceBreach(state, { ...IDLE_INPUT, yawDelta: EAST - state.breach.player.yaw })
    if (!next.ok) throw new Error('refused')
    events.push([...next.events])
    // 05 rule 3, Addendum 15: the first landing on you, well, is `hurt` (no Hit is made).
    if (next.events.some((e) => e.kind === 'hit' || e.kind === 'hurt')) return { near, hit: t, events }
    state = next.state
    if (state.act !== 'breach') break
    for (const a of state.breach.actors) if (a.mode !== 'dead' && !near.has(a.id) && distance(a.at, you) <= FODDER.stalkMetres) near.set(a.id, t)
  }
  return { near, hit: null, events }
}

/** Seconds from the first of the pack standing within its leap of you to the hit. */
function windowOf(start: BreachAct): number {
  const { near, hit } = standing(start)
  if (hit === null || near.size === 0) throw new Error('nothing landed')
  return (hit - Math.min(...near.values())) / TICK_HZ
}

const TOLERANCE = 2 / TICK_HZ

describe('05 rule 2: the span to shoot in that a raptor gives', () => {
  it('the first of a pack gives 1.5 s more than the dark span in the dark: 3 s', () => {
    const w = windowOf(act(20, false))
    expect(w).toBeGreaterThanOrEqual(FODDER.showSeconds + FODDER.pounce.darkSeconds - TOLERANCE)
    expect(w).toBeLessThanOrEqual(FODDER.showSeconds + FODDER.pounce.darkSeconds + TOLERANCE)
  })

  it('in the light, the first of a pack gives 4.5 s', () => {
    const w = windowOf(act(20, true))
    expect(w).toBeGreaterThanOrEqual(FODDER.showSeconds + FODDER.pounce.litSeconds - TOLERANCE)
    expect(w).toBeLessThanOrEqual(FODDER.showSeconds + FODDER.pounce.litSeconds + TOLERANCE)
  })

  // Once one of the pack has stood in view and leapt (R125's flank), the next striker crouches as it comes into view
  // (R154: it still comes into view first, wherever it was).
  const flank = (actors: Actor[]): Actor[] => actors.map((a, k) => (k === 0 ? { ...a, mode: 'dead' as const, struck: true as const } : a))

  it('the rest of a pack give the dark span, 1.5 s, in the dark', () => {
    const w = windowOf(act(20, false, flank))
    expect(w).toBeGreaterThanOrEqual(FODDER.pounce.darkSeconds - TOLERANCE)
    expect(w).toBeLessThanOrEqual(FODDER.pounce.darkSeconds + TOLERANCE)
  })

  it('and the light span, 3 s, in the light', () => {
    const w = windowOf(act(20, true, flank))
    expect(w).toBeGreaterThanOrEqual(FODDER.pounce.litSeconds - TOLERANCE)
    expect(w).toBeLessThanOrEqual(FODDER.pounce.litSeconds + TOLERANCE)
  })
})

describe('05 rule 2: one hit, one raptor; the first shot at one that has not seen you never misses', () => {
  /** One shot, aimed `off` degrees left of the nearest raptor, which feeds `ahead` metres east, ignoring you. */
  function shotAt(ahead: number, off: number): { readonly hit: boolean; readonly down: boolean } {
    const start = act(ahead, false, (actors) => actors.map((a) => ({ ...a, mode: 'feeding' as const })))
    const breach = { ...start.breach, attention: start.breach.actors.map(() => IGNORING), player: { ...start.breach.player, yaw: EAST + (off * Math.PI) / 180 } }
    const next = advanceBreach({ ...start, breach }, { ...IDLE_INPUT, fire: true })
    if (!next.ok) throw new Error('refused')
    const shot = next.events.find((e) => e.kind === 'shot')
    return { hit: shot?.kind === 'shot' && shot.hit !== null, down: next.events.some((e) => e.kind === 'actorDown') }
  }

  it('a raptor that has not seen you drops to a shot a hair wide of it, past its own sight', () => {
    // 1.5 degrees wide at 30 m is 0.8 m off its middle: wider than the raptor (SHOT_RADIUS 0.7).
    const far = HUNTER_SIGHT.darkMetres + 12
    expect(shotAt(far, 1.5)).toEqual({ hit: true, down: true })
  })

  it('a shot well wide still misses', () => {
    expect(shotAt(HUNTER_SIGHT.darkMetres + 12, AMMO.sureDegrees * 3).hit).toBe(false)
  })

  it('a raptor that is hunting you drops to one hit', () => {
    const start = act(20, false)
    // R135 (1): the sight down on its body, a raptor's middle 0.76 m up.
    const player = { ...start.breach.player, pitch: Math.atan2(0.76 - PLAYER.eyeHeight, 20) }
    const next = advanceBreach({ ...start, breach: { ...start.breach, player } }, { ...IDLE_INPUT, fire: true })
    if (!next.ok) throw new Error('refused')
    expect(next.events.some((e) => e.kind === 'actorDown')).toBe(true)
  })

  it('the rifle drops nothing larger: a triceratops takes every round and stands', () => {
    const big = corridorWithAnimal('triceratops', 'loose')
    const s = corridorBreachState(big)
    const actors = spawnActors(big).map((a) => ({ ...a, at: { x: you.x + 15, z: you.z } }))
    let state: GameState = { version: 1, seed: seedOf(7), act: 'breach', park, risk, level: big, breach: { ...s, tick: tickOf(0), player: { ...s.player, at: you, yaw: EAST }, actors, attention: actors.map(() => IGNORING) } }
    let downs = 0
    for (let t = 0; t < 12 * TICK_HZ && state.act === 'breach'; t++) {
      const next = advanceBreach(state, { ...IDLE_INPUT, fire: true })
      if (!next.ok) throw new Error('refused')
      downs += next.events.filter((e) => e.kind === 'actorDown').length
      state = next.state
    }
    expect(downs).toBe(0)
  })
})
