/** The running zoo's rules (R245 to R247): what a player could check with the clock in hand. */
import { describe, expect, it } from 'vitest'
import { ROUNDS } from '../data/frontBack.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { RUN_CLOCK, RUN_ESCAPE, RUN_LETTERS, RUN_ROUNDS, RUN_START_M, RUN_TALK, RUN_WHEN } from '../data/running.ts'
import { reading } from '../frontback/hand.ts'
import type { Action } from '../frontback/actions.ts'
import { newFbPark, penEnds } from '../frontback/park.ts'
import { startEscape } from '../control/escape.ts'
import { best, penSpots } from '../testing/runningSpots.ts'
import { DAYLIGHT, MONTH_TICKS, dateOf, isAt, lightAt, monthNamed, months } from './clock.ts'
import { breakOut, caseNow, dueEscape, threatNow } from './escapes.ts'
import { pull } from './guests.ts'
import { playRunning } from './play.ts'
import { gateOf, stepsTo } from './sights.ts'
import { enter, replay, runs, startRun, tickRun } from './step.ts'
import type { EscapeResult } from '../control/result.ts'
import { cashOf, type Run } from './state.ts'

const zoo = (seed = 7): Run => startRun({ seed, endsAt: 3 })
/** Ticks on. No escape comes but by `breakOut`: when one is due is the page's to ask. */
function go(run: Run, ticks: number): void {
  for (let i = 0; i < ticks && runs(run); i++) tickRun(run)
}
/** On to a month, the first is 1, and so far into it. */
const to = (run: Run, month: number, tick = 0): void => go(run, (month - 1) * MONTH_TICKS + tick - run.tick)
const put = (run: Run, species: 'triceratops' | 'stegosaurus' | 'gallimimus'): boolean => {
  const action = best(run.park, species)
  return action !== null && enter(run, { tick: run.tick, kind: 'act', action })
}

describe('the clock', () => {
  it('gives the same zoo from the same log, whenever it is run again', () => {
    const played = playRunning(5, 'follower', { days: 5 })
    const again = replay({ seed: 5, endsAt: 3, entries: played.entries, tick: played.run.tick })
    expect(again.tick).toBe(played.run.tick)
    expect(cashOf(again)).toBe(cashOf(played.run))
    expect(again.parties).toEqual(played.run.parties)
    expect(again.past.map((d) => d.guests)).toEqual(played.run.past.map((d) => d.guests))
    expect(again.past.some((d) => d.guests > 0)).toBe(true)
  })

  // The owner, 2026-12-27: "measured in months", as in RollerCoaster Tycoon.
  it('has months and years for a date, from March, year 1 on', () => {
    expect([0, 3, 9, 10, 15].map(dateOf)).toEqual(['March, year 1', 'June, year 1', 'December, year 1', 'January, year 2', 'June, year 2'])
    expect(monthNamed(1)).toBe('March')
    for (let t = 0; t < 3 * MONTH_TICKS; t += 7) expect(lightAt(t, false)).toBe(DAYLIGHT)
  })

  it('lets guests come at one rate and go when they have had enough, and brings nothing on the first of a month', () => {
    const { run, entries } = playRunning(5, 'follower', { days: 8 }), again = startRun({ seed: 5, endsAt: 3 }), tenths = Array.from({ length: 10 }, () => 0), first: string[] = []
    for (const e of [...entries, null]) {
      while (again.tick < (e?.tick ?? run.tick) && runs(again)) {
        const had = again.today.guests, told = again.told
        tickRun(again)
        if (again.park.day >= 4 && again.today.guests > had) tenths[Math.floor(((again.tick % MONTH_TICKS) / MONTH_TICKS) * 10)]! += again.today.guests - had
        if (again.tick % MONTH_TICKS < 5) first.push(...again.events.slice(again.events.length - (again.told - told)).map((x) => x.kind))
      }
      if (e) enter(again, e)
    }
    const mean = tenths.reduce((n, x) => n + x, 0) / 10
    for (const n of tenths) expect(n / mean).toBeGreaterThan(0.6)
    for (const n of tenths) expect(n / mean).toBeLessThan(1.5)
    expect(first.filter((k) => !['month', 'pay', 'held', 'fetched', 'out'].includes(k))).toEqual([])
    expect(run.parties.length).toBeGreaterThan(0)
  }, 60_000)

  it('counts the guests of the last 1,080 ticks, whatever the date', () => {
    const run = zoo()
    put(run, 'triceratops')
    to(run, 3, 400)
    const came = run.came
    // Those of the first part of this month and of the rest of the last one.
    expect(came).toBeGreaterThan(run.today.guests)
    expect(came).toBeLessThanOrEqual(run.past.at(-1)!.guests + run.today.guests)
    expect(run.cameAt.reduce((n, x) => n + x, 0)).toBe(came)
  })

  it('counts in a whole month as many guests as the stars promise', () => {
    const run = zoo()
    put(run, 'triceratops')
    put(run, 'stegosaurus')
    to(run, 3)
    expect(run.past[1]!.guests).toBeGreaterThanOrEqual(Math.floor(reading(run.park).guests * 0.98))
    expect(run.past[1]!.guests).toBeLessThanOrEqual(reading(run.park).guests + 5)
  })

  it('fills a new pen over a while, and has people in the zoo at every time of the month', () => {
    const run = zoo()
    put(run, 'triceratops')
    const tenth = (): number => { const had = run.today.guests; go(run, 108); return run.today.guests - had }
    const early = tenth()
    to(run, 1, 750)
    const late = tenth()
    expect(late).toBeGreaterThan(early * 2)
    for (let i = 0; i < 12; i++) { go(run, 108); expect(run.parties.length).toBeGreaterThan(0) }
  })

  it('keeps one account: what came in, less what was spent, is what is there', () => {
    const { run, entries } = playRunning(3, 'optimiser', { days: 6 })
    const days = [...run.past, run.today]
    const flow = days.reduce((n, d) => n + d.takenM - d.keptM - d.escapesM, 0)
    // The clicks' own prices, off a run of the same log that earns nothing between them.
    let spent = 0
    const shadow = startRun({ seed: 3, endsAt: 3 })
    let grants = RUN_START_M
    for (const e of entries) {
      while (shadow.tick < e.tick) {
        const before = cashOf(shadow), was = days.length
        const flows = shadow.today.takenM - shadow.today.keptM - shadow.today.escapesM
        tickRun(shadow)
        // A party's money comes with the post, by nobody's click.
        if (shadow.events.some((x) => x.tick === shadow.tick && x.kind === 'party')) grants += cashOf(shadow) - before - (shadow.today.takenM - shadow.today.keptM - shadow.today.escapesM - flows)
        expect(was).toBe(days.length)
      }
      const before = cashOf(shadow), bills = shadow.today.escapesM
      enter(shadow, e)
      spent += before - cashOf(shadow) - (shadow.today.escapesM - bills)
    }
    expect(cashOf(run)).toBeCloseTo(grants + flow - spent, 6)
  })
})

describe('the asks', () => {
  it('stamps an ask met as its last guest comes in, and the next letter lies there a while after', () => {
    const run = zoo()
    put(run, 'triceratops')
    put(run, 'stegosaurus')
    while (!run.events.some((e) => e.kind === 'stamp') && run.tick < 3 * MONTH_TICKS) go(run, 1)
    expect(run.came).toBeGreaterThanOrEqual(ROUNDS[0]!.guests)
    expect(run.came).toBeLessThan(ROUNDS[0]!.guests + 6)
    expect(run.park.record.at(-1)).toMatchObject({ round: 0, met: true, firstDeadline: true })
    go(run, months(RUN_LETTERS.post) - 1)
    expect(run.sealed).toBeNull()
    go(run, 1)
    expect(run.sealed?.round).toBe(1)
    // Opened in the first half of a month that one is counted, later it is not.
    while (!isAt(run.tick, 0.1)) go(run, 1)
    const { sealed, park } = run
    enter(run, { tick: run.tick, kind: 'open' })
    expect(run.park.round).toBe(1)
    expect(run.park.deadline).toBe(run.park.day + RUN_ROUNDS[1]!.months)
    run.park = park
    run.sealed = sealed
    while (!isAt(run.tick, 0.7)) go(run, 1)
    enter(run, { tick: run.tick, kind: 'open' })
    expect(run.park.deadline).toBe(run.park.day + RUN_ROUNDS[1]!.months + 1)
  })

  it('gives a near miss one month more, a far one the bridge once, and then stamps it missed, with the clock running on', () => {
    const near = zoo()
    // Just short: the ask as it would be with a tenth less.
    put(near, 'triceratops')
    to(near, 3, MONTH_TICKS - 2)
    near.came = Math.ceil(ROUNDS[0]!.guests * 0.93)
    go(near, 1)
    expect(near.park.late).toBe(true)
    expect(near.park.deadline).toBe(4)
    const far = zoo()
    to(far, 3, MONTH_TICKS - 1)
    expect(far.park.bridged).toBe(true)
    to(far, far.park.deadline, MONTH_TICKS - 1)
    expect(far.park.record.at(-1)).toMatchObject({ round: 0, met: false, bridged: true })
    expect(runs(far)).toBe(true)
    go(far, months(RUN_LETTERS.post))
    expect(far.sealed?.round).toBe(1)
  })
})

describe('the guests', () => {
  it('turn back from a pen too far to walk to, and the rest hear of it', () => {
    // The third round's land, wide enough for a pen at its far end.
    const wide = (): Run => startRun({ seed: 7, endsAt: null, park: { ...newFbPark(7), round: 2, bought: 2, cashM: 500, deadline: 9 } })
    const run = wide()
    let far: Action | null = null, most = 0
    for (const s of penSpots(run.park, 'gallimimus').filter((_, i) => i % 7 === 0)) {
      const trial = wide()
      enter(trial, { tick: 0, kind: 'act', action: s })
      const d = stepsTo(trial.park, gateOf(trial.park))[penEnds(trial.park.pens[0]!).front]!
      if (d > most) { most = d; far = s }
    }
    expect(most).toBeGreaterThan(24)
    enter(run, { tick: 0, kind: 'act', action: far! })
    to(run, 2, months(0.7))
    const pen = run.park.pens[0]!.id
    expect(run.today.pens.get(pen)!.gaveUp.far).toBeGreaterThan(0)
    expect(run.draw.get(pen)!.word).toBeLessThan(1)
    expect(run.today.guests).toBeLessThan(reading(run.park).guests)
  })

  it('find their way home when the pen they walk to is sold and its path taken up under them', () => {
    const run = zoo()
    put(run, 'triceratops')
    to(run, 1, months(0.7))
    expect(run.parties.length).toBeGreaterThan(1)
    enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: run.park.pens[0]!.id } })
    go(run, 400)
    expect(run.parties).toEqual([])
  })
})

describe('an escape', () => {
  const led = (pen: number, name: string, more: Partial<EscapeResult> = {}): EscapeResult => ({
    pen, billM: 0.2, rounds: 'stun', team: 1, hurt: 0, kind: 'first', rain: false, seconds: 40, menHurt: 0, sentHome: 0, animals: [{ pen, name, fate: 'home', hurt: false }], ...more,
  })
  const outAtNoon = (): Run => {
    const run = zoo()
    put(run, 'triceratops')
    to(run, 1, months(0.4))
    expect(breakOut(run, caseNow(run)!)).toBe(true)
    return run
  }

  // Sold in that moment, or with the clock stopped in it, there was no pen for the men to go to: the page stood still for good (a crawler, 2026-12-23).
  it('keeps what is out from being sold until it is home', () => {
    const run = outAtNoon(), { id } = run.park.pens[0]!, sell = { tick: run.tick, kind: 'act', action: { type: 'sell', id } } as const
    expect(enter(run, sell)).toBe(false)
    expect(startEscape(run.park, run.escape!.case).beasts).toHaveLength(1)
    expect(enter(run, { tick: run.tick, kind: 'result', result: led(id, run.park.pens[0]!.name) })).toBe(true)
    expect(enter(run, sell)).toBe(true)
  })

  it('lets people run for a moment, stops the clock till a result is handed back, takes its bill, and leaves the pen shut a while', () => {
    const run = outAtNoon()
    const pen = run.park.pens[0]!
    const at = run.tick
    go(run, 500)
    expect(run.tick).toBe(at + RUN_ESCAPE.beforeTicks)
    const cash = cashOf(run)
    expect(enter(run, { tick: run.tick, kind: 'result', result: led(pen.id, pen.name) })).toBe(true)
    expect(cashOf(run)).toBeCloseTo(cash - 0.2, 9)
    tickRun(run)
    expect(run.tick).toBe(at + RUN_ESCAPE.beforeTicks + 1)
    expect(run.shut.has(pen.id)).toBe(true)
    expect(run.park.broken).toEqual([])
    go(run, months(RUN_ESCAPE.shut) + 1)
    expect(run.shut.has(pen.id)).toBe(false)
  })

  it('that hurt people breaks the pen, empties the zoo when they were sent out, and keeps some away for months', () => {
    const run = outAtNoon()
    const pen = run.park.pens[0]!
    go(run, 500)
    enter(run, { tick: run.tick, kind: 'result', result: led(pen.id, pen.name, { hurt: 4, sentHome: 20 }) })
    expect(run.park.broken).toEqual([pen.id])
    expect(run.parties.every((p) => p.pen < 0)).toBe(true)
    expect(pull(run)).toBeCloseTo(1 - 4 * RUN_TALK.aHurt, 6)
    go(run, 2 * MONTH_TICKS + 5)
    expect(pull(run)).toBeLessThan(1)
    go(run, (RUN_TALK.hurtMonths - 2) * MONTH_TICKS)
    expect(pull(run)).toBe(1)
  })

  it('goes into the log with its result, and the same log gives the same zoo', () => {
    const { run, entries } = playRunning(5, 'follower', { days: 9 })
    expect(entries.some((e) => e.kind === 'out')).toBe(true)
    const again = replay({ seed: 5, endsAt: 3, entries: JSON.parse(JSON.stringify(entries)), tick: run.tick })
    expect(cashOf(again)).toBe(cashOf(run))
    expect(again.park.pens).toEqual(run.park.pens)
    expect(again.met).toEqual(run.met)
  })

  it('comes first a while after the keepers do, then never within four minutes of play of the last, and none is like the one before', () => {
    for (const seed of [1, 2, 3, 4]) {
      const { run, escapes } = playRunning(seed, 'careful', { days: 14 })
      expect(escapes.length).toBeGreaterThanOrEqual(1)
      expect(escapes[0]!.result.kind).toBe('first')
      for (let i = 1; i < escapes.length; i++) expect(escapes[i]!.at - escapes[i - 1]!.at).toBeGreaterThanOrEqual(RUN_ESCAPE.restSeconds)
      for (let i = 1; i < run.met.length; i++) expect(run.met[i]).not.toBe(run.met[i - 1])
    }
  })

  it('cannot come while the THREAT needle is at nothing, and is likelier the higher it stands', () => {
    const run = outAtNoon()
    go(run, 500)
    enter(run, { tick: run.tick, kind: 'result', result: led(run.park.pens[0]!.id, 'x') })
    // None can come before the round with keepers, and the needle says so.
    expect(threatNow(run, RUN_ESCAPE.restSeconds)).toBe(0)
    run.park = { ...run.park, round: 1 }
    let came = 0
    for (let i = 0; i < 3 * MONTH_TICKS; i++) { tickRun(run); if (dueEscape(run, RUN_ESCAPE.restSeconds - 1)) came++ }
    expect(came).toBe(0)
    expect(threatNow(run, 0)).toBe(0)
    expect(threatNow(run, 120)).toBeLessThan(threatNow(run, 240))
  })
})

describe('the year the zoo has to close', () => {
  const closing = (): Run => {
    const { run } = playRunning(2, 'optimiser')
    expect(run.stage).toBe('closing')
    return run
  }
  it('goes on month by month with the zoo still earning and still built in, names the island, and lets the player go', () => {
    const run = closing()
    const cash = cashOf(run)
    expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(false)
    go(run, MONTH_TICKS)
    expect(run.move!.month).toBe(1)
    expect(cashOf(run)).toBeGreaterThan(cash)
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'rename', id: run.park.pens[0]!.id, name: 'Fern' } })).toBe(true)
    // It is said a while into the month.
    const heard = new Set<string>()
    for (let i = 0; i < (MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter - 1) * MONTH_TICKS + months(RUN_WHEN.news); i++) {
      const { told } = run
      go(run, 1)
      for (const e of run.events.slice(run.events.length - (run.told - told))) if (e.kind === 'news') heard.add(e.news)
    }
    expect([...heard]).toContain('lease')
    const left = cashOf(run)
    expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(true)
    expect(run.stage).toBe('moved')
    expect(run.move!.moved).toMatchObject({ forced: false, cashM: left })
  })
  it('moves the player at the year’s end', () => {
    const run = closing()
    go(run, MONTH_TICKS * (MOVE_CLOCK.months + 1))
    expect(run.stage).toBe('moved')
    expect(run.move!.moved!.forced).toBe(true)
    // Staying on is worth less each month once the island is named: the last month draws well under the best.
    expect(run.past.at(-1)!.guests).toBeLessThan(Math.max(...run.past.map((d) => d.guests)) * 0.6)
    expect(runs(run)).toBe(false)
  })
})

it('has three speeds, the first a month of under two minutes', () => {
  expect(RUN_CLOCK.speeds).toHaveLength(3)
  expect(MONTH_TICKS / RUN_CLOCK.ticksASecond).toBeLessThan(120)
})
