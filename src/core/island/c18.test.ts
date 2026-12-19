/**
 * Core eighteen: the investors' letter asks for land beside the town (step 2, ISLAND_TOWN), the Ice Age seen a letter
 * early (step 4, IslandView.iceAhead), and the island lane's two fields (a painted kind's coat on its loose herds and
 * packs; a zone's coast).
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_ICE, ISLAND_TOWN, LETTERS } from '../data/island.ts'
import { playIsland, type IslandGame } from './play.ts'
import { islandStart } from './start.ts'
import type { Island, IslandAct, ZooAtTheMove } from './state.ts'
import { islandClick, islandView, type IslandClick } from './view.ts'
import { zooSourceLive } from './zoo.ts'
import { besideTown, besideTownCount } from './zones.ts'

/** Each month of a scripted game, the island before its month's end, with that month's report. */
function monthsOf(g: IslandGame): { island: Island; letter: ReturnType<typeof islandClick> }[] {
  let island: Island = g.landed
  const out: { island: Island; letter: ReturnType<typeof islandClick> }[] = []
  for (const made of g.clicks) {
    for (const a of made as IslandAct[]) { const r = islandClick(island, a as IslandClick); if (!r.ok) throw new Error(r.refusal.code); island = r.island }
    if (island.cut) break
    const e = islandClick(island, { do: 'endMonth' })
    if (!e.ok) break
    out.push({ island, letter: e })
    island = e.island
  }
  return out
}

describe("the investors' letter asks for land beside the town (core eighteen, ISLAND_TOWN)", () => {
  it('is met only with its guests and ISLAND_TOWN.zones zones of ours beside the town, and the letter says which zones would do', () => {
    // The optimiser on seed 16 meets the investors' letter at month 13, beside the town (of the shown player's, the
    // follower's, the optimiser's, the careful player's and the no-safari player's on seeds 1 to 20, the one met before
    // the Ice Age's cut: .audit/c18/invmet.ts).
    const months = monthsOf(playIsland('optimiser', 16, zooSourceLive('optimiser', 16)))
    for (const { island } of months) {
      const v = islandView(island)
      if (LETTERS[island.letters.open]?.id !== 'investors') { expect(v.letter?.town ?? null).toBeNull(); continue }
      expect(v.letter!.town).toMatchObject({ met: besideTown(island), within: ISLAND_TOWN.from })
      for (const z of v.letter!.town!.zones) expect(v.zones[z]!.take.ok || v.zones[z]!.take.refusal.code === 'cash').toBe(true)
    }
    const at = months.find(({ letter }) => letter.ok && letter.month!.letter?.id === 'investors')!
    expect(at.letter.ok && [at.letter.month!.filled >= LETTERS[2]!.ask, at.letter.month!.letter]).toEqual([true, { id: 'investors', month: 13, how: 'first' }])
    expect(besideTownCount(at.island)).toBeGreaterThanOrEqual(ISLAND_TOWN.zones)
    // The same month with one zone more asked beside the town than it holds: its guests alone do not meet it.
    const town = ISLAND_TOWN as { zones: number }
    const was = town.zones
    try {
      town.zones = besideTownCount(at.island) + 1
      const r = islandClick(at.island, { do: 'endMonth' })
      expect(r.ok && r.month!.letter).toBeNull()
    } finally {
      town.zones = was
    }
  }, 120_000)

  it('sends the scripted players toward the town from the Tourist Board\'s letter on', () => {
    const beside = [1, 2, 3, 4].filter((seed) => besideTown(playIsland('follower', seed, zooSourceLive('follower', seed)).island))
    expect(beside.length).toBeGreaterThanOrEqual(3)
  }, 120_000)
})

describe('the Ice Age seen coming (core eighteen, step 4)', () => {
  it('is on the view from the Tourist Board\'s letter until it is asked, with the month it can come and what stands in its way', () => {
    for (const seed of [1, 2, 3]) {
      const g = playIsland('follower', seed, zooSourceLive('follower', seed))
      const months = monthsOf(g)
      const askedAt = g.island.ice.asked
      expect(askedAt, `seed ${seed}`).not.toBeNull()
      let before: ReturnType<typeof islandView>['iceAhead'] = null
      for (const { island } of months) {
        const a = islandView(island).iceAhead
        if (island.letters.open === 0) expect(a, `seed ${seed} month ${island.month}`).toBeNull()
        if (island.ice.asked !== null) { expect(a).toBeNull(); continue }
        if (island.letters.open >= 1) {
          expect(a, `seed ${seed} month ${island.month}`).not.toBeNull()
          expect(a!.needs).toEqual({ heads: ISLAND_ICE.safariHeads, months: ISLAND_ICE.safariMonths })
          expect(a!.ground.length).toBeGreaterThan(0)
          before = a
        }
      }
      // The month before it was asked, the view said when it could come, and nothing stood in its way but that month.
      expect(before!.at, `seed ${seed}`).not.toBeNull()
      expect(askedAt!).toBeGreaterThanOrEqual(before!.at!)
      expect(before!.waits.filter((w) => w !== 'letter'), `seed ${seed}`).toEqual([])
    }
  }, 120_000)
})

describe("the island lane's fields (19:23Z)", () => {
  const ZOO: ZooAtTheMove = { cashM: 400, crates: [{ species: 'triceratops', heads: 1, name: 'Bramble', attention: 5, stars: 3, coat: 'moss' }], leaseMonth: 7, movedMonth: 7 }
  const play = (island: Island, ...clicks: IslandClick[]): Island => clicks.reduce((at, c) => { const r = islandClick(at, c); if (!r.ok) throw new Error(`${JSON.stringify(c)}: ${r.refusal.code}`); return r.island }, island)
  // Island 2: the landing is zone 33; zone 24 (grass) touches it.
  it('gives a loose herd of a kind the zoo painted that coat, and one of another kind none', () => {
    const start = play(islandStart(2, ZOO), { do: 'pen', zone: islandStart(2, ZOO).landing, crate: 0 }, { do: 'take', zone: 24 })
    const trikes = play(start, { do: 'herd', zone: 24, kind: 'triceratops', n: 4 })
    expect(islandView(trikes).zones[24]!.open!.sign!.prey!.coat).toBe('moss')
    const galli = play(start, { do: 'herd', zone: 24, kind: 'gallimimus', n: 12 })
    expect(islandView(galli).zones[24]!.open!.sign!.prey!.coat).toBeUndefined()
  })

  it("says of each zone's land whether it is on the coast", () => {
    const v = islandView(islandStart(2, ZOO))
    for (const z of v.zones) if (z.land === 'wild') expect(z.take.adds.coast).toBe(z.x === 0 || z.y === 0 || z.x === v.map.w - 1 || z.y === v.map.h - 1 || z.terrain === 'beach')
  })
})
