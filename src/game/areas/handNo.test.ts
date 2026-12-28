/** "Not here" on five rocks for the net, and nothing said why (playtest day-4, D157, 2026-12-26): in the hand every refusal has its reason. */
import { expect, it } from 'vitest'
import { asPlanned } from '../../core/testing/zonesThere.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import type { FbCoaster } from '../../core/frontback/park.ts'
import { NOT_HERE_YET, REFUSED } from './areasWords.ts'
import { handNo } from './isleNo.ts'

it('says of a rock the net cannot hang from which ride is in the way', () => {
  const land = asPlanned('aviary', 900), mast = { do: 'mast' as const, area: land.id, cell: 40 }, struck = { code: 'under-track' as const, cell: 41 }
  const round: Isle = { ...land.isle, areas: land.isle.areas.map((a) => (a.id === land.id ? { ...a, site: { ...a.site, coasters: [{ id: 5, name: 'Bird Strike' } as FbCoaster] } } : a)) }
  // The few words of the hand had none for it.
  expect(REFUSED(struck, areaOf(round, land.id))).toBe(NOT_HERE_YET)
  expect(handNo(round, mast, struck)).toBe('The net would hang into Bird Strike.')
  expect(handNo(round, mast, { code: 'rock' })).not.toBe(NOT_HERE_YET)
})
