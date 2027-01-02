/** day-4, 2026-12-26: "$80M and nothing here I want to buy with it any more: I wait for the island ... Boredom is starting" (R382). */
import { beforeAll, describe, expect, it } from 'vitest'
import { EVENING_TIMES, LAST_DAY, RUN_CLOSING } from '../data/running.ts'
import { KIND, penEnds, xOf, yOf, type FbPiece } from '../frontback/park.ts'
import { spotAt } from '../frontback/pieces.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { leaseMonth } from '../frontback/move.ts'
import { CLOSING_STAGE } from '../view/handbookClosing.ts'
import { LAST_DAY_NO } from '../view/noWords.ts'
import { moveAway } from './rounds.ts'
import { lastDayLine, lastDayView } from '../view/lastDayView.ts'
import { DAY_TICKS, months, ofDay } from './clock.ts'
import { councilOf } from './council.ts'
import { dueEscape, nextNow } from './escapes.ts'
import { ridesOpen } from './evening.ts'
import { pull, staysOn } from './guests.ts'
import { lastDayAhead, lastDayBackM, lastDayM, lastDayNow, lastDayRefused, type LastDayAsked } from './lastDay.ts'
import { playRunning } from './play.ts'
import { enter, tickRun } from './step.ts'
import { firstWith } from '../testing/isleWith.ts'
import { cashOf, type Run } from './state.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { hiddenAt, walkWay } from './walkWay.ts'

let base: Run
// The island is named some months on, and a day is two: whoever stops in the fifth month has it named before the day after is over.
beforeAll(() => {
  base = firstWith(5, (seed) => { const { run } = playRunning(seed, 'careful', { days: 12, leaves: { builds: true, lobby: false, takes: () => false, buys: false, goodbye: false, stays: 12 }, coasters: 'good' }); return run.move && run.move.month <= LAST_DAY.from && ridesOpen(run.park).length && run.park.pens.length > 3 ? run : null }, 24, 'a closing zoo before its fifth month, with a ride and four pens')
}, 240_000)
const until = (run: Run, day: number): void => { while (run.park.day < day && run.stage === 'closing') tickRun(run) }
/** The zoo as the fourth month begins, with money. */
function zoo(cashM = 120): Run {
  const run = structuredClone(base)
  // Whatever was out as the player stopped is home: the clock stands while one is.
  run.escape = null
  while (run.move!.month < LAST_DAY.from || ofDay(run.tick) > 100) tickRun(run)
  run.park = { ...run.park, cashM }
  run.flowM = 0
  return run
}
const asked = (run: Run, over: Partial<LastDayAsked> = {}): LastDayAsked =>
  ({ walk: run.park.pens.slice(0, 4).map((p, i) => ({ pen: p.id, float: i % 2 === 0 })), sky: run.park.pens.slice(0, 2).map((p) => p.id), ride: ridesOpen(run.park)[0]!.id, face: run.park.pens[1]!.id, ahead: 1, ...over })
const name = (run: Run, a: LastDayAsked): boolean => enter(run, { tick: run.tick, kind: 'lastDay', ...a })

describe('the town\'s last day', () => {
  it('is asked for from the fourth month on, and paid for as it is named; named anew it costs or gives back the difference, called off all of it', () => {
    const early = zoo(), run = zoo(), had = cashOf(run), a = asked(run), m = lastDayM(run.park, a)
    early.move = { ...early.move!, month: LAST_DAY.from - 1 }
    expect(lastDayRefused(early, { ...a, sky: [], ride: null, face: null })).toBe('early')
    expect(lastDayView(early, {})).toBeNull()
    expect(m).toBeGreaterThan(10)
    expect(name(run, a)).toBe(true)
    expect(cashOf(run)).toBeCloseTo(had - m, 6)
    expect(run.goodbye).toBe(run.move!.month + 1)
    const less = { ...a, sky: [], walk: a.walk.slice(1) }
    expect(name(run, less)).toBe(true)
    expect(cashOf(run)).toBeCloseTo(had - lastDayM(run.park, less), 6)
    expect(lastDayLine(run)).toMatchObject({ can: true })
    expect(enter(run, { tick: run.tick, kind: 'noLastDay' })).toBe(true)
    expect(cashOf(run)).toBeCloseTo(had, 6)
    expect([run.lastDay, run.goodbye]).toEqual([undefined, null])
  }, 60_000)

  it('says why it is not to be so, and takes no money then', () => {
    const run = zoo(20), had = cashOf(run), a = asked(run), [first] = run.park.pens
    const cases: readonly (readonly [Partial<LastDayAsked>, string])[] = [
      [{}, 'cash'], [{ walk: [] }, 'nobody'], [{ walk: [{ pen: -9, float: false }], sky: [], ride: null }, 'who'], [{ walk: [{ pen: first!.id, float: false }], sky: [-3], ride: null }, 'who'], [{ ride: -9, sky: [] }, 'ride'],
      [{ walk: [{ pen: first!.id, float: false }, { pen: first!.id, float: true }] }, 'many'], [{ ahead: 9 }, 'months'], [{ ahead: -1 }, 'months'],
    ]
    for (const [over, why] of cases) {
      expect(lastDayRefused(run, { ...a, ...over }), why).toBe(why)
      expect(name(run, { ...a, ...over })).toBe(false)
      if (why !== 'cash') expect(LAST_DAY_NO[why as keyof typeof LAST_DAY_NO]).toMatch(/^[A-Z].*\.$/)
    }
    expect(cashOf(run)).toBeCloseTo(had, 9)
    while (ofDay(run.tick) < months(EVENING_TIMES.till)) tickRun(run)
    expect(lastDayRefused(run, { ...a, ahead: 0, walk: a.walk.slice(1, 2), sky: [], ride: null })).toBe('late')
    // One such evening at a time.
    const lamps = zoo()
    expect(enter(lamps, { tick: lamps.tick, kind: 'evening', pen: first!.id, ride: null, ahead: 1 })).toBe(true)
    expect(lastDayRefused(lamps, asked(lamps))).toBe('evening')
    expect(name(lamps, asked(lamps, { ahead: 2 }))).toBe(true)
    const day = zoo()
    name(day, asked(day))
    expect(enter(day, { tick: day.tick, kind: 'evening', pen: first!.id, ride: null, ahead: 1 })).toBe(false)
    expect(enter(day, { tick: day.tick, kind: 'evening', pen: first!.id, ride: null, ahead: 2 })).toBe(true)
  }, 120_000)

  it('brings everybody once, the more the more is on it; is counted, for the council too; and nobody stays away after it before the island is named', () => {
    const days = [null, { walk: [], sky: [], ride: null, face: null }, {}].map((over) => {
      const run = zoo(), day = run.park.day + 1
      if (over) expect(name(run, asked(run, over))).toBe(true)
      expect(councilOf(run).goodbye).toBeNull()
      until(run, day)
      const on = pull(run), council = councilOf(run)
      until(run, day + 1)
      return { run, on, council, guests: run.past.at(-1)!.guests, after: staysOn(run), told: councilOf(run) }
    })
    const [quiet, free, big] = days as [(typeof days)[0], (typeof days)[0], (typeof days)[0]]
    expect(free.on / quiet.on).toBeCloseTo(1 + RUN_CLOSING.goodbye, 2)
    expect(free.guests).toBeGreaterThan(quiet.guests * 1.25)
    expect(big.guests).toBeGreaterThan(free.guests * 1.03)
    expect(big.told.goodbye).toBe(big.guests)
    expect(big.told.m).toBeGreaterThan(quiet.told.m)
    expect(big.after).toBe(1)
    expect(lastDayAhead(big.run)).toBeNull()
    expect(name(big.run, asked(big.run))).toBe(false)
  }, 180_000)

  it('is held with whoever is there that morning, and what was paid for the others comes back', () => {
    const run = zoo(), a = asked(run), [gone, stays] = a.walk
    name(run, a)
    const paid = run.lastDay!.paidM
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: gone!.pen } })).toBe(true)
    until(run, run.park.day + 1)
    const now = lastDayNow(run)!
    expect(now.walk.map((w) => w.pen)).toEqual(a.walk.slice(1).map((w) => w.pen))
    expect(now.walk[0]!.pen).toBe(stays!.pen)
    expect(now.sky).not.toContain(gone!.pen)
    expect(now.paidM).toBeLessThan(paid)
    expect(now.paidM).toBeCloseTo(lastDayM(run.park, { ...a, sky: a.sky.filter((id) => id !== gone!.pen) }), 6)
  }, 60_000)

  it('has no animal go for its fence, in any hour of it, however restless they are', () => {
    const run = zoo()
    name(run, asked(run))
    until(run, run.park.day + 1)
    expect(nextNow(run)).toBeNull()
    let tries = 0
    run.unrest = new Map(run.park.pens.map((p) => [p.id, 5]))
    while (lastDayNow(run)) { if (dueEscape(run)) tries++; tickRun(run) }
    expect(tries).toBe(0)
    // The day after they can again.
    expect(nextNow(run)).not.toBeNull()
  }, 60_000)

  it('is paid back where he leaves before they have set out, and not after', () => {
    for (const [ahead, share, back] of [[1, 0.15, true], [0, 0.6, true], [0, EVENING_TIMES.stands, false]] as const) {
      const run = zoo(), had = cashOf(run)
      name(run, asked(run, { ahead }))
      const { paidM } = run.lastDay!
      run.park = { ...run.park, cashM: had - paidM }
      while (ofDay(run.tick) < months(share)) tickRun(run)
      const before = cashOf(run)
      expect(lastDayBackM(run)).toBe(back ? paidM : 0)
      expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(true)
      expect(run.move!.moved!.cashM - before).toBeCloseTo(back ? paidM : 0, 4)
    }
  }, 60_000)

  it('is kept in a save, and in the log', () => {
    const run = zoo()
    name(run, asked(run))
    const again = openZoo(keepZoo({ run, fight: undefined, entries: null }))!
    expect(again.gone).toEqual([])
    expect(again.run.lastDay).toEqual(run.lastDay)
    until(run, run.park.day + 1)
    until(again.run, again.run.park.day + 1)
    expect(cashOf(again.run)).toBeCloseTo(cashOf(run), 6)
  }, 60_000)
})

describe('the way they go round', () => {
  it('goes over his own paths, past some of his rails, over nothing twice, and is not longer than one watches', () => {
    let hidden = 0, down = 0, all = 0
    const seeds = [2, 3, 9]
    for (const seed of seeds) {
      const { run } = playRunning(seed, 'careful', { days: 9, answers: 'closed' }), way = walkWay(run.park)!
      expect(way, `seed ${seed}`).not.toBeNull()
      way.cells.slice(1).forEach((c, i) => { const b = way.cells[i]!; expect(Math.abs(xOf(c) - xOf(b)) + Math.abs(yOf(c) - yOf(b))).toBe(1) })
      expect(new Set(way.cells).size).toBe(way.cells.length)
      expect(way.cells.length).toBeLessThanOrEqual(24)
      expect(way.past.length).toBeGreaterThanOrEqual(2)
      // Filmed 2026-12-26: a coaster's station stood before the best of it. Down the picture, toward whoever looks, is east and south.
      hidden += way.cells.filter((c) => hiddenAt(run.park, (xOf(c) + 0.5) * CELL_WORLD_METRES, (yOf(c) + 0.5) * CELL_WORLD_METRES) > 0.5).length
      down += way.cells.slice(1).filter((c, i) => c > way.cells[i]!).length
      all += way.cells.length
      // Remembered while nothing changes.
      expect(walkWay({ ...run.park })).toBe(way)
      const fronts = new Set(run.park.pens.map((p) => penEnds(p).front))
      // Past his statues and plates (day-5: "everything I ever made, in one walk"): never fewer of them than where it does not know of them.
      const free = [...run.park.kind.keys()].filter((c) => run.park.kind[c] === KIND.free).filter((_, i) => i % 7 === 0), decor = free.map((c, i): FbPiece => ({ id: 900 + i, kind: 'statue', spot: spotAt(xOf(c) * 4 + 1, yOf(c) * 4 + 1), turn: 'south', look: 0, ink: 0, day: 0 }))
      const passes = (cells: readonly number[]): number => free.filter((s) => cells.some((c) => Math.abs(xOf(c) - xOf(s)) <= 1 && Math.abs(yOf(c) - yOf(s)) <= 1)).length
      const past = passes(walkWay({ ...run.park, decor })!.cells)
      expect(past).toBeGreaterThan(0)
      expect(past).toBeGreaterThanOrEqual(passes(way.cells) - 1)
      expect(way.cells.filter((c) => fronts.has(c)).length).toBe(new Set(way.past.map((id) => penEnds(run.park.pens.find((p) => p.id === id)!).front)).size)
    }
    // It weighs them against the rails it goes past, so they are asked of the three zoos together.
    expect(hidden).toBeLessThanOrEqual(2 * seeds.length)
    expect(down).toBeGreaterThan(all / 2)
  }, 180_000)
})

describe('after the farewell', () => {
  // 2027-01-02: "then 35% fewer each month", and one closed his zoo in June for it, with the island's name to come in August: two ordinary months, some $90M.
  it('nobody stays away before the new site is named, and the handbook says so', () => {
    const run = zoo(), { month } = run.move!
    expect(run.move!.said).not.toContain('lease')
    expect(name(run, asked(run, { ahead: 0 }))).toBe(true)
    until(run, run.park.day + 1)
    expect(run.goodbye).toBe(month)
    expect([staysOn(run), run.move!.said.includes('lease')]).toEqual([1, false])
    // The same months once it is named: what it says is taken from them, each time.
    const named = (months: number): number => staysOn({ ...run, move: { ...run.move!, said: [...run.move!.said, 'lease'], month: leaseMonth(run.move!) + months } })
    expect([0, 1, 2].map(named)).toEqual([1, 1 - RUN_CLOSING.afterGoodbye, 1 - 2 * RUN_CLOSING.afterGoodbye].map((n) => expect.closeTo(n, 6)))
    const says = CLOSING_STAGE.parts[0]!.articles[0]!.text
    expect(says).toMatch(new RegExp(`Once a new site is found, ${Math.round(RUN_CLOSING.afterGoodbye * 100)}% fewer come`))
  })

  // 2027-01-02: "You start with $340.2M" under the button, $339.3M on the card: the council's sum was of another month, for the months in crates were counted back over.
  it('whoever leaves before the new site is named is paid what he was told', () => {
    const run = zoo()
    expect(name(run, asked(run, { ahead: 0 }))).toBe(true)
    // A month on, with fewer in it than came to say farewell.
    until(run, run.park.day + 1)
    for (let i = 0; i < months(0.5); i++) tickRun(run)
    const told = councilOf(run), farewell = run.past.at(-1)!.guests
    expect(farewell).toBeGreaterThan(run.today.guests)
    expect(told.goodbye).toBe(farewell)
    expect(moveAway(run)).toBe(true)
    expect(run.move!.moved!.waited).toBeGreaterThan(0)
    expect(councilOf(run).goodbye).toBe(farewell)
    expect(run.move!.moved!.councilM).toBe(told.m)
  })
})

it('says in months what is days on the clock', () => { expect(DAY_TICKS).toBe(1080) })
