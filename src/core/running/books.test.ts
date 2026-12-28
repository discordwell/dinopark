import { describe, expect, it } from 'vitest'
import { playIsle } from '../areas/play.ts'
import { booksOf, startIsle, tickIsle } from '../areas/run.ts'
import { landingZoo } from '../areas/zoo.ts'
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

  it('adds up in every month of an island, its lease, its bank and its rooms with it', () => {
    const { isle } = playIsle(3, landingZoo(3), 'squares', 6), r = startIsle(isle), from = isle.nights.length
    for (let i = 0; i < MONTH_TICKS * 2.5; i++) { tickIsle(r); r.escape = null }
    for (const n of r.isle.nights.slice(from)) {
      near(sumOf(n.by, LINES_IN), n.inM, `in, month ${n.day}`)
      near(sumOf(n.by, LINES_OUT), n.outM, `out, month ${n.day}`)
    }
    const by = booksOf(r)
    near(sumOf(by, LINES_IN), r.inM, 'in, this month')
    near(sumOf(by, LINES_OUT), r.outM, 'out, this month')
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
