/** R411: the town's paper wants one of them on its first page. For the days before the closing letter, on which day-6 had "21M and nothing I want". */
import { expect, it } from 'vitest'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { underIt } from '../view/pageWords.ts'
import { ofDay } from './clock.ts'
import { PAGE_MAX, pageAsks } from './firstPage.ts'
import { HURRIED, playRunning } from './play.ts'
import { cashOf, type Run } from './state.ts'
import { enter, replay, runs, tickRun } from './step.ts'
import { firstWith } from '../testing/isleWith.ts'

/** A zoo on the morning the paper writes, in the month that is the keepers' own. */
const { seed, entries, at } = firstWith(2, (seed) => {
  let at = -1, own = false
  const { entries } = playRunning(seed, 'optimiser', { pace: HURRIED, days: 9, onTick(run) { if (at < 0 && run.page) { at = run.tick; own = run.carers?.on === run.park.day + 1 } } })
  return own ? { seed, entries, at } : null
}, 24, 'a town\'s paper that asks in the month of the keepers\' own')
const morning = (): Run => replay({ seed, endsAt: 3, entries: entries.filter((e) => e.tick < at), tick: at })
const till = (run: Run, day: number, t: number): void => { while (runs(run) && (run.park.day + 1 < day || ofDay(run.tick) < t)) tickRun(run) }

/** On to the post that brings it. */
const printed = (run: Run): void => { while (runs(run) && run.page!.printed === undefined) tickRun(run) }

it('is asked in the month of his own, and printed with the next post, with his line under it', () => {
  const run = morning(), day = run.park.day + 1, pen = run.park.pens.at(-1)!, had = cashOf(run)
  expect(run.carers!.on).toBe(day)
  expect(pageAsks(run)).toBe(true)
  expect(enter(run, { tick: run.tick, kind: 'page', pen: pen.id, line: 'x'.repeat(PAGE_MAX + 1) })).toBe(false)
  expect(enter(run, { tick: run.tick, kind: 'page', pen: -4, line: '' })).toBe(false)
  expect(enter(run, { tick: run.tick, kind: 'page', pen: run.park.pens[0]!.id, line: 'first thought' })).toBe(true)
  // Changed as often as he likes, till it is printed.
  expect(enter(run, { tick: run.tick, kind: 'page', pen: pen.id, line: '  Come and  see for yourself ' })).toBe(true)
  expect(cashOf(run)).toBeCloseTo(had, 9)
  printed(run)
  expect(run.page).toMatchObject({ on: day, printed: day + 1, of: { pen: pen.id, name: pen.name, line: 'Come and see for yourself' } })
  expect(pageAsks(run)).toBe(false)
  expect(enter(run, { tick: run.tick, kind: 'page', pen: pen.id, line: 'too late' })).toBe(false)
  expect(openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run.page).toEqual(run.page)
  // It hangs there whatever becomes of the animal.
  enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: pen.id } })
  expect(run.page!.of!.name).toBe(pen.name)
  expect(underIt(run.page!)).toBe('Come and see for yourself')
}, 60_000)

it('left alone it takes the one most people went to see, brings nobody more and is never asked again', () => {
  const run = morning(), day = run.park.day + 1
  while (runs(run) && run.letterAt! > run.tick + 1) tickRun(run)
  const looked = run.past.at(-1)!.pens
  printed(run)
  const { of, own } = run.page!
  expect(own).toBe(true)
  for (const p of run.park.pens) expect(looked.get(p.id)?.looked ?? 0).toBeLessThanOrEqual(looked.get(of!.pen)!.looked)
  expect(underIt(run.page!)).toContain(of!.name)
  const page = run.page
  till(run, day + 2, 300)
  expect(run.page).toEqual(page)
}, 60_000)
