/** R432: where those who sat by the island's roads have their places, for the night and after it; and the painter's picture on his wall. */
import { describe, expect, it } from 'vitest'
import { startJourney } from '../journey/areas.ts'
import { campsOf } from '../journey/camps.ts'
import { wokenAfter } from '../testing/wokenAfter.ts'
import { campsAt, pictureHangs, withCamps } from './campsOut.ts'
import { playIsle } from './play.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const island = playIsle(5, landingZoo(5), 'sensible', 16, { breeds: 'none' }).isle, night = startJourney(island).areas

describe('their places', () => {
  it('are where a night begun now would have them, and stay where the night had them', () => {
    expect(campsAt(island)).toEqual(campsOf(night))
    const kept = withCamps(island, island), fewer = { ...kept, areas: kept.areas.slice(0, 2) }
    expect(campsAt({ ...kept, areas: [...kept.areas].reverse() })).toEqual(campsOf(night))
    // By a zone he has sold there is none, for it has no road any more.
    expect(campsAt(fewer)).toEqual(campsOf(night).filter((c) => c.by === 'town' || fewer.areas.some((a) => a.id === c.by)))
    expect(wokenAfter(island, ['Reyes', 'Dana']).run.isle.camps).toEqual(campsOf(startJourney(island).areas))
  })
})

it('the painter’s picture is on his wall some while after the night, for a few turns, and never before it', () => {
  const after = (nth: number): Isle => ({ ...island, day: 16 + nth, big: { on: 17, came: 17 } }), hangs = Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => pictureHangs(after(n)))
  // A day or two are for a game that was not played on it; one he has taken down stays down.
  expect(hangs).toHaveLength(3)
  expect(hangs[2]! - hangs[0]!).toBe(2)
  expect(hangs[0]).toBeGreaterThan(5)
  expect(pictureHangs({ ...island, day: 20 })).toBe(false)
})
