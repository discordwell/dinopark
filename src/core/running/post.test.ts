/** The post that waits (R308) and the garden that fills a morning at a time (R309). */
import { describe, expect, it } from 'vitest'
import { RUN_LETTERS, RUN_ROUNDS } from '../data/running.ts'
import { SCENERY_KINDS, SHED } from '../data/scenery.ts'
import { act } from '../frontback/actions.ts'
import type { FbPark } from '../frontback/park.ts'
import { hasCome } from '../frontback/pieces.ts'
import { betweenAsks } from '../view/runView.ts'
import { DAY_TICKS, ofDay, tickAt } from './clock.ts'
import { playRunning } from './play.ts'
import { askOf } from './rounds.ts'
import { shedBrings } from './shed.ts'
import { enter, replay, tickRun } from './step.ts'
import { cashOf, type Run } from './state.ts'

/** A zoo whose first ask is met, on the morning its pay and the next letter have come. */
function letterLies(): { run: Run; day: number; log: Parameters<typeof replay>[0] } {
  const { run, entries } = playRunning(2, 'optimiser', { days: 1, post: 'waits' })
  while (!run.sealed) tickRun(run)
  return { run, day: run.park.day + 1, log: { seed: 2, endsAt: 3, entries, tick: run.tick } }
}

describe('a letter that has come', () => {
  it('asks for nothing while it lies there, and its party’s money is in the purse once', () => {
    const { run, day } = letterLies()
    const paid = run.events.filter((e) => e.kind === 'party')
    expect(paid.map((e) => e.kind === 'party' && e.m)).toEqual([RUN_ROUNDS[0]!.grantM])
    expect(askOf(run)).toBeNull()
    const met = run.park.record.length
    while (run.park.day + 1 < day + 2) tickRun(run)
    expect(run.park.record).toHaveLength(met)
    expect(run.park.round).toBe(0)
    enter(run, { tick: run.tick, kind: 'open' })
    while (run.park.day + 1 < day + 3) tickRun(run)
    expect(run.events.filter((e) => e.kind === 'party')).toHaveLength(1)
  })

  it('is opened by a click, and its days are counted from then', () => {
    const { run, day } = letterLies()
    expect(enter(run, { tick: run.tick, kind: 'open' })).toBe(true)
    expect([run.park.round, run.park.deadline]).toEqual([1, day - 1 + RUN_ROUNDS[1]!.days])
    expect(enter(run, { tick: run.tick, kind: 'open' })).toBe(false)
    const late = letterLies().run
    while (ofDay(late.tick) < tickAt(18)) tickRun(late)
    enter(late, { tick: late.tick, kind: 'open' })
    // The gate had shut on its first day.
    expect(late.park.deadline).toBe(day + RUN_ROUNDS[1]!.days)
  })

  it('opens itself when it has lain long enough, and the log gives the same zoo again', () => {
    const { run, day, log } = letterLies()
    while (run.sealed) tickRun(run)
    expect(run.park.day + 1).toBe(day + RUN_LETTERS.waits)
    expect(run.park.round).toBe(1)
    const again = replay({ ...log, tick: run.tick })
    expect([again.park.round, cashOf(again), again.today.guests]).toEqual([run.park.round, cashOf(run), run.today.guests])
  })
})

it('the zoo’s last ask is followed by days with no letter, then by the Ministry’s, which waits in its turn', () => {
  let met = 0, sealed = 0, news = 0
  playRunning(2, 'optimiser', { post: 'waits', onTick(run) {
    // From the very tick the last party pays, the screen knows that nobody writes today.
    if (run.park.record.length === 3 && run.events.at(-1)?.kind === 'party' && run.events.at(-1)!.tick === run.tick) expect(betweenAsks(run)?.kind).toBe('none')
    if (!met && run.park.record.length === 3) met = run.park.day + 1
    if (met && !sealed && run.sealed) sealed = run.park.day + 1
    if (!news && run.stage === 'closing') news = run.park.day + 1
  } })
  expect(sealed - met).toBe(RUN_LETTERS.quietDays + 1)
  expect(news - sealed).toBe(RUN_LETTERS.lastWaits)
}, 60_000)

describe('the garden', () => {
  it('gets one new kind a morning, all of them in the end, and what has not come cannot be laid', () => {
    const { run } = playRunning(2, 'follower', { leaves: true, lines: 'good', gardens: 'none' })
    const came = run.events.concat().filter((e) => e.kind === 'shed')
    expect(run.park.shed).toHaveLength(new Set(run.park.shed).size)
    expect(run.park.shed!.length).toBe(SHED.first.length + Math.min(SHED.then.length, run.park.day))
    expect(new Set(came.map((e) => Math.floor(e.tick / DAY_TICKS))).size).toBe(came.length)
    const early = playRunning(2, 'follower', { days: 1 }).run.park
    const lamp = act({ ...early, cashM: 50, shed: SHED.first }, { type: 'decor', take: [], put: [{ kind: 'lamp', spot: 0, turn: 'south', look: 0, ink: 0 }] })
    expect(lamp.ok ? null : lamp.refusal.code).toBe('not-yet')
  }, 60_000)

  it('keeps back what nothing calls for yet, and lets the next go first', () => {
    const { park } = playRunning(2, 'follower', { days: 1 }).run
    const before = { ...park, round: 0, shed: [...SHED.first, 'lamp' as const] }
    expect(shedBrings(before)).toBe('fountain')
    expect(shedBrings({ ...before, round: 1 })).toBe('rack')
    // Everywhere but in the running zoo all of them are there.
    const island = { ...park, shed: undefined } as unknown as FbPark
    expect(SCENERY_KINDS.every((k) => hasCome(island, k))).toBe(true)
    expect(shedBrings(island)).toBeNull()
  })
})
