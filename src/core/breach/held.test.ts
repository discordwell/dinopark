/** Held for the owner, Addendum 12 (2026-12-18): the four switches, and how a tool sets them per run. */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { ALL_05, HELD_05 } from '../data/held.ts'
import { seedOf } from '../ids.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { holding05, heldOf } from './held.ts'
import { withBodies } from './bodies.ts'
import { startBreach } from './start.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const cut = (): BreachAct => {
  const level = generateBreachLevel(park, risk, seedOf(1))
  return { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }
}

describe('the held decisions of 05', () => {
  it('are all off in the game as published', () => {
    expect(HELD_05).toEqual({ noFlares: false })
    expect(heldOf(cut().level)).toEqual(HELD_05)
  })

  it('a tool sets them at the cut: the level is made again with them, and the same switches change nothing', () => {
    const on = holding05(cut(), ALL_05)
    expect(heldOf(on.level)).toEqual(ALL_05)
    // R212: made again with the night's bodies, as the cut makes it.
    expect(on.level).toEqual(withBodies(generateBreachLevel(park, risk, seedOf(1), ALL_05), park, risk))
    expect(holding05(on, ALL_05)).toBe(on)
    const off = cut()
    expect(holding05(off, HELD_05)).toBe(off)
  })

  it('past the cut, nothing is made again', () => {
    const a = cut()
    const later: BreachAct = { ...a, breach: { ...a.breach, tick: 1 as never } }
    expect(holding05(later, ALL_05)).toBe(later)
  })
})
