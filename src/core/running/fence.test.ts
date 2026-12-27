/**
 * Two strangers of 2026-12-23 paid $3M for an electric fence again and again, and the very animal got out: day-1 four times, breeds-4 "what
 * makes an electric fence worth $3M". A third, a day later, bought one after three warnings and saw that animal out the same day (day-2).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import type { FenceKind } from '../data/frontBack.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { threatView } from '../view/runView.ts'
import { MONTH_TICKS, isAt } from './clock.ts'
import { dueEscape, heldBy, triedOf, type Try } from './escapes.ts'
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
/** Ticks from one asking to the next. */
const STEP = MONTH_TICKS / RUN_CLOCK.steps
/** Every try of thirty months, each entered as the page does. */
function tries(run: Run): { out: number; held: number } {
  const n = { out: 0, held: 0 }
  let from = -1e6
  for (let day = run.park.day; day < 40; day++) for (let t = 0; t < MONTH_TICKS; t += STEP) {
    run.tick = day * MONTH_TICKS + t
    if (!run.parties.length) run.parties.push({} as never)
    const due = dueEscape(run, (run.tick - from) / RUN_CLOCK.ticksASecond)
    if (!due) continue
    from = run.tick
    if (due.held === null) { n.out++; run.met.push(due.case.kind); run.lastOut = due.case.pens[0]! } else { n.held++; expect(enter(run, { tick: run.tick, kind: 'held', pen: due.held, case: due.case.kind })).toBe(true) }
  }
  return n
}

describe('an electric fence', () => {
  it('stops the first try, after that one in two, and wire none', () => {
    const wire = tries(zoo('wire')), electric = tries(zoo('electric'))
    expect(wire.held).toBe(0)
    expect(wire.out).toBeGreaterThan(5)
    // No fewer tries behind either: it is what comes of them that the fence changes, and after one it held the rest is shorter.
    expect(electric.out + electric.held).toBeGreaterThanOrEqual(wire.out)
    expect(electric.out).toBeLessThan(wire.out)
    expect(electric.held).toBeGreaterThan(0)
    expect(electric.out).toBeGreaterThan(0)
    const { park } = zoo('electric'), pen = park.pens[0]!.id
    const tried = () => true, share = Array.from({ length: 1000 }, (_, i) => heldBy(park, [pen], tried, () => (i + 0.5) / 1000)).filter((x) => x === pen).length / 1000
    expect(share).toBeCloseTo(RUN_ESCAPE.holds, 2)
    expect(heldBy(park, [pen], () => false, () => 0.99)).toBe(pen)
    // Two together: a throw for each strong fence, none for wire.
    const two = [park.pens[0]!.id, park.pens[1]!.id], rolls = (...all: number[]) => () => all.shift()!
    expect(heldBy(park, two, tried, rolls(0.9, 0.1))).toBe(two[1])
    expect(heldBy(park, two, tried, rolls(0.9, 0.9))).toBeNull()
    expect(heldBy({ ...park, pens: park.pens.map((p) => (p.id === two[1] ? { ...p, fence: 'wire' as const } : p)) }, two, tried, rolls(0.9, 0.1))).toBeNull()
  }, 60_000)

  /** What comes before the first is out, and the first, as the page would enter them, from now on. */
  function untilOut(run: Run): Try[] {
    const all: Try[] = []
    let from = -1e6
    for (let day = run.park.day, end = day + 4; day < end; day++) for (let of = 0; of < MONTH_TICKS; of += STEP) {
      const t = (run.tick = day * MONTH_TICKS + of)
      if (!run.parties.length) run.parties.push({} as never)
      const named = threatView(run, 1e6)!.pen, due = dueEscape(run, (t - from) / RUN_CLOCK.ticksASecond)
      if (!due) continue
      all.push(due)
      from = t
      expect(due.case.pens).toContain(named)
      if (due.held === null) return all
      expect(enter(run, { tick: t, kind: 'held', pen: due.held, case: due.case.kind })).toBe(true)
    }
    return all
  }
  const before = (fence: FenceKind, seed: number): Run => { const run = Object.assign(zoo(fence), { seed, firstEscapeOn: null }); run.met.length = 0; return run }

  it('holds who was warned of, and the first out is another behind wire', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const run = before('wire', seed), warned = threatView(run, 1e6)!
      expect(warned.warns).toContain('Plain wire')
      expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: warned.pen!, fence: 'electric' } })).toBe(true)
      const [held, out, ...more] = untilOut(run)
      expect(held).toMatchObject({ held: warned.pen })
      expect(out).toMatchObject({ held: null })
      expect(out!.case.pens).not.toContain(warned.pen)
      expect(more).toHaveLength(0)
    }
  }, 60_000)

  it('lets the first of all out only after it has held, where there is no wire left', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const tries = untilOut(before('electric', seed)), out = tries.pop()!
      expect(out.held).toBeNull()
      expect(tries.map((t) => t.held)).toContain(out.case.pens[0])
      expect(tries.length).toBeLessThanOrEqual(RUN_ESCAPE.heldBefore)
    }
  }, 60_000)

  it('is spoken of by name for a while, tries take turns as if it had been out, and a save keeps it', () => {
    const run = zoo('electric'), pen = run.park.pens[1]!
    while (!isAt(run.tick, 1 / 3)) run.tick++
    expect(enter(run, { tick: run.tick, kind: 'held', pen: pen.id, case: 'hunter' })).toBe(true)
    // Not before it is seen to.
    expect(threatView(run, 1)!.says).not.toContain('it held')
    run.tick += 60
    expect(threatView(run, 1)!.says).toContain(`${pen.name} went for the fence, and it held`)
    expect(threatView(run, 1e6)!.says).not.toContain('it held')
    expect(run.escape).toBeNull()
    expect(run.park.broken).not.toContain(pen.id)
    const again = openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run
    expect(again.holds).toEqual(run.holds)
    expect(triedOf(['first', 'runner'], [{ kind: 'hunter', met: 1 }, { kind: 'pair', met: 2 }])).toEqual(['first', 'hunter', 'runner', 'pair'])
  }, 60_000)
})
