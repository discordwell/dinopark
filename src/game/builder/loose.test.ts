/** whole-3 and whole-4 (2026-12-22): a painted animal that got out was drawn unpainted, and a tenth of its size on the plan. */
import { expect, it } from 'vitest'
import { newFbPark } from '../../core/frontback/park.ts'
import { act } from '../../core/frontback/actions.ts'
import { best } from '../../core/testing/runningSpots.ts'
import { fbEntities, fbPenPlans } from './fbScene.ts'
import { animalKey, looseAnimal } from './loose.ts'

it('knows an animal out of its pen as the one its pen, its coat and its size are kept for', () => {
  const start = newFbPark(7)
  const out = act(start, best(start, 'triceratops')!)
  if (!out.ok) throw new Error('no place for a triceratops on seed 7')
  const { park } = out
  const plan = fbPenPlans(park)[0]!
  const animal = fbEntities(park).find((e) => e.key === plan.animal)!
  const loose = looseAnimal(animal, park.pens[0]!.id, { x: 10, z: 20, facing: 1 })
  expect(loose.key).not.toBe(plan.animal)
  expect(animalKey(loose.key)).toBe(plan.animal)
  expect(loose.at).toMatchObject({ x: 10, z: 20 })
  expect(animalKey('pen:3:gate')).toBe('pen:3:gate')
})
