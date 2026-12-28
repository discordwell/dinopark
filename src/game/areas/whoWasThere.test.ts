/** One who was there (R399): he neither comes nor goes before the player's eyes, says nothing, and once he has been looked at he does not come again. */
import { expect, it } from 'vitest'
import type { SeenWhy } from '../../core/areas/deeds.ts'
import { KIND, N, type FbPark } from '../../core/frontback/park.ts'
import { createWhoWasThere, type Now } from './whoWasThere.ts'

const site = { kind: new Array(N).fill(KIND.free), terrain: new Array(N).fill('grass'), decor: [] } as unknown as FbPark
const seen: SeenWhy = { deed: { what: 'fell', area: 'stables1@1,1', day: 3, name: 'Abara', x: 300, z: 200, by: 'Dana' }, area: 'stables1@1,1', at: { x: 300, z: 200 }, since: 4 }

it('stands on a keepers\' lane where there is no other ground, and in no pen', () => {
  const on = (kind: number): number => { const who = createWhoWasThere(() => {}); who.frame({ seen, site: { ...site, kind: new Array(N).fill(kind) } as unknown as FbPark, half: 120, on: () => false }, 0.5); return who.views(120, 0).length }
  expect([on(KIND.lane), on(KIND.pen)]).toEqual([1, 0])
})

it('stands there when the view comes, and is gone when it has been elsewhere', () => {
  const met: string[] = [], who = createWhoWasThere((what) => met.push(what))
  let page = false
  const step = (more: Partial<Now> = {}, times = 1): void => { for (let i = 0; i < times; i++) who.frame({ seen, site, half: 120, on: () => page, ...more }, 0.5) }
  // With the place on the page already nobody steps out of the air.
  page = true
  step()
  expect(who.views(120, 0)).toHaveLength(0)
  page = false
  step()
  expect(who.views(120, 0)).toMatchObject([{ asset: 'person.detail', variant: 2 }])
  expect(who.man()).toBe('Dana')
  // From far off he cannot be told, and has not been seen.
  page = true
  step({ half: 230 }, 20)
  step({}, 11)
  expect(met).toEqual([])
  step({}, 20)
  expect(met).toEqual(['fell'])
  // The island has it now, and he stands there till nobody looks.
  step({ seen: null }, 10)
  expect(who.views(120, 0)).toHaveLength(1)
  page = false
  step({ seen: null })
  expect(who.views(120, 0)).toHaveLength(0)
  expect(met).toEqual(['fell'])
})
