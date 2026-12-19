/**
 * 07's build order, step 1's check, held by the suite: tools/island-table.ts prints 07 section 6's three herd cases and
 * the sweep from these rules and fails unless they are what 07 prints; and the scripted players of 07 section 20 play an
 * island from the landing to the cut, the same game every time.
 */
import { execFileSync } from 'node:child_process'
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
  it("prints section 6's herds and sweep as 07 does (node tools/island-table.ts --herd)", () => {
    const out = execFileSync(process.execPath, ['tools/island-table.ts', '--herd'], { encoding: 'utf8' })
    expect(out).toContain('section 6: as 07 prints, line for line')
  })

  // R166 (2), core seventeen: 07 step 10's check reads section 20's count rows as ranges; the rules as built sit inside each.
  it("plays section 20's rows inside the ranges 07 prints (node tools/island-table.ts)", () => {
    const out = execFileSync(process.execPath, ['tools/island-table.ts'], { encoding: 'utf8' })
    expect(out).toContain('rows outside their range: 0')
    expect(out).not.toContain('OUTSIDE')
  }, 60_000)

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
