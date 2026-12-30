/** The post that waits (R308) and the garden that fills a month at a time (R309). */
import { afterEach, describe, expect, it } from 'vitest'
import { TUNNELS } from '../data/frontBack.ts'
import { RUN_LETTERS, RUN_ROUNDS } from '../data/running.ts'
import { FOLK_THINGS } from '../data/folk.ts'
import { GIVEN, SCENERY_KINDS, SHED } from '../data/scenery.ts'
import { act, type Action } from '../frontback/actions.ts'
import { readLines } from '../frontback/line.ts'
import type { FbPark } from '../frontback/park.ts'
import { hasCome, spotAt } from '../frontback/pieces.ts'
import { plantSays } from '../view/gardenView.ts'
import { betweenAsks } from '../view/runView.ts'
import { DAY_TICKS, isAt, months } from './clock.ts'
import { playRunning } from './play.ts'
import { askOf } from './rounds.ts'
import { shedBrings } from './shed.ts'
import { enter, replay, tickRun } from './step.ts'
import { cashOf, type Run } from './state.ts'

/** A zoo whose first ask is met, as its pay and the next letter have come. */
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

  it('is opened by a click, and its months are counted from then', () => {
    const { run } = letterLies()
    while (!isAt(run.tick, 0.2)) tickRun(run)
    const early = run.park.day
    expect(enter(run, { tick: run.tick, kind: 'open' })).toBe(true)
    expect([run.park.round, run.park.deadline]).toEqual([1, early + RUN_ROUNDS[1]!.months])
    expect(enter(run, { tick: run.tick, kind: 'open' })).toBe(false)
    const late = letterLies().run
    while (!isAt(late.tick, 0.8)) tickRun(late)
    const on = late.park.day
    enter(late, { tick: late.tick, kind: 'open' })
    // Most of its first month was over.
    expect(late.park.deadline).toBe(on + 1 + RUN_ROUNDS[1]!.months)
  })

  it('opens itself when it has lain long enough, and the log gives the same zoo again', () => {
    const { run, log } = letterLies(), came = run.tick
    while (run.sealed) tickRun(run)
    expect(run.tick - came).toBe(months(RUN_LETTERS.waits))
    expect(run.park.round).toBe(1)
    const again = replay({ ...log, tick: run.tick })
    expect([again.park.round, cashOf(again), again.today.guests]).toEqual([run.park.round, cashOf(run), run.today.guests])
  })
})

it('the zoo’s last ask is followed by months with no letter, then by the Ministry’s, which waits in its turn', () => {
  let met = 0, sealed = 0, news = 0
  playRunning(2, 'optimiser', { post: 'waits', onTick(run) {
    // From the very tick the last party pays, the screen knows that nobody writes now.
    if (run.park.record.length === 3 && run.events.at(-1)?.kind === 'party' && run.events.at(-1)!.tick === run.tick) expect(betweenAsks(run)?.kind).toBe('none')
    if (!met && run.park.record.length === 3) met = run.tick
    if (met && !sealed && run.sealed) sealed = run.tick
    if (!news && run.stage === 'closing') news = run.tick
  } })
  expect(sealed - met).toBeGreaterThanOrEqual(months(RUN_LETTERS.quiet + RUN_LETTERS.post))
  expect(news - sealed).toBe(months(RUN_LETTERS.lastWaits))
}, 60_000)

// Where tunnels are offered they hide the staff paths, and no roof comes (data/frontBack.ts TUNNELS).
const offered = TUNNELS.offered
afterEach(() => { TUNNELS.offered = offered })

describe('the garden', () => {
  it.each([false, true])('gets one new kind a month, all of them in the end, and what has not come cannot be laid; tunnels offered: %s', (tunnels) => {
    TUNNELS.offered = tunnels
    const { run } = playRunning(2, 'follower', { leaves: true, lines: 'good', gardens: 'none' })
    const came = run.events.concat().filter((e) => e.kind === 'shed')
    expect(run.park.shed).toHaveLength(new Set(run.park.shed).size)
    // One a month; the roof alone comes the moment it is called for.
    const waits = came.filter((e) => e.piece !== 'roof')
    expect(run.park.shed!.length).toBe(SHED.first.length + Math.min(SHED.then.length - (tunnels ? 1 : 0), run.park.day))
    expect(run.park.shed!.includes('roof')).toBe(!tunnels)
    expect(new Set(waits.map((e) => Math.floor(e.tick / DAY_TICKS))).size).toBe(waits.length)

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
    // But for what is built for somebody first (data/folk.ts).
    expect(SCENERY_KINDS.filter((k) => !hasCome(island, k))).toEqual([...GIVEN, ...FOLK_THINGS])
    expect(shedBrings(island)).toBeNull()
    // R439: what a zoo has from its beginning one kept from before that has as well.
    expect(['swing', 'seesaw', 'sandpit', 'lamp'].map((k) => hasCome({ shed: ['flowers', 'bench'] }, k as 'swing'))).toEqual([true, true, true, false])
  })
})

// day-1, 2026-12-23: from day 4 he tried hedges and blossoms against a lane his riders looked down on; the roof that does it came on day 7.
it('brings the roof as the first cabin looks down on a lane, and says of a hedge there that it hides nothing from above', () => {
  TUNNELS.offered = false
  let opened = -1, came = -1
  const { run } = playRunning(3, 'optimiser', { lines: 'good', onTick(r) {
    if (opened < 0 && r.park.lines?.some((l) => l.open && readLines(r.park).get(l.id)!.marks.some((m) => m.mark === 'works'))) opened = r.tick
    if (came < 0 && r.park.shed?.includes('roof')) came = r.tick
  } })
  expect(opened).toBeGreaterThan(0)
  expect(came).toBe(opened)
  const line = run.park.lines!.find((l) => l.open && readLines(run.park).get(l.id)!.marks.some((m) => m.mark === 'works'))
  if (!line) return
  const lane = readLines(run.park).get(line.id)!.marks.flatMap((m) => (m.mark === 'works' ? m.cells : []))
  const rich = { ...run.park, cashM: 50 }, hedge = lane.flatMap((c) => [c - 1, c + 1, c - 30, c + 30]).flatMap((c) => [0, 1, 2, 3].map((k): Extract<Action, { type: 'decor' }> => ({ type: 'decor', take: [], put: [{ kind: 'hedge', spot: spotAt((c % 30) * 4 + k, Math.floor(c / 30) * 4 + k), turn: 'south', look: 0, ink: 0 }] }))).find((a) => act(rich, a).ok)
  expect(hedge).toBeDefined()
  expect(plantSays(rich, 'hedge', hedge!, act(rich, hedge!)).map((l) => l.text).join(' ')).toContain('still see staff areas: use a roof.')
}, 60_000)
