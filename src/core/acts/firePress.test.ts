/**
 * The feel lane, round one, step 1 (strangers local-3 and local-4 at a real frame rate, 2026-12-18: "About one press
 * in three did not fire when I pressed quickly"; "Two of four presses fired when I pressed faster"). The rifle keeps
 * its rate (AMMO.fireSeconds), but a press made inside it is held in hand, one and not a queue, and fires the tick the
 * rate allows. tools/feel/presses.ts measures the same through the page.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import { AMMO } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { seedOf } from '../ids.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { playOpening } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from './breach.ts'
import { startBreach } from '../breach/start.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const level = corridorLevel()
const armed = (rounds: number): BreachAct => {
  const a = playOpening({ version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
  return { ...a, breach: { ...a.breach, armed: true, rounds, actors: [], attention: [] } }
}
const RATE_TICKS = Math.round(AMMO.fireSeconds * TICK_HZ)

/** Plays `ticks` ticks pressing fire on the ticks in `presses`; returns the ticks (from 0) each shot or dry click came on. */
function press(act: BreachAct, presses: readonly number[], ticks: number): { shots: number[]; dry: number[] } {
  let state: BreachAct = act
  const shots: number[] = []
  const dry: number[] = []
  for (let t = 0; t < ticks; t++) {
    const input: FirstPersonInput = { ...IDLE_INPUT, fire: presses.includes(t) }
    const next = advanceBreach(state, input)
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    const kinds = next.events.map((e: GameEvent) => e.kind)
    if (kinds.includes('shot')) shots.push(t)
    if (kinds.includes('dryFire')) dry.push(t)
    state = next.state
  }
  return { shots, dry }
}

describe('every press fires, or says why not', () => {
  test('a press inside the rate fires the tick the rate allows', () => {
    expect(press(armed(10), [0, 3], 20).shots).toEqual([0, RATE_TICKS])
  })

  test('presses faster than the rate: one held in hand, not a queue', () => {
    // Eight a second for a second: the rifle fires at its rate and no press is left over once they stop.
    const presses = Array.from({ length: 8 }, (_, i) => Math.round((i * TICK_HZ) / 8))
    const { shots } = press(armed(20), presses, 2 * TICK_HZ)
    expect(shots[0]).toBe(0)
    for (let i = 1; i < shots.length; i++) expect(shots[i]! - shots[i - 1]!).toBe(RATE_TICKS)
    expect(shots.at(-1)).toBeLessThanOrEqual(presses.at(-1)! + RATE_TICKS)
    expect(shots.length).toBe(Math.ceil(presses.at(-1)! / RATE_TICKS) + 1)
  })

  test('two presses inside one wait give one shot', () => {
    expect(press(armed(10), [0, 2, 5], 30).shots).toEqual([0, RATE_TICKS])
  })

  test('the last round fired, a press inside the rate clicks dry when it allows', () => {
    const { shots, dry } = press(armed(1), [0, 4], 20)
    expect(shots).toEqual([0])
    expect(dry).toEqual([RATE_TICKS])
  })
})
