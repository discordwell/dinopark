/** The ground with height comes from beside the page when it is ready. On his way under an arch, 2026-12-29, a dune sprang up beside the path in one picture: it had just been worked out. */
import { afterEach, expect, it, vi } from 'vitest'
import { reliefOf } from '../../core/view/dayRelief.ts'
import { landUnder } from '../../core/breach/oneNight.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import type { Seed } from '../../contract/ids.ts'
import type { GroundOf } from '../../core/areas/relief.ts'
import { createDayGrounds } from './dayGround.ts'
import type { GroundAnswer, GroundAsk } from './dayGround.worker.ts'

afterEach(() => { vi.unstubAllGlobals() })

it('a hill that has been worked out while he looks at the place waits till he does not, and is there at once for whoever looks from above', () => {
  const asked: GroundAsk[] = [], workers: { onmessage: ((e: { data: GroundAnswer }) => void) | null }[] = []
  vi.stubGlobal('Worker', class { onmessage = null; constructor() { workers.push(this) } postMessage(a: GroundAsk) { asked.push(a) } terminate() {} })
  const { park, seed } = referencePark('sprawling'), relief = reliefOf(landUnder(nightOf(park, seed as Seed).act)!, park), grounds = createDayGrounds(), of = {} as GroundOf
  const ground = (holds?: boolean) => grounds.of('cliffs', 'as it stands', () => of, holds)
  expect(ground()).toBeNull()
  expect(asked).toHaveLength(1)
  workers[0]!.onmessage!({ data: { id: 'cliffs', turn: asked[0]!.turn, relief } })
  for (let i = 0; i < 100; i++) expect(ground(true)).toBeNull()
  const hill = ground(false)
  expect(hill?.relief).toBe(relief)
  // Once it is there it stays, whether he looks or not.
  expect(ground(true)).toBe(hill)
  grounds.dispose()
})
