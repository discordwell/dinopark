/** home/world-enclosure: the zone can be finished, from the guard post to the ending card, and a hand that watches crosses it unseen where one that walks straight on does not. */
import { expect, it } from 'vitest'
import { nightOn, walkNight, WAYS } from './world-walk.ts'

const act = nightOn('enclosure')

it('walked straight and upright it is got through, noticed on the way', () => {
  const t = walkNight(act, WAYS.straight!)
  expect(t.stuck).toBeUndefined()
  expect(t.out).toBe(true)
  expect(t.noticed.length).toBeGreaterThan(0)
}, 60_000)

it.each(['staff', 'public'])('by the %s side, crouched and waiting, nothing notices', (way) => {
  const t = walkNight(act, WAYS[way]!)
  expect(t.stuck).toBeUndefined()
  expect(t.out).toBe(true)
  expect(t.noticed).toEqual([])
}, 60_000)
