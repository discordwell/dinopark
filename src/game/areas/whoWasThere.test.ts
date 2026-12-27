/** One who was there (R399): he neither comes nor goes before the player's eyes, waits till nobody speaks, and is heard to the end once. */
import { expect, it } from 'vitest'
import type { SeenWhy } from '../../core/areas/deeds.ts'
import { KIND, N, type FbPark } from '../../core/frontback/park.ts'
import { createWhoWasThere, type Now } from './whoWasThere.ts'

const site = { kind: new Array(N).fill(KIND.free), terrain: new Array(N).fill('grass'), decor: [] } as unknown as FbPark
const seen: SeenWhy = { deed: { what: 'fell', area: 'stables', day: 3, name: 'Abara', x: 300, z: 200, by: 'Dana' }, area: 'stables', at: { x: 300, z: 200 }, since: 4 }

it('stands on a keepers\' lane where there is no other ground, and in no pen', () => {
  const on = (kind: number): number => { const who = createWhoWasThere(() => {}); who.frame({ seen, site: { ...site, kind: new Array(N).fill(kind) } as unknown as FbPark, half: 120, free: true, quiet: true, on: () => false, time: 0 }, 0.5); return who.views(120, 0).length }
  expect([on(KIND.lane), on(KIND.pen)]).toEqual([1, 0])
})

it('stands there when the view comes, says it once nobody else speaks, and is gone when it has been elsewhere', () => {
  const heard: string[] = [], who = createWhoWasThere((what) => heard.push(what))
  let page = false
  const step = (more: Partial<Now>, seconds = 0.5, times = 1): ReturnType<typeof who.frame> => { let out: ReturnType<typeof who.frame> = null; for (let i = 0; i < times; i++) out = who.frame({ seen, site, half: 120, free: true, quiet: true, on: () => page, time: 0, ...more }, seconds); return out }
  // With the place on the page already nobody steps out of the air.
  page = true
  step({})
  expect(who.views(120, 0)).toHaveLength(0)
  page = false
  step({})
  expect(who.views(120, 0)).toMatchObject([{ asset: 'person.detail', variant: 2 }])
  page = true
  expect(step({ free: false }, 0.5, 20)).toBeNull()
  expect(step({ half: 230 }, 0.5, 20)).toBeNull()
  expect(step({}, 0.5, 8)!.text).toBe('Dana: “This is where Abara fell. None of us was as quick.”')
  // He lets a line that is being said end, and asks for the floor meanwhile.
  step({ free: false })
  expect(step({ quiet: false }, 0.5, 20)).toBeNull()
  expect(who.floor()).toBe(true)
  expect(step({})!.text).toContain('Abara')
  // The player takes something in his hand: he begins again.
  step({ free: false })
  expect(step({}, 0.5, 2)).toBeNull()
  expect(heard).toEqual([])
  step({}, 0.5, 40)
  expect(heard).toEqual(['fell'])
  // The island has it now, and he stands there till nobody looks.
  step({ seen: null }, 0.5, 10)
  expect(who.views(120, 0)).toHaveLength(1)
  page = false
  step({ seen: null })
  expect(who.views(120, 0)).toHaveLength(0)
  expect(heard).toEqual(['fell'])
})
