import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { cutReading } from '../island/cut.ts'
import { ratingOf } from '../island/rating.ts'
import { oursOf } from '../island/zones.ts'
import { REFERENCE_ISLAND_NAMES, REFERENCE_ISLAND_PLAYERS, TWENTY_ISLANDS, islandGameAtTheCut, referenceIsland, type ReferenceIslandName } from './islands.ts'

/** The reference island the rules build today (the saved one is `referenceIsland`). */
const builtToday = (name: ReferenceIslandName) => islandGameAtTheCut(REFERENCE_ISLAND_PLAYERS[name].seed, REFERENCE_ISLAND_PLAYERS[name].player)

describe('the twenty islands at the cut', () => {
  it('are twenty seeds, each of the six players on three or four, each cut on its own seed and player alone', () => {
    expect(TWENTY_ISLANDS.map((t) => t.seed)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    const per = new Map<string, number>()
    for (const t of TWENTY_ISLANDS) per.set(t.player, (per.get(t.player) ?? 0) + 1)
    expect([...per.values()].every((n) => n === 3 || n === 4)).toBe(true)
    expect(per.size).toBe(6)
    for (const { seed, player } of TWENTY_ISLANDS) {
      const g = islandGameAtTheCut(seed, player)
      expect(g.island.cut, `${player} ${seed}`).not.toBeNull()
      expect(cutReading(g.island).leaders.length, `${player} ${seed}`).toBe(3)
    }
    // Built from the seed and the player alone: the same island twice.
    expect(JSON.stringify(islandGameAtTheCut(4, 'neglect').island)).toBe(JSON.stringify(islandGameAtTheCut(4, 'neglect').island))
  }, 60_000)

  it('choose the three reference islands among them, and each is as its line says', () => {
    for (const r of Object.values(REFERENCE_ISLAND_PLAYERS)) expect(TWENTY_ISLANDS).toContainEqual(r)
    const all = TWENTY_ISLANDS.map(({ seed, player }) => islandGameAtTheCut(seed, player).island)
    // Chosen among the twenty as the rules build them (core twenty: the saved islands below need not be these any more).
    const thin = builtToday('thin').island, rich = builtToday('rich').island, fenced = builtToday('fenced').island
    // thin: the least money of the twenty but the first-timers' (core sixteen's lights cut seed 5's day at month 14 with $76M; core eighteen's view moved it from seed 10's neglecter to seed 1's follower, and its land beside the town back).
    expect(Math.min(...all.filter((_, k) => TWENTY_ISLANDS[k]!.player !== 'firstTimer').map((i) => i.cashM))).toBe(thin.cashM)
    expect(cutReading(thin).wildRaptors).toBe(11)
    // rich: the most wild raptors of the twenty but the first-timers' (core sixteen's lights let seed 11's first-timer breed 30).
    expect(Math.max(...all.filter((_, k) => TWENTY_ISLANDS[k]!.player !== 'firstTimer').map((i) => cutReading(i).wildRaptors))).toBe(cutReading(rich).wildRaptors)
    expect(cutReading(rich).wildRaptors).toBe(29)
    // fenced: the raptor pen in a fenced zone, the largest pack in a fenced zone rated 7, three pens held (seed 3's four until core eighteen's land beside the town).
    const zones = oursOf(fenced)
    const penZone = zones.find((z) => z.pens.some((p) => p.species === 'velociraptor'))!
    expect(penZone.buildings.fence).toBe(true)
    const packZone = [...zones].sort((a, b) => (b.pack?.n ?? 0) - (a.pack?.n ?? 0))[0]!
    expect([packZone.pack?.n, packZone.buildings.fence, ratingOf(fenced, packZone)]).toEqual([11, true, 7])
    expect(cutReading(fenced).pens.filter((p) => p.state === 'held').length).toBe(3)
  }, 60_000)
})

// 09 section 14, step 2 (core twenty): the three test islands are saved as data (src/core/data/islands, written by
// `node tools/reference-islands-save.ts`) before the day's money moves them. Each is held here by the hash of its JSON;
// a change to a saved island is made by saving again on purpose and re-pinning here, said in its commit. Saved on
// lane/core at ea4732d2 from the islands the rules built there (tools/reference-islands-save.ts --check: each equal).
const FROZEN: Readonly<Record<ReferenceIslandName, string>> = {
  thin: 'c0d26a78df',
  rich: 'bb25d8a426',
  fenced: '4643eb7ddf',
}

describe('the three test islands, frozen (09 section 14, step 2)', () => {
  it.each(REFERENCE_ISLAND_NAMES)('%s is the saved island, to the last field', (name) => {
    const saved = referenceIsland(name)
    expect(createHash('sha1').update(JSON.stringify(saved)).digest('hex').slice(0, 10)).toBe(FROZEN[name])
    expect([saved.player, saved.seed]).toEqual([REFERENCE_ISLAND_PLAYERS[name].player, REFERENCE_ISLAND_PLAYERS[name].seed])
  })
})
