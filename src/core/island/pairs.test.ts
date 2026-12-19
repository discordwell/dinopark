/**
 * What the island tells the night about its raptors (07 rule 17, asks/gameplay.md and asks/pack.md): two to a pair,
 * a zone rated homeAt or more keeps its pairs home with half near its repair, and the first zone's pairs are one at
 * the door and the rest round the plane.
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_NIGHT } from '../data/island.ts'
import { REFERENCE_ISLAND_NAMES, TWENTY_ISLANDS, islandGameAtTheCut, referenceIsland } from '../testing/islands.ts'
import { nightPairs } from './cut.ts'
import { ratingOf } from './rating.ts'
import { islandStart } from './start.ts'
import type { Island, OurZone, ZooAtTheMove } from './state.ts'
import { islandClick, type IslandClick } from './view.ts'

const RICH: ZooAtTheMove = { cashM: 400, crates: [{ species: 'triceratops', heads: 1, name: 'Bramble', stars: 3, attention: 3 }], leaseMonth: 7, movedMonth: 7 }
const play = (island: Island, ...clicks: IslandClick[]): Island =>
  clicks.reduce((at, c) => {
    const r = islandClick(at, c)
    if (!r.ok) throw new Error(`${JSON.stringify(c)}: ${r.refusal.code}`)
    return r.island
  }, island)

describe("the island's pairs at the cut (07 rule 17)", () => {
  it('puts one of the first zone\'s pairs by the door and the rest round the plane; an odd raptor is a pair of its own', () => {
    const start = islandStart(2, RICH)
    const island = play(start, { do: 'set', zone: start.landing, to: 'roam' }, { do: 'pack', zone: start.landing, kind: 'velociraptor', n: 5 })
    const pairs = nightPairs(island)
    expect(pairs.first).toEqual({ zone: start.landing, pairs: 3, door: ISLAND_NIGHT.atTheDoor, plane: 3 - ISLAND_NIGHT.atTheDoor })
    expect(nightPairs(play(island, { do: 'set', zone: start.landing, to: 'locked' })).first).toEqual({ zone: start.landing, pairs: 0, door: 0, plane: 0 })
  })

  it('keeps a well-rated zone\'s pairs home and lets the rest range, on every island at the cut', () => {
    let homes = 0
    const games = [...REFERENCE_ISLAND_NAMES.map(referenceIsland), ...TWENTY_ISLANDS.slice(0, 4).map(({ seed, player }) => islandGameAtTheCut(seed, player))]
    for (const { island } of games) {
      const pairs = nightPairs(island)
      expect(pairs.first.door + pairs.first.plane).toBe(pairs.first.pairs)
      for (const z of pairs.zones) {
        const home = ratingOf(island, island.zones[z.zone] as OurZone) >= ISLAND_NIGHT.homeAt
        expect(z).toEqual({ zone: z.zone, pairs: z.pairs, home, nearRepair: home ? Math.round(z.pairs * ISLAND_NIGHT.homeNearRepair) : 0, roaming: home ? 0 : z.pairs })
        if (home) homes++
      }
      expect(pairs.zones.reduce((s, z) => s + z.pairs, 0)).toBeGreaterThan(0)
    }
    expect(homes).toBeGreaterThan(0)
  }, 120_000)
})
