/** day-4, 2026-12-26 (D130): the assistant said in four months running that Rook's pen looks like any other. "A nag." */
import { expect, it } from 'vitest'
import type { MoveLineId } from '../data/theMove.ts'
import { act } from '../frontback/actions.ts'
import { MONTH_TICKS, months } from '../running/clock.ts'
import { councilOf } from '../running/council.ts'
import { playRunning } from '../running/play.ts'
import type { Run } from '../running/state.ts'
import { closingSays, type Told } from './councilView.ts'
import { firstWith } from '../testing/isleWith.ts'

it('says what is missing in one month, and in another only where something else is', () => {
  const run = firstWith(6, (n) => { const { run: r } = playRunning(n, 'careful', { days: 12, leaves: true }); return r.stage === 'closing' ? r : null })
  const { day } = run.park, told: Told = new Map()
  /** Early in a month, so many on. */
  const at = (n: number, park = run.park): Run => ({ ...run, tick: (day + n) * MONTH_TICKS + months(0.2), move: { ...run.move!, month: 2 + n }, park: { ...park, day: day + n } })
  const first = closingSays(at(0), told)
  expect(councilOf(at(0)).missed).not.toBeNull()
  expect(first).toMatch(/^For more money when you move: .+\.$/)
  expect(closingSays(at(0), told)).toBe(first)
  for (const n of [1, 2]) expect(closingSays(at(n), told)).toMatch(/^(Close the zoo|Move to the island) now: \+\$[\d.]+M\.$/)
  // Of an island nothing is said before the assistant has found one.
  const heard = (said: readonly MoveLineId[]): string => closingSays({ ...at(1), move: { ...at(1).move!, said } }, new Map(told))
  expect(heard(['goodNews'])).toMatch(/^Close the zoo now/)
  expect(heard(['goodNews', 'lease'])).toMatch(/^Move to the island now/)
  // Something else is missing: said again.
  const m = councilOf(at(0)).missed!, sold = 'name' in m ? act({ ...run.park, cashM: 1e6 }, { type: 'sell', id: run.park.pens.find((p) => p.name === m.name)!.id }) : null
  if (sold?.ok && JSON.stringify(councilOf(at(3, sold.park)).missed) !== JSON.stringify(m)) expect(closingSays(at(3, sold.park), told)).toMatch(/^For more money/)
}, 60_000)
