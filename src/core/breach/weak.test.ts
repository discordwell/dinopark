/**
 * R45, R53: you are weak. 05 rule 1: the rifle at the door, part loaded; you walk slower than every animal that hunts; a
 * sprint is short; the screen blurs the view beyond a distance from the data tables.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameState } from '../../contract/game.ts'
import { AMMO, PLAYER, VISION } from '../data/breach.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import { TICK_HZ } from '../data/scale.ts'
import { actorId, packId, seedOf } from '../ids.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { playOpening } from '../../testing/opening.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { startBreach } from './start.ts'
import { generateBreachLevel } from '../../level/generate.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const level = corridorLevel()
const opened = (): BreachAct => playOpening({ version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act

function play(act: BreachAct, input: (a: BreachAct) => FirstPersonInput, done: (a: BreachAct) => boolean, maxTicks: number): BreachAct {
  let state: GameState = act
  for (let i = 0; i < maxTicks && state.act === 'breach' && !done(state); i++) state = advanceBreach(state, input(state)).state
  if (state.act !== 'breach') throw new Error('left the breach')
  return state
}

// 05 rule 1 (over R53 and R122; the owner, 2026-12-19): the dead man's rifle lies by the map, part loaded.
describe('05 rule 1: the rifle at the door', () => {
  test('the opening is unarmed; the map and the rifle by it are taken together, with AMMO.doorRifle.rounds', () => {
    const on = generateBreachLevel(park, risk, seedOf(1))
    const b = startBreach(park, risk, on)
    expect(b.armed).toBe(false)
    const a = playOpening({ version: 1, seed: seedOf(1), act: 'breach', park, risk, level: on, breach: b }).act.breach
    expect(a.armed).toBe(true)
    expect(a.rounds).toBe(AMMO.doorRifle.rounds)
    expect(a.save.snapshot.armed).toBe(true)
  })

  test('in the opening, the fire key does nothing: no shot, no click', () => {
    const a = opened()
    const compy = { id: actorId(0), kind: 'compy' as const, at: { x: a.breach.player.at.x + 10, z: a.breach.player.at.z }, facing: 0, mode: 'feeding' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
    const next = advanceBreach({ ...a, breach: { ...a.breach, armed: false, rounds: 5, actors: [compy], player: { ...a.breach.player, yaw: -Math.PI / 2 } } }, { ...IDLE_INPUT, fire: true })
    if (!next.ok) throw new Error('refused')
    expect(next.events.some((e) => e.kind === 'shot' || e.kind === 'dryFire')).toBe(false)
  })

  test('use in a station tops the rifle up to what it holds (round nineteen, RACK); 05 rule 3: it does not save', () => {
    const east = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: -Math.PI / 2 - a.breach.player.yaw })
    const walked = play(opened(), east, (a) => a.breach.player.inside !== null, 60 * TICK_HZ)
    expect(walked.breach.rounds).toBe(AMMO.doorRifle.rounds)
    const inside = play(walked, () => ({ ...IDLE_INPUT, use: true }), (a) => a.breach.rounds > AMMO.doorRifle.rounds, 2).breach
    expect(inside.player.inside).toBe(cell(10, 10))
    expect(inside.rounds).toBe(AMMO.doorRifle.holds)
    expect(inside.save.at).toBe('door')
  })
})

describe('R53: slow and blurred', () => {
  test('you walk slower than every animal that hunts, and sprint faster than a walk for a few seconds only', () => {
    const hunters = [
      ...Object.values(PACKS).map((p) => p.speedWorld),
      ...Object.values(SPECIES).filter((s) => s.breach.role.kind === 'fodder' || (s.breach.role.kind === 'large' && s.breach.role.attack !== 'tailSwing')).map((s) => s.breach.speedWorld),
    ]
    expect(PLAYER.walk).toBeLessThan(Math.min(...hunters))
    expect(PLAYER.sprint).toBeGreaterThan(PLAYER.walk)
    expect(PLAYER.sprintSeconds).toBeLessThanOrEqual(6)
  })

  test('the view blurs beyond a short distance the screen reads from the data tables', () => {
    expect(VISION.blurMetres).toBeGreaterThan(0)
    expect(VISION.blurMetres).toBeLessThan(level.cellWorldMetres * 2)
  })
})
