/** "Move to another zone" said "from $1.0M" in its first picture and "from $1.6M" two seconds on (2027-01-01): a price that is being worked out is not said, and one that was known stands till the new one is. */
import { expect, it } from 'vitest'
import { MOVE } from '../../core/data/frontBack.ts'
import { playRunning } from '../../core/running/play.ts'
import { placesOf } from '../../core/view/leastZoo.ts'
import { createLeastKept, notYet } from './leastKept.ts'

it('says no price before it is known, and keeps the last one while the next is worked out', () => {
  const { park } = playRunning(3, 'optimiser', { days: 1, post: 'waits' }).run, kept = createLeastKept(), id = park.pens[0]!.id
  let ground: object = {}
  const ask = (): number | null | undefined => kept.of('move', [ground], MOVE.priceM, () => placesOf(park, { moving: id })), known = (): number | null | undefined => { for (let i = 0; i < 400; i++) kept.step(); return ask() }
  expect(ask()).toBeUndefined()
  const m = known()
  expect(m).toBeGreaterThanOrEqual(MOVE.priceM)
  ground = {}
  expect(ask()).toBe(m)
  expect(notYet('from $1.0M')).toContain('visibility:hidden')
})
