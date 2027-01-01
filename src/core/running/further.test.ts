/**
 * day-6, 2026-12-26, who knows building games: every ask met two to four days early, "so far there was one choice, and it was small". An ask met before its
 * own day has a second half (R406): the money now, or more of it if by that day there is what its party would like to see.
 */
import { describe, expect, it } from 'vitest'
import { FURTHER, RUN_LETTERS, RUN_ROUNDS, RUN_WHEN } from '../data/running.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { furtherRow, furtherSaid, furtherView } from '../view/furtherWords.ts'
import { MONTH_TICKS, monthNamed, months, ofMonth } from './clock.ts'
import { isThere, shows } from './further.ts'
import { HURRIED, playRunning } from './play.ts'
import { cashOf, type Run } from './state.ts'
import { enter, replay, runs, tickRun, type RunLog } from './step.ts'

/** What is paid with the post is paid by then, and what a party that came round owes. */
const POST = months(Math.max(RUN_LETTERS.post, RUN_WHEN.party)) + 1, END = MONTH_TICKS - 1
/** A zoo as its first ask was met, a month and more before its date. */
function met(seed = 2): { run: Run; log: RunLog } {
  let at = -1
  const { entries } = playRunning(seed, 'optimiser', { days: 3, pace: HURRIED, onTick(run) { if (at < 0 && run.further) at = run.tick } })
  const log: RunLog = { seed, endsAt: 3, entries: entries.filter((e) => e.tick < at), tick: at }
  return { run: replay(log), log }
}
const till = (run: Run, day: number, t: number): void => { while (runs(run) && (run.park.day + 1 < day || ofMonth(run.tick) < t)) tickRun(run) }
const paid = (run: Run): number[] => run.events.flatMap((e) => (e.kind === 'party' ? [e.m] : []))

describe('an ask met before its own month', () => {
  it('is asked once more by its party, with the month, the three sums and a wish he has not met', () => {
    const { run } = met(), f = run.further!
    expect(f).toMatchObject({ round: 0, by: RUN_ROUNDS[0]!.months, nowM: RUN_ROUNDS[0]!.grantM, goes: false })
    expect(f.moreM).toBeGreaterThan(f.nowM)
    expect(f.elseM).toBeLessThan(f.nowM)
    expect(f.elseM).toBeGreaterThan(f.nowM / 2)
    expect(isThere(run, f.want)).toBe(false)
    const v = furtherView(run)!
    for (const m of [f.moreM, f.elseM]) expect(v.terms).toContain(`$${m}M`)
    expect(v.now).toContain(`$${f.nowM}M`)
    expect(v.says).toContain(monthNamed(f.by))
  })

  it('pays with the next post as ever where he says nothing, and nothing is left of the question', () => {
    const { run } = met(), day = run.park.day + 1
    expect(furtherRow(run)).toBeNull()
    while (run.letterAt !== null) tickRun(run)
    expect(run.park.day + 1).toBeLessThanOrEqual(day + 1)
    expect(paid(run)).toEqual([RUN_ROUNDS[0]!.grantM])
    expect(run.further).toBeUndefined()
    expect(run.sealed).not.toBeNull()
    till(run, RUN_ROUNDS[0]!.months + 2, POST)
    expect(paid(run)).toHaveLength(1)
  })

  it('waits for the letter\'s own month where he asks them to come; the next letter comes all the same', () => {
    for (const shown of [false, true]) {
      const { run } = met(), { by, moreM, elseM } = run.further!
      expect(enter(run, { tick: run.tick, kind: 'further', go: true })).toBe(true)
      expect(furtherRow(run)).toMatchObject({ day: by, there: false })
      const had = cashOf(run)
      while (run.letterAt !== null) tickRun(run)
      expect(paid(run)).toEqual([])
      expect(run.sealed).not.toBeNull()
      // Too late to think better of it: the post has gone by.
      expect(enter(run, { tick: run.tick, kind: 'further', go: false })).toBe(false)
      expect(had).toBeGreaterThan(0)
      // What they would like, there or not, as they come round at the end of it.
      if (shown) run.further = { ...run.further!, want: { kind: 'kinds', n: 1 } }
      till(run, by, END)
      expect(run.events.findLast((e) => e.kind === 'further')).toMatchObject({ further: { shown } })
      expect(furtherSaid(run.further!, false).pays).toContain(String(shown ? moreM : elseM))
      till(run, by + 1, POST)
      expect(paid(run)).toEqual([shown ? moreM : elseM])
      expect(run.further).toBeUndefined()
    }
  }, 60_000)

  it('can be thought better of until the next post', () => {
    const { run } = met()
    expect(enter(run, { tick: run.tick, kind: 'further', go: false })).toBe(false)
    expect(enter(run, { tick: run.tick, kind: 'further', go: true })).toBe(true)
    expect(furtherView(run)!.come).toBeNull()
    expect(enter(run, { tick: run.tick, kind: 'further', go: false })).toBe(true)
    while (run.letterAt !== null) tickRun(run)
    expect(paid(run)).toEqual([RUN_ROUNDS[0]!.grantM])
  })

  it('is kept with the zoo', () => {
    const { run } = met()
    enter(run, { tick: run.tick, kind: 'further', go: true })
    const again = openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run
    expect(again.further).toEqual(run.further)
  })
})

it('no party\'s money is lost by another\'s, and the Ministry\'s letter waits until the last has been', () => {
  let asked = 0
  // Not 5, 4 or 9: since the keepers come with the hundredth guest (R463), and since ways and rides keep apart (2026-12-31), their scripted builder looks for a gondola at every step and finds none, up to two minutes long.
  for (const seed of [2, 7, 11]) {
    const sums: number[] = [], due: number[] = []
    let told = 0, open: number | null = null
    playRunning(seed, 'optimiser', { pace: HURRIED, lines: 'good', further: (f) => { asked++; due.push(f.by); return true }, onTick(run) {
      if (run.stage === 'closing' && open === null) open = run.park.day + 1
      if (run.told === told) return
      for (const e of run.events.slice(told - run.told)) if (e.kind === 'party') sums.push(e.m)
      told = run.told
      // Never two at once.
      expect(run.further === undefined || run.further.by >= run.park.day).toBe(true)
    } })
    // Every ask that was met is paid once.
    expect(sums.length).toBeGreaterThanOrEqual(3)
    expect(sums.every((m) => m > 0)).toBe(true)
    if (open !== null) expect(open).toBeGreaterThan(Math.max(...due))
  }
  expect(asked).toBeGreaterThan(5)
}, 120_000)

it('what each would like is read off his own zoo', () => {
  const { run } = playRunning(3, 'optimiser', { days: 6, pace: HURRIED, lines: 'good' })
  const { park } = run, pens = park.pens.length
  expect(shows(run, { kind: 'kinds', n: 9 }).has).toBe(new Set(park.pens.map((p) => p.species)).size)
  expect(shows(run, { kind: 'each' })).toEqual({ has: 0, of: pens })
  expect(shows(run, { kind: 'ride', n: 2 }).has).toBeGreaterThan(0)
  expect(run.past.at(-1)!.most).toBeGreaterThan(0)
  expect(FURTHER.inside.times).toBeGreaterThan(1)
}, 60_000)
