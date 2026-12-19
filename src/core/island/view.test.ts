/**
 * The island's first screen as values (07's build order, step 7, locked land only): what `islandView` shows and what
 * `islandClick` does, and step 7's own check, the scripted follower meeting the council by month 4 on 15 seeds of 20
 * through those alone (src/core/testing/islandScreen.ts).
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_BRIDGE, LETTERS } from '../data/island.ts'
import { followOnScreen } from '../testing/islandScreen.ts'
import { cheb } from './map.ts'
import { islandStart } from './start.ts'
import type { ZooAtTheMove } from './state.ts'
import { islandClick, islandView } from './view.ts'

const ZOO: ZooAtTheMove = {
  cashM: 60,
  crates: [
    { species: 'gallimimus', heads: 1, name: 'Rook', stars: 3, attention: 2.1 },
    { species: 'velociraptor', heads: 6, name: 'Fang', stars: 2, attention: 1.4 },
  ],
  leaseMonth: 7,
  movedMonth: 7,
}

describe("the island's first screen (07 step 7)", () => {
  it('shows the map, the landing standing, each zone with its price and whether it can be taken and why not', () => {
    const island = islandStart(2, ZOO)
    const v = islandView(island)
    expect(v.zones).toHaveLength(v.map.w * v.map.h)
    expect([v.month, v.clockMonth, v.cashM]).toEqual([0, 7, island.cashM])
    expect(v.zones[v.landing.zone]!.land).toBe('ours')
    expect(v.zones[v.landing.zone]!.resorts).toBe(1)
    expect([v.landing.beds, v.landing.seats, v.landing.runway]).toEqual([40, 150, false])
    expect(v.zones[v.landing.zone]!.take).toEqual({ ok: false, refusal: { code: 'ours' } })
    // The town says its price however far it is (07 section 21, frame 1: "NEED $604M"); with the money, not by day.
    expect(v.zones[v.town]!.take).toEqual({ ok: false, refusal: { code: 'cash', priceM: 604, cashM: v.cashM } })
    expect(islandView({ ...island, cashM: 700 }).zones[v.town]!.take).toEqual({ ok: false, refusal: { code: 'town' } })
    expect([v.threat, v.landing.bedsFull]).toEqual([0, false])
    const L = v.zones[v.landing.zone]!
    for (const z of v.zones.filter((x) => x.land === 'wild')) {
      if (cheb(z, L) > 1) expect(z.take).toEqual({ ok: false, refusal: { code: 'not-next-to-ours' } })
      else if (z.priceM > v.cashM) expect(z.take).toEqual({ ok: false, refusal: { code: 'cash', priceM: z.priceM, cashM: v.cashM } })
      else expect(z.take).toEqual({ ok: true, priceM: z.priceM })
    }
  })

  it('shows each crate and what it opens as, and a dropped crate opens into a pen in that zone', () => {
    const island = islandStart(2, ZOO)
    const v = islandView(island)
    expect(v.crates.map((c) => [c.species, c.heads, c.name])).toEqual([['gallimimus', 1, 'Rook'], ['velociraptor', 6, 'Fang']])
    expect(v.crates[1]!.opensAs).toEqual({ species: 'velociraptor', heads: 6, name: 'Fang', fromZoo: true })
    expect(v.crates[1]!.drop).toEqual([{ zone: v.landing.zone, offer: { ok: true, priceM: 1 } }])
    const r = islandClick(island, { do: 'pen', zone: v.landing.zone, crate: 1 })
    if (!r.ok) throw new Error(r.refusal.code)
    const after = islandView(r.island)
    expect(after.crates.map((c) => c.crate)).toEqual([0])
    expect(after.zones[v.landing.zone]!.pens).toEqual([{ species: 'velociraptor', heads: 6, name: 'Fang', fromZoo: true }])
    expect(after.cashM).toBe(v.cashM - 1)
    // Six raptors behind wire, unwatched: the meter reads as the zoo's does (an unwatched raptor pen behind wire, 3 of 5).
    expect(after.threat).toBeCloseTo(3 / 5)
    // A crate dropped on land not ours is refused, and nothing changes.
    const wild = v.zones.find((z) => z.land === 'wild')!.zone
    expect(islandClick(r.island, { do: 'pen', zone: wild, crate: 0 })).toEqual({ ok: false, refusal: { code: 'not-ours' } })
  })

  it("takes a zone next to ours, and the month's end fills the beds, counts the letter and takes the bridge at its date", () => {
    let island = islandStart(2, { ...ZOO, crates: [] })
    const v = islandView(island)
    expect(v.letter).toEqual({ id: 'council', ask: LETTERS[0]!.ask, count: 0, by: LETTERS[0]!.by, bridged: false })
    expect(v.bridge).toEqual({ months: ISLAND_BRIDGE.months, loanM: ISLAND_BRIDGE.loanM, ahead: true })
    const take = v.zones.find((z) => z.take.ok)!
    const r = islandClick(island, { do: 'take', zone: take.zone })
    if (!r.ok) throw new Error(r.refusal.code)
    island = r.island
    expect(islandView(island).zones[take.zone]!.land).toBe('ours')
    // No crates penned, no guests: the council's date passes short and the bridge is taken once.
    let bridgedAt: number | null = null
    while (island.month <= LETTERS[0]!.by) {
      const e = islandClick(island, { do: 'endMonth' })
      if (!e.ok) throw new Error(e.refusal.code)
      if (e.month!.letter?.how === 'bridged') bridgedAt = e.month!.month
      island = e.island
    }
    const after = islandView(island)
    expect(bridgedAt).toBe(LETTERS[0]!.by)
    expect(after.letter).toEqual({ id: 'council', ask: LETTERS[0]!.ask, count: 0, by: LETTERS[0]!.by + ISLAND_BRIDGE.months, bridged: true })
    expect(after.bridge.ahead).toBe(false)
  })

  it("07 step 7's check: the scripted follower meets the council by month 4 on 15 seeds of 20, through the screen alone (node tools/island-screen.ts)", () => {
    const met = Array.from({ length: 20 }, (_, i) => followOnScreen(i + 1)).filter((r) => r.councilMet !== null && r.councilMet <= LETTERS[0]!.by)
    expect(met.length).toBeGreaterThanOrEqual(15)
  }, 120_000)
})
