import { describe, expect, it } from 'vitest'
import { waysOver } from '../areas/crossOver.ts'
import { playIsle } from '../areas/play.ts'
import { readIsle } from '../areas/reading.ts'
import { booksOf, startIsle, tickIsle } from '../areas/run.ts'
import { landingZoo } from '../areas/zoo.ts'
import { firstWith } from '../testing/isleWith.ts'
import { LINES_IN, LINES_OUT, book, sumOf, together } from './books.ts'
import { MONTH_TICKS } from './clock.ts'
import { playRunning } from './play.ts'

/** The books say nothing else than the sums: to a hundredth of a cent of a million. */
const near = (a: number, b: number, what: string): void => expect(Math.abs(a - b), `${what}: ${a} by its lines, ${b} in all`).toBeLessThan(1e-6)

describe('a month’s money by its lines', () => {
  it('adds up to what came in and went out in every month of a zoo', () => {
    const { run } = playRunning(101, 'follower', { days: 9 })
    expect(run.past.length).toBeGreaterThan(5)
    for (const m of [...run.past, run.today]) {
      near(sumOf(m.by, LINES_IN), m.takenM, `in, month ${m.day}`)
      near(sumOf(m.by, LINES_OUT), m.keptM + m.escapesM, `out, month ${m.day}`)
    }
    // A zoo has its gate, and no rooms, no lease and no bank. (A whole month: in its first ticks nobody has come in yet.)
    for (const line of ['gate', 'visits', 'wages'] as const) expect(run.past.at(-1)!.by![line], line).toBeGreaterThan(0)
    for (const line of ['rooms', 'lease', 'bank'] as const) expect(run.past.some((m) => m.by?.[line])).toBe(false)
  })

  // Where guests walk over from zone to zone a room was paid among the lines a tick before it was in the sum, and a month was closed without what its last tick brought: on islands 1 to 24 at 764 of 77,760 ticks, by $1.76M at the most, and in 8 of 72 months (2026-12-31).
  it('adds up at every moment of an island and in every month of it, its lease, its bank and its rooms with it', () => {
    const r = firstWith(3, (n) => { const isle = playIsle(n, landingZoo(n), 'squares', 6).isle; return waysOver(isle, readIsle(isle)).size > 0 ? startIsle(isle) : null }), from = r.isle.nights.length
    let day = r.isle.day, inM = 0, outM = 0, most = 0
    for (let i = 0; i < MONTH_TICKS * 2.5; i++) {
      tickIsle(r)
      r.escape = null
      if (r.isle.day !== day) { const n = r.isle.nights.at(-1)!; near(n.inM, inM, `in, month ${n.day} as its last tick left it`); near(n.outM, outM, `out, month ${n.day} as its last tick left it`); day = r.isle.day }
      ;({ inM, outM } = r)
      const by = booksOf(r)
      most = Math.max(most, Math.abs(sumOf(by, LINES_IN) - inM), Math.abs(sumOf(by, LINES_OUT) - outM))
    }
    expect(most, 'the lines and the sum, at any tick').toBeLessThan(1e-6)
    expect(r.isle.nights.length).toBeGreaterThan(from + 1)
    for (const n of r.isle.nights.slice(from)) {
      near(sumOf(n.by, LINES_IN), n.inM, `in, month ${n.day}`)
      near(sumOf(n.by, LINES_OUT), n.outM, `out, month ${n.day}`)
    }
    const by = booksOf(r)
    expect(by!.rooms).toBeGreaterThan(0)
    expect(by!.lease).toBeGreaterThan(0)
  })
})

it('puts books together, and has none where there are none', () => {
  const a = {}, b = {}
  book(a, 'visits', 2)
  book(a, 'visits', 0)
  book(b, 'visits', 1)
  book(b, 'wages', 3)
  expect(together([(a as { by?: object }).by, undefined, (b as { by?: object }).by])).toEqual({ visits: 3, wages: 3 })
  expect(together([undefined, {}])).toBeUndefined()
})
