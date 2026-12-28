import { describe, expect, it } from 'vitest'
import { RUN_CLOCK } from '../data/running.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { dueEscape } from '../running/escapes.ts'
import { playRunning } from '../running/play.ts'
import { enter, tickRun } from '../running/step.ts'
import type { Run } from '../running/state.ts'
import { NEAR_TICKS, nearInZoo } from './nearView.ts'

const zoo = (seed: number): Run => Object.assign(playRunning(seed, 'follower', { days: 3 }).run, { firstEscapeOn: null })

/** Plays on at the first speed until one goes for its fence: who, when, and at which ticks before it somebody was said to be about to. */
function untilOne(run: Run, from: number): { readonly pens: readonly number[]; readonly tick: number; readonly said: ReadonlyMap<number, readonly number[]> } {
  const said = new Map<number, readonly number[]>()
  for (let quiet = from; run.tick < 9 * DAY_TICKS; quiet += 1 / RUN_CLOCK.ticksASecond) {
    said.set(run.tick, nearInZoo(run, quiet))
    tickRun(run)
    const due = dueEscape(run, quiet + 1 / RUN_CLOCK.ticksASecond)
    if (due) return { pens: due.case.pens, tick: run.tick, said }
  }
  throw new Error('nobody went')
}

describe('who is about to try its fence', () => {
  it('is said a quarter of a minute before it goes, by its name, and not sooner', () => {
    for (const seed of [101, 102, 103]) {
      const { pens, tick, said } = untilOne(zoo(seed), 0), before = [...said].filter(([t]) => t < tick && t >= tick - NEAR_TICKS + 5)
      expect(before.length).toBeGreaterThan(20)
      for (const [, who] of before) expect(who).toEqual(pens)
      expect([...said].filter(([t]) => t < tick - NEAR_TICKS).every(([, who]) => who.length === 0)).toBe(true)
    }
  }, 60_000)

  it('is another, or nobody, once a fence has been bought for it in that time', () => {
    const run = zoo(101)
    let quiet = 0
    while (!nearInZoo(run, quiet).length) { tickRun(run); quiet += 1 / RUN_CLOCK.ticksASecond }
    const [who] = nearInZoo(run, quiet)
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: who!, fence: 'electric' } })).toBe(true)
    expect(nearInZoo(run, quiet)).not.toContain(who)
  }, 60_000)
})
