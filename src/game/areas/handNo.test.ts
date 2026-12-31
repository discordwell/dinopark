/** "Not here" on five rocks for the net, and nothing said why (playtest day-4, D157, 2026-12-26): in the hand every refusal has its reason. */
import { expect, it } from 'vitest'
import { asPlanned } from '../../core/testing/zonesThere.ts'
import type { Isle } from '../../core/areas/state.ts'
import { NET } from '../../core/data/areas.ts'
import type { FbCoaster } from '../../core/frontback/park.ts'
import { NO_WHY } from '../../core/view/refusals.ts'
import { handNo, isleNo } from './isleNo.ts'

const land = asPlanned('aviary', 900), mast = { do: 'mast' as const, area: land.id, cell: 40 }

it('says of a rock the net cannot hang from which ride is in the way', () => {
  const round: Isle = { ...land.isle, areas: land.isle.areas.map((a) => (a.id === land.id ? { ...a, site: { ...a.site, coasters: [{ id: 5, name: 'Bird Strike' } as FbCoaster] } } : a)) }
  expect(handNo(round, mast, { code: 'under-track', cell: 41 })).toBe('The net would touch Bird Strike.')
  expect(handNo(round, mast, { code: 'rock' })).toBe('A mast needs rock.')
})

// Until 2026-12-31 it was named only on a button, and beside the hand "Something is in the way." was all there was.
it('names what is in the way, beside the hand as on a button', () => {
  const road = land.isle.areas.find((a) => a.id === land.id)!.site.kind.findIndex((k) => k !== 0), there = { code: 'occupied' as const, cell: road }
  for (const says of [handNo, isleNo]) { expect(says(land.isle, mast, there)).toMatch(/^[A-Z].+ is in the way\.$/); expect(says(land.isle, mast, there)).not.toBe(NO_WHY.taken) }
})

// SUMMARY.md, 6 (2026-12-28): with 14 of 14 it said that one more mast makes room, and two players would have bought one for $2M.
it('sends nobody for a mast where the zone has as many pteranodons as it may have', () => {
  const flyer = { do: 'flyer' as const, area: land.id }
  expect(isleNo(land.isle, flyer, { code: 'room', room: NET.flyersMost, have: NET.flyersMost })).not.toMatch(/mast/)
  expect(isleNo(land.isle, flyer, { code: 'room', room: 5, have: 5 })).toMatch(/add a mast/)
})
