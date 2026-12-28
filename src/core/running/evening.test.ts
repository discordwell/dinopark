/** day-1, 2026-12-23: months 3 and 4 of the closing year with $65M "and nothing I wanted that would not stay behind". */
import { beforeAll, describe, expect, it } from 'vitest'
import { EVENING_TIMES, RUN_EVENING } from '../data/running.ts'
import { openZoo, keepZoo } from '../keep/zooKeep.ts'
import { eveningPlanned, eveningView, eveningsTold } from '../view/eveningView.ts'
import { calendarOf } from '../view/runView.ts'
import { DAYLIGHT, FALLS, isLast, months, monthsAt, ofMonth } from './clock.ts'
import { lightNow } from './light.ts'
import { eveningAhead, eveningsPast, postersShare, ridesOpen } from './evening.ts'
import { playRunning } from './play.ts'
import { enter, replay, tickRun, type RunLog } from './step.ts'
import { cashOf, type Run } from './state.ts'

/** A zoo some way into its closing year, with a coaster, as its log leaves it: a new one each time. */
let log: RunLog
beforeAll(() => { const { entries, run } = playRunning(5, 'careful', { days: 12, leaves: true, coasters: 'good' }); log = { seed: 5, endsAt: 3, entries, tick: run.tick } }, 120_000)
const zoo = (): Run => Object.assign(replay(log), { escape: null })
const until = (run: Run, day: number): void => { while (run.park.day < day && run.stage === 'closing') tickRun(run) }

describe('a night by lamplight', () => {
  // The owner, 2026-12-27: it is always day in the builder, but for an evening he calls.
  it('is the only month in which the light goes, for its last third', () => {
    const run = zoo(), dark: number[] = []
    run.park = { ...run.park, cashM: run.park.cashM + 50 }
    expect(enter(run, { tick: run.tick, kind: 'evening', pen: run.park.pens[0]!.id, ride: null, ahead: 1 })).toBe(true)
    const on = run.park.day + 1
    while (run.park.day < on + 2 && run.stage === 'closing') { tickRun(run); if (lightNow(run) !== DAYLIGHT) dark.push(run.tick) }
    expect(dark.length).toBeGreaterThan(300)
    expect(new Set(dark.map(monthsAt))).toEqual(new Set([on]))
    expect(ofMonth(dark[0]!)).toBeGreaterThanOrEqual(FALLS)
    expect(isLast(dark.at(-1)!)).toBe(true)
  }, 60_000)

  it('is paid for as its posters go up, one at a time, with an animal and a ride he has', () => {
    const run = zoo(), had = cashOf(run), pen = run.park.pens[2]!, ride = ridesOpen(run.park).at(-1)!
    run.park = { ...run.park, cashM: run.park.cashM + 50 }
    expect(run.stage).toBe('closing')
    for (const wrong of [{ pen: -4, ride: null, ahead: 1 }, { pen: pen.id, ride: -4, ahead: 1 }, { pen: pen.id, ride: null, ahead: 9 }]) expect(enter(run, { tick: run.tick, kind: 'evening', ...wrong })).toBe(false)
    expect(enter(run, { tick: run.tick, kind: 'evening', pen: pen.id, ride: ride.id, ahead: 1 })).toBe(true)
    expect(cashOf(run)).toBeCloseTo(had + 50 - RUN_EVENING.priceM, 6)
    expect(eveningPlanned(run)).toMatchObject({ evening: { name: pen.name, rideName: ride.name }, now: false })
    expect(enter(run, { tick: run.tick, kind: 'evening', pen: pen.id, ride: null, ahead: 0 })).toBe(false)
    expect(eveningView(run, {})).toBeNull()
  }, 60_000)

  it('brings more people than the same month without it, most of them to the one on its posters, and is counted', () => {
    const counts = [false, true].map((on) => {
      const run = zoo(), [star] = [...run.park.pens].sort((a, b) => a.id - b.id)
      run.park = { ...run.park, cashM: run.park.cashM + 50 }
      if (on) expect(enter(run, { tick: run.tick, kind: 'evening', pen: star!.id, ride: null, ahead: 1 })).toBe(true)
      const day = run.park.day + 1
      until(run, day + 1)
      return { run, all: run.past.at(-1)!.guests, star: run.past.at(-1)!.pens.get(star!.id)?.looked ?? 0 }
    })
    const [without, with_] = counts as [(typeof counts)[0], (typeof counts)[0]]
    expect(with_.all).toBeGreaterThan(without.all * 1.2)
    expect(with_.star).toBeGreaterThan(without.star * 1.3)
    expect(eveningsPast(with_.run)).toMatchObject([{ guests: with_.all }])
    expect(eveningAhead(with_.run)).toBeNull()
    expect(with_.run.events.some((e) => e.kind === 'evening' && e.evening.guests === with_.all)).toBe(true)
    expect(calendarOf(with_.run).filter((d) => d.lamps)).toHaveLength(1)
    expect(eveningsTold(eveningsPast(with_.run))).toContain(with_.all.toLocaleString('en-US'))
  }, 120_000)

  it('keeps people by its rail once the light has gone', () => {
    const late = [false, true].map((on) => {
      const run = zoo(), star = run.park.pens[0]!
      run.park = { ...run.park, cashM: run.park.cashM + 50 }
      if (on) enter(run, { tick: run.tick, kind: 'evening', pen: star.id, ride: null, ahead: 1 })
      until(run, run.park.day + 1)
      // Over a while, not at one tick of it: which parties stand there then turns on the scripted zoo.
      let stood = 0
      while (ofMonth(run.tick) < months(EVENING_TIMES.over)) { tickRun(run); if (ofMonth(run.tick) >= months(EVENING_TIMES.sets)) stood += run.parties.filter((p) => p.pen === star.id && p.doing === 'look').length }
      return stood
    })
    expect(late[1]).toBeGreaterThan(late[0]!)
  }, 60_000)

  it('is worth more the longer its posters hang, and less with an animal that has had its night', () => {
    const run = zoo(), pen = run.park.pens[0]!.id
    const share = (ahead: number): number => postersShare(run, { pen, ride: null, ahead })
    expect(share(1)).toBeGreaterThan(share(0))
    expect(share(2)).toBeGreaterThan(share(1))
    const before = share(1)
    run.evenings = [{ on: 1, hung: 0, month: 0, pen, name: 'x', species: 'triceratops', ride: null, rideName: null, guests: 900 }]
    expect(share(1)).toBeLessThan(before)
    expect(postersShare(run, { pen: run.park.pens[1]!.id, ride: null, ahead: 1 })).toBe(before)
  }, 60_000)

  it('is given with another where the one on its posters has gone, and is kept in a save', () => {
    const run = zoo(), star = run.park.pens[0]!
    run.park = { ...run.park, cashM: run.park.cashM + 50 }
    enter(run, { tick: run.tick, kind: 'evening', pen: star.id, ride: null, ahead: 1 })
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: star.id } })).toBe(true)
    const again = openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run
    expect(again.evenings).toEqual(run.evenings)
    until(run, monthsAt(run.tick) + 1)
    const now = eveningAhead(run)!
    expect(run.park.pens.some((p) => p.id === now.pen && p.name === now.name)).toBe(true)
  }, 60_000)
})
