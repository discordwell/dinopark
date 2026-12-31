import { describe, expect, it } from 'vitest'
import { RUN_CLOCK } from '../data/running.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { dueEscape, outIn } from '../running/escapes.ts'
import { playRunning } from '../running/play.ts'
import { enter, tickRun } from '../running/step.ts'
import type { Run } from '../running/state.ts'
import { STEP_TICKS } from '../running/unrest.ts'
import { NEAR_TICKS, nearInZoo } from './nearView.ts'

/** Ticks from the evening's last guests to the morning's first: whoever would go in them waits for people, and is said to be about to all that while. */
const NIGHT = 400

const zoo = (seed: number): Run => Object.assign(playRunning(seed, 'follower', { days: 3 }).run, { firstEscapeOn: null })

/** Plays on at the first speed until one goes for its fence: who, when, and at which ticks before it somebody was said to be about to. */
function untilOne(run: Run): { readonly pens: readonly number[]; readonly tick: number; readonly said: ReadonlyMap<number, readonly number[]> } {
  const said = new Map<number, readonly number[]>()
  while (run.tick < 9 * DAY_TICKS) {
    said.set(run.tick, nearInZoo(run))
    tickRun(run)
    const due = dueEscape(run)
    if (due) return { pens: due.pens, tick: run.tick, said }
  }
  throw new Error('nobody went')
}

describe('who is about to try its fence', () => {
  it('is said a quarter of a minute before it goes, by its name, and not sooner', () => {
    for (const seed of [101, 102, 103]) {
      const { pens, tick, said } = untilOne(zoo(seed)), before = [...said].filter(([t]) => t < tick && t >= tick - NEAR_TICKS + STEP_TICKS)
      expect(before.length).toBeGreaterThan(20)
      for (const [, who] of before) expect(who).toEqual(pens)
      expect([...said].filter(([t]) => t < tick - NEAR_TICKS - NIGHT).every(([, who]) => who.length === 0)).toBe(true)
    }
  }, 60_000)

  // A player of 2026-12-31: "the bar still said 1 s through about 1.5 s of play. I stopped believing the number."
  it('is said with the seconds that are left, to the tick', () => {
    for (const seed of [101, 103]) {
      const run = zoo(seed), said: (readonly [tick: number, seconds: number])[] = []
      while (!dueEscape(run)) { const s = nearInZoo(run).length ? outIn(run) : null; if (s !== null) said.push([run.tick, s]); tickRun(run) }
      expect(said.length).toBeGreaterThan(20)
      for (const [tick, seconds] of said) expect(seconds).toBeCloseTo((run.tick - tick) / RUN_CLOCK.ticksASecond, 6)
    }
  }, 60_000)

  it('is another, or nobody, once a fence has been bought for it in that time', () => {
    const run = zoo(101)
    while (!nearInZoo(run).length) tickRun(run)
    const [who] = nearInZoo(run)
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: who!, fence: 'electric' } })).toBe(true)
    expect(nearInZoo(run)).not.toContain(who)
  }, 60_000)
})
