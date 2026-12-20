/**
 * Core nineteen: what holds guests (step 1, IslandView.holds), on a cold player's island replayed (docs/play/island-
 * local-10: "for the last seven guests sat at 73 while money piled up, and nothing on screen told me why") and on the
 * scripted players.
 */
import { describe, expect, it } from 'vitest'
import { BEDS, ISLAND_BRIDGE, ISLAND_MISS, LETTERS } from '../data/island.ts'
import { SEVEN_PLAYERS } from '../data/islandPlayers.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { holdsOf } from './holds.ts'
import { letterDate } from './month.ts'
import { playIsland } from './play.ts'
import { islandStart } from './start.ts'
import type { Island, IslandAct } from './state.ts'
import { islandClick, islandView } from './view.ts'
import { zooSourceLive } from './zoo.ts'

/**
 * Stranger local-10's buys on seed 1 as the test door lands it (?island=1&seed=1), by the island's month (the screen's
 * "Month m+1"), from the account's notes.md: the zones are the ones its tooltips name (grass ×0.8 below the landing,
 * the forest ×0.32, the coast scrub, the grass by the beach, the forest west of it, the high land at ×1.32).
 */
const STRANGER_10: Readonly<Record<number, readonly IslandAct[]>> = {
  0: [{ do: 'build', zone: 25, what: 'resort' }, { do: 'take', zone: 33 }],
  1: [...[0, 1, 2, 3, 5].map((crate): IslandAct => ({ do: 'pen', zone: 33, crate })), { do: 'set', zone: 33, to: 'hunt' }],
  2: [{ do: 'build', zone: 33, what: 'fence' }],
  4: [{ do: 'take', zone: 26 }, { do: 'pen', zone: 26, crate: 4 }, { do: 'set', zone: 26, to: 'hunt' }],
  5: [{ do: 'build', zone: 26, what: 'fence' }],
  6: [{ do: 'take', zone: 16 }, { do: 'pen', zone: 16, crate: 6 }, { do: 'set', zone: 16, to: 'hunt' }, { do: 'build', zone: 16, what: 'fence' }],
  10: [{ do: 'take', zone: 24 }, { do: 'herd', zone: 24, kind: 'gallimimus', n: 12 }],
  11: [{ do: 'set', zone: 24, to: 'tours' }, { do: 'build', zone: 24, what: 'station' }, { do: 'plant', zone: 24 }],
  13: [{ do: 'pack', zone: 24, kind: 'velociraptor', n: 6 }, { do: 'set', zone: 24, to: 'hunt' }, { do: 'set', zone: 24, to: 'tours' }, { do: 'build', zone: 24, what: 'resort' }, { do: 'build', zone: 24, what: 'guestShelter' }],
  14: [{ do: 'build', zone: 24, what: 'resort' }, { do: 'build', zone: 24, what: 'restaurant' }],
  15: [{ do: 'build', zone: 24, what: 'resort' }],
  16: [{ do: 'take', zone: 32 }, { do: 'herd', zone: 32, kind: 'triceratops', n: 4 }, { do: 'set', zone: 32, to: 'hunt' }],
  17: [{ do: 'build', zone: 32, what: 'station' }, { do: 'build', zone: 32, what: 'fence' }, { do: 'single', zone: 32, species: 'dilophosaurus' }],
  18: [{ do: 'runway' }],
  19: [{ do: 'ice', zone: 29 }],
}

const click = (island: Island, a: IslandAct | { do: 'endMonth' }) => {
  const r = islandClick(island, a)
  if (!r.ok) throw new Error(`${JSON.stringify(a)}: ${r.refusal.code}`)
  return r
}

/** The stranger's island at the start of month `to` (its clicks not yet made), and each month's guests in beds before it. */
export function stranger10(to: number): { island: Island; filled: number[] } {
  let island = islandStart(1, zooSourceLive('follower', 1)(MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter, false))
  const filled: number[] = []
  for (let m = 0; m < to; m++) {
    for (const a of STRANGER_10[m] ?? []) island = click(island, a).island
    const e = click(island, { do: 'endMonth' })
    filled.push(e.month!.filled)
    island = e.island
  }
  return { island, filled }
}


/** The first month a scripted first-timer stands at full beds (holds' 'beds'), on the first seed where one does. */
function bedsHeld(): Island {
  for (let seed = 1; seed <= 20; seed++) {
    const g = playIsland('firstTimer', seed, zooSourceLive('firstTimer', seed))
    let island = g.landed
    for (const made of g.clicks) {
      if (island.cut) break
      if (holdsOf(island).by === 'beds') return island
      for (const a of made) island = click(island, a).island
      if (island.cut) break
      island = click(island, { do: 'endMonth' }).island
    }
  }
  throw new Error('no first-timer stands at full beds')
}

describe('what holds guests (core nineteen, step 1: IslandView.holds)', () => {
  it("replays the cold player's count: 5, 8, 18, 30, then 72 at Month 15 and the seventies to the bell", () => {
    const { filled } = stranger10(22)
    expect(filled.slice(0, 7)).toEqual([0, 5, 8, 8, 18, 25, 30])
    expect(filled[13]).toBe(72)
    for (const n of filled.slice(13, 22)) expect(n).toBeGreaterThanOrEqual(72), expect(n).toBeLessThanOrEqual(81)
  })

  it('names the draw as the cap from Month 15 to 22, the gallimimus over twelve drawing no one, and a buy the money pays for', () => {
    for (let m = 14; m <= 21; m++) {
      const { island } = stranger10(m)
      const h = islandView(island).holds!
      expect(h.by).toBe('draw')
      expect(h.wanted).toBeLessThan(Math.min(h.beds, h.seats))
      expect(h.unseen).toContainEqual(expect.objectContaining({ zone: 24, why: 'most' }))
      expect(h.lift?.offer.ok).toBe(true)
    }
  })

  it('the named buy lifts the guests in beds at the month\'s end to what it says, on the cold player\'s island', () => {
    for (const m of [14, 16, 18, 21]) {
      const { island } = stranger10(m)
      const h = holdsOf(island)
      const was = click(island, { do: 'endMonth' }).month!.filled
      const lifted = click(click(island, h.lift!.click).island, { do: 'endMonth' }).month!.filled
      expect(lifted).toBe(h.lift!.guests)
      expect(lifted).toBeGreaterThan(was)
    }
  })

  it('the named buy lifts guests on the scripted first-timer and shown player, whatever holds them', () => {
    let tried = 0
    for (const player of ['firstTimer', 'shown'] as const) {
      for (const seed of [2, 5]) {
        const g = playIsland(player, seed, zooSourceLive(player, seed))
        let island = g.landed
        for (const made of g.clicks) {
          if (island.cut) break
          const h = holdsOf(island)
          if (h.lift && h.lift.offer.ok) {
            const was = click(island, { do: 'endMonth' }).month!.filled
            expect(click(click(island, h.lift.click).island, { do: 'endMonth' }).month!.filled).toBe(h.lift.guests)
            expect(h.lift.guests).toBeGreaterThan(was)
            tried++
          }
          for (const a of made) island = click(island, a).island
          if (island.cut) break
          island = click(island, { do: 'endMonth' }).island
        }
      }
    }
    expect(tried).toBeGreaterThan(40)
  })

  it('names the beds when the resorts are full, and the resort is the buy', () => {
    const h = holdsOf(bedsHeld())
    expect(h.by).toBe('beds')
    expect(h.guests).toBe(h.beds)
    expect(h.wanted).toBeGreaterThan(h.beds)
    expect(h.lift!.click).toMatchObject({ do: 'build', what: 'resort' })
    expect(h.lift!.guests).toBe(Math.min(h.wanted, h.beds + BEDS.resort, h.seats))
  })
})

describe('what pulled the cold player along, kept (core nineteen, step 6)', () => {
  it('the gallimimus herd still doubles in three months and grows every month after ("Lovely.")', () => {
    // Replayed: 12 at Month 11, 17, 23, then up every month to 41 at Month 23 (the account read 50 off the sign's badges).
    const heads = [11, 12, 13, 16, 19, 22, 23].map((m) => { const z = stranger10(m).island.zones[24]!; return z.land === 'ours' ? z.herd?.n ?? 0 : 0 })
    expect(heads.slice(0, 3)).toEqual([12, 17, 23])
    for (let i = 1; i < heads.length; i++) expect(heads[i]!).toBeGreaterThan(heads[i - 1]!)
    expect(heads[heads.length - 1]).toBeGreaterThanOrEqual(38)
  })

  it('the month the third resort went up (40 to 72), the raptors bought into the gallimimus zone are what lifted the count', () => {
    // "The 3rd resort took guests from 40 to 72 - beds really were the cap": 72 wanted to come to 80 beds without it.
    const { island } = stranger10(13)
    const raptors = click(click(click(island, { do: 'pack', zone: 24, kind: 'velociraptor', n: 6 }).island, { do: 'set', zone: 24, to: 'hunt' }).island, { do: 'set', zone: 24, to: 'tours' }).island
    expect(click(island, { do: 'endMonth' }).month!.filled).toBe(40)
    const without = click(raptors, { do: 'endMonth' }).month!
    expect(without.filled).toBeGreaterThanOrEqual(70)
    expect(without.filled).toBeLessThan(80)
    // The resort adds nothing (its beds were not the cap); the guest shelter bought with it adds a point of comfort.
    const resort = click(raptors, { do: 'build', zone: 24, what: 'resort' }).island
    expect(click(resort, { do: 'endMonth' }).month!.filled).toBe(without.filled)
    expect(click(click(resort, { do: 'build', zone: 24, what: 'guestShelter' }).island, { do: 'endMonth' }).month!.filled).toBe(72)
  })

  it('a resort where the beds are the cap lifts guests by its forty beds', () => {
    const island = bedsHeld()
    const was = click(island, { do: 'endMonth' }).month!
    expect(was.filled).toBeLessThan(was.wanted)
    const beds = was.filled
    expect(click(click(island, { do: 'build', zone: island.landing, what: 'resort' }).island, { do: 'endMonth' }).month!.filled).toBe(Math.min(was.wanted, beds + BEDS.resort))
  })
})

describe('a missed letter pays its bridge back (core nineteen, step 3: ISLAND_MISS)', () => {
  it("the cold player's Tourist Board, missed at Month 15 after its bridge, takes the $10M back and says so", () => {
    const { island } = stranger10(14)
    let at = island
    for (const a of STRANGER_10[14]!) at = click(at, a).island
    const e = click(at, { do: 'endMonth' })
    expect(e.month!.letter).toEqual({ id: 'tourism', month: 14, how: 'missed', repaidM: ISLAND_MISS.missRepaysM })
    expect(e.island.cashM).toBeCloseTo(at.cashM + e.month!.netM - ISLAND_MISS.missRepaysM, 6)
    expect(e.island.letters.decided.at(-1)).toMatchObject({ id: 'tourism', repaidM: ISLAND_MISS.missRepaysM })
    expect(islandView(at).bridge.missRepaysM).toBe(ISLAND_MISS.missRepaysM)
  })

  it('a letter met in its bridge keeps the money, and a miss takes no more than the cash in hand', () => {
    // The council, bridged at Month 5 and met at Month 7: nothing paid back.
    const met = stranger10(7).island.letters.decided.find((d) => d.id === 'council')!
    expect(met).toMatchObject({ how: 'bridge' })
    expect(met.repaidM).toBeUndefined()
    const { island } = stranger10(14)
    const poor = { ...island, cashM: 3 }
    let at: Island = poor
    for (const a of STRANGER_10[14]!.filter((a) => a.do !== 'build')) at = click(at, a).island
    const e = click(at, { do: 'endMonth' })
    const before = at.cashM + e.month!.netM
    expect(e.month!.letter).toMatchObject({ how: 'missed', repaidM: Math.min(ISLAND_MISS.missRepaysM, Math.max(0, before)) })
    expect(e.island.cashM).toBeGreaterThanOrEqual(Math.min(0, before))
  })
})

describe('the day reaches its cut (core nineteen, step 4)', () => {
  it("the cold player's island, played on with nothing more bought, is cut by the investors' bell at the end of Month 23", () => {
    // He stopped in Month 22 ("It didn't end"): the investors' letter, bridged at Month 21, rings at the next month's end.
    let { island } = stranger10(22)
    expect(island.cut).toBeNull()
    island = click(island, { do: 'endMonth' }).island
    expect(island.cut).toEqual({ month: 22, by: 'bell' })
  })

  it("every scripted player, and one who chases nothing, is cut by the investors' date and its bridge at the latest", () => {
    for (const player of [...SEVEN_PLAYERS, 'idle'] as const) {
      for (const seed of [1, 2]) {
        const g = playIsland(player, seed, zooSourceLive(player, seed))
        expect(g.island.cut, `${player} ${seed}`).not.toBeNull()
        expect(g.island.cut!.month).toBeLessThanOrEqual(letterDate(g.island, LETTERS.length - 1) + ISLAND_BRIDGE.months)
      }
    }
  })
})

describe("the council's letter is met by the zoo's crates (07 section 2; core nineteen, the coordinator's 23:57Z)", () => {
  it('the crates penned at the landing meet it at month 0 on 15 seeds of 20 or more, as check:island asks', () => {
    // R171's tower view landed crates that drew 27 to 29, flat, on six seeds where 30 was asked: 10 of 20.
    let met = 0
    for (let seed = 1; seed <= 20; seed++) {
      let island = islandStart(seed, zooSourceLive('follower', seed)(MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter, false))
      island.crates.forEach((_, crate) => { island = click(island, { do: 'pen', zone: island.landing, crate }).island })
      island = click(island, { do: 'endMonth' }).island
      if (island.letters.decided.some((d) => d.id === 'council' && d.how === 'first')) met++
    }
    expect(met).toBeGreaterThanOrEqual(15)
  })
})
