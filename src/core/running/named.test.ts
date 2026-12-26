/**
 * day-5, 2026-12-26, who plays for the animals: THREAT had named Juniper, he bought her fence, it held, and two hours later Bramble was out. "I had NO
 * warning: the THREAT card had only spoken of Juniper"; "Nobody says WHY she wants out, whether she is unhappy" (R387).
 */
import { describe, expect, it } from 'vitest'
import { penById } from '../frontback/park.ts'
import { animalView, keeperIn, threatView } from '../view/runView.ts'
import { DAY_TICKS } from './clock.ts'
import { dueEscape } from './escapes.ts'
import { playRunning } from './play.ts'
import { enter } from './step.ts'
import type { Run } from './state.ts'

/** A zoo on the morning it gets electric fences, before anybody was out. */
const zoo = (seed: number): Run => {
  const { run } = playRunning(seed, 'follower', { days: 3 })
  expect(run.met).toHaveLength(0)
  expect(run.park.pens.length).toBeGreaterThan(1)
  return Object.assign(run, { firstEscapeOn: null, tick: 3 * DAY_TICKS + 100 })
}

describe('who THREAT names', () => {
  it('is everybody who goes that day: with a new fence round the first, the one after it too', () => {
    let after = 0
    for (const seed of [101, 102, 103, 104]) {
      const run = zoo(seed), first = threatView(run, 1e6)!
      // Behind wire it is out, and then there is a rest: nobody else goes that day.
      expect(first.then).toHaveLength(0)
      expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: first.pen!, fence: 'electric' } })).toBe(true)
      const card = threatView(run, 1e6)!, named = [...card.pens, ...card.then]
      for (const id of named) expect(card.says).toContain(penById(run.park, id)!.name)
      let from = -1e6
      for (let t = run.tick; t < 5 * DAY_TICKS; t++) {
        run.tick = t
        if (!run.parties.length) run.parties.push({} as never)
        const due = dueEscape(run, (t - from) / 10)
        if (!due) continue
        for (const id of due.case.pens) expect(named).toContain(id)
        from = t
        if (due.held === null) { after++; break }
        expect(enter(run, { tick: t, kind: 'held', pen: due.held, case: due.case.kind })).toBe(true)
      }
    }
    expect(after).toBe(4)
  }, 60_000)

  it('is well, says a keeper on THREAT and on its card, before and for a day after; not of one that is hungry', () => {
    const run = zoo(101), t = threatView(run, 1e6)!, { name } = penById(run.park, t.pen!)!, frame = { signs: [], mends: [], need: { kind: 'open' as const } }
    const card = (quiet: number): string => animalView(run, t.pen!, null, frame, 0, keeperIn(run, quiet, t.pen!))!.notes?.map((n) => n.text).join() ?? ''
    expect(t.well).toContain(`${name} is well. It wants to see the other side.`)
    expect(card(1e6)).toBe(t.well)
    expect(card(0)).toBe('')
    expect(enter(run, { tick: run.tick, kind: 'held', pen: t.pen!, case: 'first' })).toBe(true)
    run.tick += 60
    expect(card(6)).toContain(`${name} is well. It only wanted to see the other side.`)
    run.tick += DAY_TICKS
    expect(card(6)).not.toContain('wanted')
    // No keeper comes to it: that is why, and the line says so.
    const hungry = zoo(101)
    hungry.park = { ...hungry.park, buildings: hungry.park.buildings.filter((b) => b.kind !== 'yard') }
    expect(threatView(hungry, 1e6)).toMatchObject({ says: expect.stringContaining('Hungry'), well: null })
  }, 60_000)
})
