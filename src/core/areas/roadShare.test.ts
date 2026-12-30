/** jobs-3, b 100, 2026-12-29: over a new zone with a hotel of 40 rooms and nothing else stood "15% fewer: too far from hotel rooms". */
import { expect, it } from 'vitest'
import { withKind } from '../testing/isleWith.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { landingZoo } from './zoo.ts'

it('counts the road to a zone nobody comes for yet from the rooms that are nearest, its own among them', () => {
  const { isle } = playIsle(5, landingZoo(5), 'squares', 11, { breeds: 'none' }), there = withKind({ ...isle, cashM: 1e5 }, 'resort', 0)
  // As it is bought: its hotel, and no animal in it yet.
  const bare = { ...there.isle, areas: there.isle.areas.map((a) => (a.id === there.id ? { ...a, site: { ...a.site, pens: [] }, ranges: [] } : a)) }, read = readIsle(bare).areas.find((a) => a.area.id === there.id)!
  expect([read.wanted, read.resorts.some((r) => r.rooms > 0)]).toEqual([0, true])
  expect(read.road).toBe(1)
}, 60_000)
