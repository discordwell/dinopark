/**
 * R45, R53: you are weak. The breach starts with no weapon and no flare; the first security station
 * gives the rifle, rounds and a flare and saves; you walk slower than every animal that hunts; a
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

describe('R53: unarmed until the first station', () => {
  test('the breach starts with no weapon, no rounds and no flare', () => {
    const b = startBreach(park, risk, level)
    expect(b.armed).toBe(false)
    expect(b.rounds).toBe(0)
    expect(b.flares).toBe(0)
    expect(opened().breach.armed).toBe(false)
  })

  test('unarmed, the fire key does nothing: no shot, no click', () => {
    const a = opened()
    const compy = { id: actorId(0), kind: 'compy' as const, at: { x: a.breach.player.at.x + 10, z: a.breach.player.at.z }, facing: 0, mode: 'feeding' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
    const next = advanceBreach({ ...a, breach: { ...a.breach, rounds: 5, actors: [compy], player: { ...a.breach.player, yaw: -Math.PI / 2 } } }, { ...IDLE_INPUT, fire: true })
    if (!next.ok) throw new Error('refused')
    expect(next.events.some((e) => e.kind === 'shot' || e.kind === 'dryFire')).toBe(false)
  })

  test('the first station gives the rifle, rounds and a flare, and saves', () => {
    const east = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: -Math.PI / 2 - a.breach.player.yaw })
    const inside = play(opened(), east, (a) => a.breach.player.inside !== null, 60 * TICK_HZ).breach
    expect(inside.player.inside).toBe(cell(10, 10))
    expect(inside.armed).toBe(true)
    expect(inside.rounds).toBe(AMMO.stationRounds)
    expect(inside.flares).toBe(AMMO.stationFlares)
    expect(inside.save.at).toBe(cell(10, 10))
    expect(inside.save.snapshot.armed).toBe(true)
  })

  test('a reload before the first station leaves you unarmed', () => {
    const a = opened()
    expect(a.breach.save.snapshot.armed).toBe(false)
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
