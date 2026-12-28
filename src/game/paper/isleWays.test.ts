/** R414 (playtest far-10, 2026-12-27: three rings alike at the first crossroads, "I GROANED: the same task three more times"): the island's sheet knows by which way each hall is come to, and his pen has a picture of each. */
import { expect, it } from 'vitest'
import { WAY_IDS, WAY_OF } from '../../core/data/waysIn.ts'
import { isleSheetOf } from '../../core/paper/isle.ts'
import { AT, ZONES } from '../../core/testing/zonesThere.ts'
import { sketched } from './ink.ts'

const areas = [AT.landing, AT.stables, AT.hatchery, AT.aviary] as const

it('says of each hall of the night what way of its own leads down to it, and of the landing that it is a hatch', () => {
  const sheet = isleSheetOf({ areas, owns: [...areas, AT.high], zones: ZONES }), of = (id: string) => sheet.areas.find((a) => a.id === id)!
  expect(areas.map((id) => of(id).way)).toEqual([undefined, WAY_OF.stables, WAY_OF.hatchery, WAY_OF.aviary])
  // No two of a night's rings are alike.
  expect(new Set(areas.map((id) => of(id).way)).size).toBe(areas.length)
  expect(of(AT.high)).toMatchObject({ own: true, hall: false })
  expect(of(AT.high).way).toBeUndefined()
})
it('and his pen can draw every one of them', () => {
  for (const way of WAY_IDS) expect(sketched(way), way).toBe(true)
})
