/** R410: the keeper of an animal that goes or comes home stands by its gate on that day, till somebody has seen him a while; he says nothing (R443). */
import { expect, it } from 'vitest'
import { playRunning } from '../../core/running/play.ts'
import { byTheCrates, createCarerStands } from './carerStands.ts'

const { run } = playRunning(2, 'optimiser', { days: 5 }), [one, two] = run.park.pens

it('waits till he is seen, stays a while, and is gone with the day', () => {
  const stands = createCarerStands()
  stands.stand(2, one!, 'zoo', 4)
  for (let i = 0; i < 100; i++) stands.frame('zoo', 4, 1, () => false)
  expect(stands.views(40, 0)).toHaveLength(1)
  expect(stands.man()).toBe('Dana')
  for (let i = 0; i < 46; i++) stands.frame('zoo', 4, 1, () => true)
  expect(stands.views(40, 0)).toHaveLength(0)
  stands.stand(2, one!, 'zoo', 4)
  stands.frame('zoo', 5, 1, () => true)
  expect(stands.views(40, 0)).toHaveLength(0)
})

it('is there only in what is in view, and not once the animal is had back', () => {
  const stands = createCarerStands()
  stands.stand(0, one!, 'zoo', 1)
  stands.stand(1, two!, 'zoo', 1)
  stands.frame('landing', 1, 1, () => true)
  expect(stands.views(40, 0)).toHaveLength(0)
  stands.frame('zoo', 1, 1, () => true)
  expect(stands.views(40, 0)).toHaveLength(2)
  stands.drop('zoo', one!.id)
  stands.frame('zoo', 1, 1, () => true)
  expect(stands.man()).toBe('Reyes')
})

it('has each beside the first of his that waits in its crate, and nobody there who is on a lane', () => {
  const crates = [2, 2, 5, undefined, 0].map((carer, i) => ({ crate: carer === undefined ? {} : { carer }, x: 0, z: i * 27 }))
  expect(byTheCrates(crates, new Set([0]), 40, 0).map((e) => [e.key, e.at.z])).toEqual([['carer:crate:2', 3], ['carer:crate:5', 57]])
})
