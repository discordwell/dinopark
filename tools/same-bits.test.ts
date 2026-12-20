/**
 * R189 (4): his side's Mac made five of the six pinned levels differently from this machine at the same seed. ECMAScript
 * leaves the last bit of Math.sin, cos, atan2, hypot and their kin to the engine, and a one-bit change in Math.sin's
 * results moves exactly those five (all but thin). The rules now take them from src/core/geom/exactMath.ts; this proves
 * that making the levels and playing a whole night, through the proof's player as well, never asks Math for one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seedOf } from '../src/core/ids.ts'
import { doorNight } from './night-lead.ts'
import { playNight } from './night-measure.ts'
import { nightOn } from './night-parks.ts'
import { proofPlayer } from './proof/player.ts'
import { nodeEngine, playRun } from './proof/run.ts'

const UNSPECIFIED = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'exp', 'expm1', 'log', 'log1p', 'log2', 'log10', 'pow', 'cbrt', 'hypot'] as const

describe('the rules ask Math for nothing whose last bit the engine picks', () => {
  const calls = new Map<string, number>()
  beforeEach(() => {
    calls.clear()
    for (const name of UNSPECIFIED) {
      const real = Math[name] as (...a: number[]) => number
      vi.spyOn(Math, name).mockImplementation((...a: number[]) => {
        calls.set(name, (calls.get(name) ?? 0) + 1)
        return real(...a)
      })
    }
  })
  afterEach(() => vi.restoreAllMocks())

  it('making the six pinned levels', () => {
    for (const place of ['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced']) doorNight(place as never, 1)
    expect(Object.fromEntries(calls)).toEqual({})
  }, 60_000)

  it("a whole night of the scripted first-timer's on the compact park", () => {
    const { final } = playNight(nightOn('compact', 1), 'firstTimer')
    expect(final.act).toBe('ending')
    expect(Object.fromEntries(calls)).toEqual({})
  }, 120_000)

  it("the proof's run r2, day to ending", async () => {
    const seed = seedOf(3)
    const run = await playRun(seed, nodeEngine(seed), proofPlayer(), { moves: 20_000, clockSeconds: 7200 })
    expect(run.ended).toBe(true)
    expect(Object.fromEntries(calls)).toEqual({})
  }, 120_000)
})
