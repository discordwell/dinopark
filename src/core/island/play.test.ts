/**
 * The scripted players of 07 section 20 play an island from the landing to the cut, the same game every time: the three
 * test islands (`?islandcut=`) are theirs.
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_PLAYERS } from '../data/islandPlayers.ts'
import { playIsland, type ZooSource } from './play.ts'

const zoo: ZooSource = (movedMonth, lobbied) => ({
  cashM: 10 + movedMonth * 7 - (lobbied ? 10 : 0),
  crates: [
    { species: 'triceratops', heads: 1, name: 'Bramble', stars: 2, attention: 1.4 },
    { species: 'diplodocus', heads: 1, name: 'Tansy', stars: 3, attention: 2.1 },
    { species: 'gallimimus', heads: 1, name: 'Rook', stars: 3, attention: 2.1 },
    { species: 'velociraptor', heads: 6, name: 'Fang', stars: 3, attention: 2.1 },
  ],
  leaseMonth: lobbied ? 4 : 7,
  movedMonth,
})

describe("07's island, played", () => {
  for (const player of ISLAND_PLAYERS) {
    it(`brings the ${player} to the cut, the same way twice`, () => {
      const a = playIsland(player, 3, zoo)
      const b = playIsland(player, 3, zoo)
      expect(a.island.cut).not.toBeNull()
      expect(a.island.cut!.month).toBeGreaterThan(0)
      expect(JSON.stringify(a.island)).toBe(JSON.stringify(b.island))
    })
  }
})
