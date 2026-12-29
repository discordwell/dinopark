/** day-4, 2026-12-26 (D130): the assistant said in four months running that Rook's pen looks like any other. "A nag." */
import { expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { MONTH_TICKS, months } from '../running/clock.ts'
import { councilOf } from '../running/council.ts'
import { playRunning } from '../running/play.ts'
import type { Run } from '../running/state.ts'
import { closingSays, type Told } from './councilView.ts'

it('says what is missing in one month, and in another only where something else is', () => {
  const { run } = playRunning(5, 'careful', { days: 12, leaves: true })
  expect(run.stage).toBe('closing')
  const { day } = run.park, told: Told = new Map()
  /** Early in a month, so many on. */
  const at = (n: number, park = run.park): Run => ({ ...run, tick: (day + n) * MONTH_TICKS + months(0.2), move: { ...run.move!, month: 2 + n }, park: { ...park, day: day + n } })
  const first = closingSays(at(0), told)
  expect(councilOf(at(0)).missed).not.toBeNull()
  expect(first).toMatch(/^For more money when you move: .+\.$/)
  expect(closingSays(at(0), told)).toBe(first)
  for (const n of [1, 2]) expect(closingSays(at(n), told)).toMatch(/^Moving now pays \$[\d.]+M\.$/)
  // Something else is missing: said again.
  const m = councilOf(at(0)).missed!, sold = 'name' in m ? act({ ...run.park, cashM: 1e6 }, { type: 'sell', id: run.park.pens.find((p) => p.name === m.name)!.id }) : null
  if (sold?.ok && JSON.stringify(councilOf(at(3, sold.park)).missed) !== JSON.stringify(m)) expect(closingSays(at(3, sold.park), told)).toMatch(/^For more money/)
}, 60_000)
