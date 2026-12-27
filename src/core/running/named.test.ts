/**
 * day-5, 2026-12-26, who plays for the animals: THREAT had named Juniper, he bought her fence, it held, and two hours later Bramble was out. "I had NO
 * warning: the THREAT card had only spoken of Juniper"; "Nobody says WHY she wants out, whether she is unhappy" (R387).
 */
import { describe, expect, it } from 'vitest'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import { penById } from '../frontback/park.ts'
import { ROSTER } from '../data/risk.ts'
import { animalView, keeperIn, threatView, wellOf } from '../view/runView.ts'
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
    const tried = new Set<number>()
    for (const seed of [101, 102, 103, 104]) {
      const run = zoo(seed), first = threatView(run, 1e6)!
      // Behind wire it is out, and then there is a rest: nobody else goes that day.
      expect(first.then).toHaveLength(0)
      expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: first.pen!, fence: 'electric' } })).toBe(true)
      const card = threatView(run, 1e6)!, named = [...card.pens, ...card.then], bought = run.tick
      for (const id of named) expect(card.says).toContain(penById(run.park, id)!.name)
      let from = -1e6
      // Some hour of that day or the next (D251), and who goes after it the same day or the morning after that.
      for (let t = run.tick; t < 6 * DAY_TICKS; t++) {
        run.tick = t
        if (!run.parties.length) run.parties.push({} as never)
        const due = dueEscape(run, (t - from) / 10)
        if (!due) continue
        for (const id of due.case.pens) expect(named).toContain(id)
        if (due.held !== null) {
          expect(t - bought).toBeGreaterThanOrEqual(RUN_ESCAPE.freshHours * RUN_CLOCK.hourTicks)
          expect(Math.floor(t / DAY_TICKS) - Math.floor(bought / DAY_TICKS)).toBeLessThanOrEqual(1)
          tried.add(t - bought)
        }
        from = t
        if (due.held === null) { after++; break }
        expect(enter(run, { tick: t, kind: 'held', pen: due.held, case: due.case.kind })).toBe(true)
      }
    }
    expect(after).toBe(4)
    // Not every one at the same hour after it was bought.
    expect(tried.size).toBeGreaterThan(1)
  }, 60_000)

  it('is well, says a keeper on THREAT and on its card, before and for a day after; not of one that is hungry', () => {
    const run = zoo(101), t = threatView(run, 1e6)!, { name } = penById(run.park, t.pen!)!, frame = { signs: [], mends: [], need: { kind: 'open' as const } }
    const card = (quiet: number): string => animalView(run, t.pen!, null, frame, 0, keeperIn(run, quiet, t.pen!))!.notes?.map((n) => n.text).join() ?? ''
    expect(t.well).toContain(`A keeper: “${name} is well. `)
    expect(card(1e6)).toBe(t.well)
    expect(card(0)).toBe('')
    expect(enter(run, { tick: run.tick, kind: 'held', pen: t.pen!, case: 'first' })).toBe(true)
    run.tick += 60
    expect(card(6)).toBe(wellOf(run.park, [t.pen!], 'wanted'))
    expect(card(6)).toContain(`${name} is well. `)
    run.tick += DAY_TICKS
    expect(card(6)).not.toBe(wellOf(run.park, [t.pen!], 'wanted'))
    // day-7, 2026-12-27 (D304): "the keeper with one sentence for all of them". Of each animal another, and where somebody looks after it, by him, in words nobody else has.
    const { pens } = run.park, twelve = { ...run.park, pens: Array.from({ length: 12 }, (_, i) => ({ ...pens[0]!, id: 900 + i, name: `N${i}` })) }
    const words = (park: typeof run.park, id: number, how: 'wants' | 'wanted' = 'wants'): string => wellOf(park, [id], how)!.replace(/^[^“]*“\S+ /, '')
    expect(new Set(twelve.pens.map((p) => words(twelve, p.id))).size).toBe(12)
    expect(words(twelve, 900)).toBe('is well. It wants to see the other side.”')
    const his = { ...twelve, pens: twelve.pens.map((p, i) => ({ ...p, carer: i % 6 })) }
    for (const how of ['wants', 'wanted'] as const) expect(new Set(his.pens.map((p) => words(his, p.id, how))).size).toBe(12)
    his.pens.forEach((p) => expect(wellOf(his, [p.id], 'wants')).toMatch(new RegExp(`^${ROSTER[p.carer]}: “${p.name} is well\\. `)))
    // No keeper comes to it: that is why, and the line says so.
    const hungry = zoo(101)
    hungry.park = { ...hungry.park, buildings: hungry.park.buildings.filter((b) => b.kind !== 'yard') }
    expect(threatView(hungry, 1e6)).toMatchObject({ says: expect.stringContaining('Hungry'), well: null })
  }, 60_000)
})
