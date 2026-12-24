/** Two strangers of 2026-12-23 paid $3M for an electric fence again and again, and the very animal got out: day-1 four times, breeds-4 "what makes an electric fence worth $3M". */
import { beforeAll, describe, expect, it } from 'vitest'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import type { FenceKind } from '../data/frontBack.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { threatView } from '../view/runView.ts'
import { DAY_TICKS, ofDay } from './clock.ts'
import { dueEscape, heldBy, triedOf } from './escapes.ts'
import { playRunning } from './play.ts'
import { enter, replay, type RunLog } from './step.ts'
import type { Run } from './state.ts'

let log: RunLog
beforeAll(() => { const { entries, run } = playRunning(4, 'careful', { days: 6, leaves: true }); log = { seed: 4, endsAt: 3, entries, tick: run.tick } }, 60_000)
/** That zoo with every pen fenced alike, past its first escape, with people in it, and its rest over. */
const zoo = (fence: FenceKind): Run => {
  const run = replay(log)
  run.park = { ...run.park, pens: run.park.pens.map((p) => ({ ...p, fence })) }
  if (!run.met.length) run.met.push('first')
  return run
}
/** Every try of thirty days, each entered as the page does. */
function tries(run: Run): { out: number; held: number } {
  const n = { out: 0, held: 0 }
  let from = -1e6
  for (let day = run.park.day; day < 40; day++) for (let t = 0; t < DAY_TICKS; t += RUN_CLOCK.hourTicks / 2) {
    run.tick = day * DAY_TICKS + t
    if (!run.parties.length) run.parties.push({} as never)
    const due = dueEscape(run, (run.tick - from) / RUN_CLOCK.ticksASecond)
    if (!due) continue
    from = run.tick
    if (due.held === null) { n.out++; run.met.push(due.case.kind); run.lastOut = due.case.pens[0]! } else { n.held++; expect(enter(run, { tick: run.tick, kind: 'held', pen: due.held, case: due.case.kind })).toBe(true) }
  }
  return n
}

describe('an electric fence', () => {
  it('stops one try in two, and wire none', () => {
    const wire = tries(zoo('wire')), electric = tries(zoo('electric'))
    expect(wire.held).toBe(0)
    expect(wire.out).toBeGreaterThan(5)
    // As many tries behind either: it is what comes of them that the fence changes.
    expect(Math.abs(electric.out + electric.held - wire.out)).toBeLessThanOrEqual(2)
    expect(electric.held).toBeGreaterThan(0)
    expect(electric.out).toBeGreaterThan(0)
    const { park } = zoo('electric'), pen = park.pens[0]!.id
    const share = Array.from({ length: 1000 }, (_, i) => heldBy(park, [pen], () => (i + 0.5) / 1000)).filter((x) => x === pen).length / 1000
    expect(share).toBeCloseTo(RUN_ESCAPE.holds, 2)
    // Two together: a throw for each strong fence, none for wire.
    const two = [park.pens[0]!.id, park.pens[1]!.id], rolls = (...all: number[]) => () => all.shift()!
    expect(heldBy(park, two, rolls(0.9, 0.1))).toBe(two[1])
    expect(heldBy(park, two, rolls(0.9, 0.9))).toBeNull()
    expect(heldBy({ ...park, pens: park.pens.map((p) => (p.id === two[1] ? { ...p, fence: 'wire' as const } : p)) }, two, rolls(0.9, 0.1))).toBeNull()
  }, 60_000)

  it('never holds the first of all', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const run = Object.assign(zoo('electric'), { seed, firstEscapeOn: null })
      run.met.length = 0
      let due = null
      for (let t = 0; t < DAY_TICKS && !due; t += RUN_CLOCK.hourTicks / 2) { run.tick = run.park.day * DAY_TICKS + t; if (!run.parties.length) run.parties.push({} as never); due = dueEscape(run, 1e6) }
      expect(due).toMatchObject({ held: null })
    }
  }, 60_000)

  it('is spoken of by name for the rest of the day, tries take turns as if it had been out, and a save keeps it', () => {
    const run = zoo('electric'), pen = run.park.pens[1]!
    while (ofDay(run.tick) !== 5 * RUN_CLOCK.hourTicks) run.tick++
    expect(enter(run, { tick: run.tick, kind: 'held', pen: pen.id, case: 'hunter' })).toBe(true)
    expect(threatView(run, 1)!.says).toContain(`${pen.name} went for the fence at 12:00, and it held`)
    expect(threatView(run, 1e6)!.says).not.toContain('it held')
    expect(run.escape).toBeNull()
    expect(run.park.broken).not.toContain(pen.id)
    const again = openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run
    expect(again.holds).toEqual(run.holds)
    expect(triedOf(['first', 'runner'], [{ kind: 'hunter', met: 1 }, { kind: 'pair', met: 2 }])).toEqual(['first', 'hunter', 'runner', 'pair'])
  }, 60_000)
})
