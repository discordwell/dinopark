/** A game left before a month was a month goes on in this one (R441): the owner's own zoos are such. */
import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { MONTH_TICKS, dateOf, monthsAt, ofMonth } from '../running/clock.ts'
import { tickRun } from '../running/step.ts'
import { isleDate } from '../areas/state.ts'
import { tickIsle } from '../areas/run.ts'
import { BEFORE_ISLE, cameDated, dated, isleDated, sealedDated } from './dated.ts'
import { beforeSquares, openIsle } from './isleKeep.ts'
import type { OldGame, Saved } from './old.ts'
import { openZoo } from './zooKeep.ts'

it('writes its dates as today\'s calendar has them', () => {
  expect([dated('Day 1'), dated('Day 4'), dated('Day 3 of the island'), dated('June, year 2')]).toEqual(['March, year 1', 'June, year 1', isleDate({ since: BEFORE_ISLE }, 2), 'June, year 2'])
})

it('counts who had come so far for the last month, spread over it', () => {
  const raw = cameDated({ tick: 5 * MONTH_TICKS + 499, today: { counted: 200 }, past: [{ counted: 500 }] }, 1) as { came: number }
  expect(raw.came).toBe(200 + Math.round(500 * (1 - 500 / MONTH_TICKS)))
  const now = { tick: 5, came: 3 }
  expect(cameDated(now, 2)).toBe(now)
})

it('opens the letter that lay there in the month of the day it would have opened itself, and brings the island\'s next', () => {
  expect(sealedDated({ round: 1, opensOn: 6 }, 1)).toMatchObject({ opensAt: 5 * MONTH_TICKS })
  expect(isleDated({ day: 4, letter: { open: 2, from: 5 } }, 1)).toMatchObject({ letter: { at: 5 * MONTH_TICKS } })
  expect(isleDated({ day: 4, letter: { open: 2, from: 4 } }, 1)).toEqual({ day: 4, letter: { open: 2, from: 4 } })
})

describe('a game of before', () => {
  const dir = new URL('./old/', import.meta.url)
  const files = readdirSync(dir).filter((f) => f.endsWith('.json.gz')), read = (f: string): OldGame => JSON.parse(gunzipSync(readFileSync(new URL(f, dir))).toString()) as OldGame
  // Some of them; old.test.ts opens every one.
  const old = files.filter((_, i) => i % 9 === 0).map(read)
  const saved = (g: OldGame, part: 'zoo' | 'island'): Saved => JSON.parse(g.parts[part].save) as Saved

  it('stands in the month of its day, with the guests of a month, and goes on', () => {
    let some = 0
    for (const g of old) {
      const { stands } = saved(g, 'zoo')
      if (stands.at !== 'zoo' || !stands.zoo) continue
      const { run } = openZoo(stands.zoo)!
      some++
      expect(run.park.day).toBe(monthsAt(run.tick))
      expect(run.cameAt.reduce((n, x) => n + x, 0)).toBe(run.came)
      const { day } = run.park
      run.escape = null
      while (ofMonth(run.tick) !== MONTH_TICKS - 1) tickRun(run)
      tickRun(run)
      expect(run.park.day).toBe(day + 1)
      expect(dateOf(run.park.day)).toMatch(/^[A-Z][a-z]+, year \d$/)
    }
    expect(some).toBeGreaterThan(2)
  }, 120_000)

  it('and an island\'s calendar runs on from a zoo\'s', () => {
    // The first there is of squares: older ones are not opened.
    const isle = files.map((f) => saved(read(f), 'island').stands).flatMap((s) => (s.at === 'island' && !beforeSquares(s.isle) ? [s.isle] : []))[0]!
    const { run } = openIsle(isle)!, { day } = run.isle
    expect(run.isle.since).toBeGreaterThan(8)
    run.escape = null
    for (let i = 0; i < MONTH_TICKS; i++) tickIsle(run)
    expect(run.isle.day).toBe(day + 1)
  }, 60_000)
})
