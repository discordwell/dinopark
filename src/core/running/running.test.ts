/** The running zoo's rules (R245 to R247): what a player could check with the clock in hand. */
import { describe, expect, it } from 'vitest'
import { ROUNDS } from '../data/frontBack.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { RUN_CLOCK, RUN_ESCAPE, RUN_ROUNDS } from '../data/running.ts'
import { reading } from '../frontback/hand.ts'
import type { Action } from '../frontback/actions.ts'
import { newFbPark, penEnds } from '../frontback/park.ts'
import { best, penSpots } from '../testing/runningSpots.ts'
import { DAY_TICKS, OPEN_TICKS, tickAt } from './clock.ts'
import { playRunning } from './play.ts'
import { answersNow, breakOut, resultOf } from './rounds.ts'
import { gateOf, stepsTo } from './sights.ts'
import { enter, replay, runs, startRun, tickRun, type Entry } from './step.ts'
import { cashOf, type Run } from './state.ts'

const zoo = (seed = 7): Run => startRun({ seed, endsAt: 3 })
/** Ticks on, an escape on the way answered by the cheapest team. */
function go(run: Run, ticks: number): void {
  for (let i = 0; i < ticks && (runs(run) || run.escape); i++) {
    if (run.escape) enter(run, { tick: run.tick, kind: 'result', result: resultOf(run.escape.pen, answersNow(run)[0]!) })
    tickRun(run)
  }
}
const toDay = (run: Run, day: number, tick = 0): void => go(run, (day - 1) * DAY_TICKS + tick - run.tick)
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

  it('counts in a whole day as many guests as the stars promise', () => {
    const run = zoo()
    put(run, 'triceratops')
    put(run, 'stegosaurus')
    toDay(run, 3)
    expect(run.past[1]!.guests).toBeGreaterThanOrEqual(Math.floor(reading(run.park).guests * 0.98))
    expect(run.past[1]!.guests).toBeLessThanOrEqual(reading(run.park).guests + 5)
  })

  it('fills a new pen over the next hours, and sends everyone home by the next morning', () => {
    const run = zoo()
    put(run, 'triceratops')
    toDay(run, 1, tickAt(17.5))
    const { byHalf } = run.today
    const of = (from: number): number => [0, 1, 2, 3].reduce((n, i) => n + (byHalf[from + i] ?? 0), 0)
    const early = of(0), late = of(8)
    expect(late).toBeGreaterThan(early * 2)
    expect(run.parties.length).toBeGreaterThan(0)
    toDay(run, 2, 1)
    expect(run.parties).toEqual([])
  })

  it('keeps one account: what came in, less what was spent, is what is there', () => {
    const { run, entries } = playRunning(3, 'optimiser', { days: 6 })
    const days = [...run.past, run.today]
    const flow = days.reduce((n, d) => n + d.takenM - d.keptM - d.escapesM, 0)
    // The clicks' own prices, off a run of the same log that earns nothing between them.
    let spent = 0
    const shadow = startRun({ seed: 3, endsAt: 3 })
    let grants = RUN_ROUNDS[0]!.grantM
    let round = 0
    for (const e of entries) {
      while (shadow.tick < e.tick) {
        const before = cashOf(shadow), was = days.length
        const flows = shadow.today.takenM - shadow.today.keptM - shadow.today.escapesM
        tickRun(shadow)
        if (shadow.park.round !== round) { round = shadow.park.round; grants += cashOf(shadow) - before - (shadow.today.takenM - shadow.today.keptM - shadow.today.escapesM - flows) }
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
  it('stamps an ask met as its last guest comes in, and posts the next letter at dawn', () => {
    const run = zoo()
    put(run, 'triceratops')
    put(run, 'stegosaurus')
    while (!run.events.some((e) => e.kind === 'stamp') && run.tick < 3 * DAY_TICKS) go(run, 1)
    expect(run.today.counted).toBeGreaterThanOrEqual(ROUNDS[0]!.guests)
    expect(run.today.counted).toBeLessThan(ROUNDS[0]!.guests + 6)
    expect(run.park.record.at(-1)).toMatchObject({ round: 0, met: true, firstDeadline: true })
    const day = run.park.day
    toDay(run, day + 2, 15)
    expect(run.park.round).toBe(1)
    expect(run.park.deadline).toBe(run.park.day + RUN_ROUNDS[1]!.days)
  })

  it('gives a near miss one day more, a far one the bridge once, and then stamps it missed, with the clock running on', () => {
    const near = zoo()
    // Just short: the ask as it would be with a tenth less.
    put(near, 'triceratops')
    toDay(near, 3, OPEN_TICKS - 1)
    near.today.counted = Math.ceil(ROUNDS[0]!.guests * 0.93)
    go(near, 2)
    expect(near.park.late).toBe(true)
    expect(near.park.deadline).toBe(4)
    const far = zoo()
    toDay(far, 3, OPEN_TICKS + 1)
    expect(far.park.bridged).toBe(true)
    toDay(far, far.park.deadline, OPEN_TICKS + 1)
    expect(far.park.record.at(-1)).toMatchObject({ round: 0, met: false, bridged: true })
    expect(runs(far)).toBe(true)
    toDay(far, far.park.day + 2, 15)
    expect(far.park.round).toBe(1)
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
    toDay(run, 2, OPEN_TICKS)
    const pen = run.park.pens[0]!.id
    expect(run.today.pens.get(pen)!.gaveUp.far).toBeGreaterThan(0)
    expect(run.draw.get(pen)!.word).toBeLessThan(1)
    expect(run.today.guests).toBeLessThan(reading(run.park).guests)
  })

  it('find their way home when the pen they walk to is sold and its path taken up under them', () => {
    const run = zoo()
    put(run, 'triceratops')
    toDay(run, 1, tickAt(12))
    expect(run.parties.length).toBeGreaterThan(1)
    enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: run.park.pens[0]!.id } })
    go(run, 400)
    expect(run.parties).toEqual([])
  })
})

describe('an escape', () => {
  it('stops the clock till a result is handed back, takes its bill, and leaves the pen shut a while', () => {
    const run = zoo()
    put(run, 'triceratops')
    toDay(run, 1, tickAt(12))
    const pen = run.park.pens[0]!.id
    breakOut(run, pen)
    const at = run.tick, cash = cashOf(run)
    tickRun(run)
    expect(run.tick).toBe(at)
    expect(enter(run, { tick: at, kind: 'result', result: { pen, billM: 2, rounds: 'stun', team: 1 } } as Entry)).toBe(true)
    expect(cashOf(run)).toBeCloseTo(cash - 2, 9)
    tickRun(run)
    expect(run.tick).toBe(at + 1)
    expect(run.shut.has(pen)).toBe(true)
    go(run, RUN_ESCAPE.shutTicks + 1)
    expect(run.shut.has(pen)).toBe(false)
  })

  it('comes once by the day after keepers do, and never twice in a day', () => {
    for (const seed of [1, 2, 3, 4]) {
      const { run } = playRunning(seed, 'careful', { days: 9 })
      expect(run.escapes).toBeGreaterThanOrEqual(1)
      const days = run.park.breakouts.map((b) => b.day)
      expect(new Set(days).size).toBe(days.length)
    }
  })
})

describe('the year the zoo has to close', () => {
  const closing = (): Run => {
    const { run } = playRunning(2, 'optimiser')
    expect(run.stage).toBe('closing')
    return run
  }
  it('turns a month each dawn with the zoo still earning and still built in, names the island, and lets the player go', () => {
    const run = closing()
    const cash = cashOf(run)
    expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(false)
    go(run, DAY_TICKS)
    expect(run.move!.month).toBe(1)
    expect(cashOf(run)).toBeGreaterThan(cash)
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'rename', id: run.park.pens[0]!.id, name: 'Fern' } })).toBe(true)
    for (let m = 1; m < MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter; m++) go(run, DAY_TICKS)
    expect(run.events.some((e) => e.kind === 'news' && e.news === 'lease')).toBe(true)
    const left = cashOf(run)
    expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(true)
    expect(run.stage).toBe('moved')
    expect(run.move!.moved).toMatchObject({ forced: false, cashM: left })
  })
  it('moves the player at the year’s end', () => {
    const run = closing()
    go(run, DAY_TICKS * (MOVE_CLOCK.months + 1))
    expect(run.stage).toBe('moved')
    expect(run.move!.moved!.forced).toBe(true)
    // Staying on is worth less each month once the island is named: the last month draws well under the best.
    expect(run.past.at(-1)!.guests).toBeLessThan(Math.max(...run.past.map((d) => d.guests)) * 0.6)
    expect(runs(run)).toBe(false)
  })
})

it('has three speeds, the first a day of under two minutes', () => {
  expect(RUN_CLOCK.speeds).toHaveLength(3)
  expect(DAY_TICKS / RUN_CLOCK.ticksASecond).toBeLessThan(120)
})
