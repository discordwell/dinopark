/** 691 (2026-12-28, 2026-12-29): the island's sheet of his map marks the cable of a high land where one hangs, and none where none does. Of 99 high lands bought anywhere on nine islands seven had none, and each was marked. */
import { expect, it } from 'vitest'
import { areaAct, landIsle } from '../areas/acts.ts'
import { isLift } from '../breach/chair.ts'
import type { HeartId } from '../data/areas.ts'
import { useOf } from '../data/squares.ts'
import { cutJourney, layLeg } from '../journey/legs.ts'
import { legTo, withPen } from '../testing/isleWith.ts'
import { isleSheetOf } from './isle.ts'

const met = new Set<boolean>()
// Lands at an edge of the island, in a bend, and wide.
it.each([[6, [2, 13, 14]], [1, [6, 17, 18]], [5, [76, 77, 78, 88, 89, 90]], [9, [5, 6, 7, 17, 18, 19]], [9, [68, 69, 70, 80, 81, 82]]] as const)('island %i, squares %j: his map says of the cable what stands there', (seed, squares) => {
  const rich = { ...landIsle(seed, { cashM: 1e5, crates: [] }), cashM: 1e5 }, out = areaAct(rich, { do: 'zone', use: useOf('high')!, squares: [...squares] })
  if (!out.ok) throw new Error(`the squares ${squares.join()} of island ${seed} are not to be had`)
  const id = out.isle.areas.at(-1)!.id as HeartId, isle = withPen(withPen(out.isle, id, 'gallimimus'), id, 'triceratops')
  const hangs = legTo(isle, id).level.own?.lines?.some(isLift) === true, { journey } = cutJourney(isle)!.act
  met.add(hangs)
  expect(journey!.areas).toContain(id)
  expect(isleSheetOf(journey!).areas.find((a) => a.id === id)).toMatchObject({ hall: true })
  expect((isleSheetOf(journey!).areas.find((a) => a.id === id) as { way?: string }).way).toBe(hangs ? 'cable' : undefined)
  // As the worker lays the night's first leg; and one begun before keeps the map it had.
  const { noCable: _, ...before } = journey!
  expect(layLeg(isle, before).journey!.noCable).toBe(hangs ? undefined : true)
  expect(layLeg(isle, { ...before, leg: { ...before.leg, laidBy: 2 } as typeof before.leg }).journey!.noCable).toBeUndefined()
}, 120_000)
it('and there was one with a cable among them, and one without', () => { expect(met).toEqual(new Set([true, false])) })
