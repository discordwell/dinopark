/**
 * R161, the island's first months: a letter met pays (the council's grant pays the first safari in the month it is met,
 * on every seed), the hover and the top bar say when the beds are the limit, Hunt sets the keep at the suggestion and
 * previews the pay at it, and the sign says at the drop when raptors came too soon.
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_BRIDGE, LETTERS } from '../data/island.ts'
import { setPriceM } from './acts.ts'
import { zooOf } from './play.ts'
import { islandStart } from './start.ts'
import type { Island, OurZone, ZooAtTheMove } from './state.ts'
import { islandClick, islandView, type IslandClick } from './view.ts'
import { zooSourceLive } from './zoo.ts'
import { touchesOurs } from './zones.ts'

const play = (island: Island, ...clicks: IslandClick[]): Island =>
  clicks.reduce((at, c) => {
    const r = islandClick(at, c)
    if (!r.ok) throw new Error(`${JSON.stringify(c)}: ${r.refusal.code}`)
    return r.island
  }, island)
const endOf = (island: Island) => {
  const r = islandClick(island, { do: 'endMonth' })
  if (!r.ok) throw new Error(r.refusal.code)
  return r
}
const openCrates = (island: Island): Island => play(island, ...island.crates.map((_, crate): IslandClick => ({ do: 'pen', zone: island.landing, crate })))
// Island 2: the landing is zone 33; zone 24 (bare grass, C = 80) touches it, so the landing's resort is in reach.
const GRASS = 24
const open = (island: Island, zone: number) => islandView(island).zones[zone]!.open!
const COUNCIL = LETTERS[0]!

/** The first safari now (R161 (2)): the cheapest wild zone touching ours, a dozen gallimimus and Tours on it. */
function firstSafariM(island: Island): number {
  return Math.min(...island.zones.flatMap((z, i) => {
    if (z.land !== 'wild' || !touchesOurs(island, z)) return []
    const taken = { ...z, land: 'ours', use: { setting: 'locked' }, herd: null, pack: null, pens: [], fields: [], buildings: { resorts: 0, stations: 0, fence: false, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false }, attention: { zone: 0, herd: 0, pack: 0 }, toursSince: null, peak: 0, crashes: 0 } as OurZone
    return [z.priceM + 12 + setPriceM({ ...island, zones: island.zones.map((o, k) => (k === i ? taken : o)) }, taken, 'tours')]
  }))
}

describe('a letter met pays (R161 (2))', () => {
  // Three pens of three-star animals draw past the council's 30 at the first month's end.
  const ZOO: ZooAtTheMove = {
    cashM: 60,
    crates: [
      { species: 'diplodocus', heads: 4, name: 'Tansy', stars: 3, attention: 2 },
      { species: 'triceratops', heads: 4, name: 'Bramble', stars: 3, attention: 2 },
      { species: 'velociraptor', heads: 6, name: 'Sorrel', stars: 3, attention: 2 },
    ],
    leaseMonth: 7,
    movedMonth: 7,
  }

  it("pays the council's grant in the month its letter is met, and nothing in a month none is", () => {
    const island = openCrates(islandStart(2, ZOO))
    const r = endOf(island)
    expect(r.month!.letter).toEqual({ id: 'council', month: 0, how: 'first' })
    expect(r.month!.grantM).toBe(COUNCIL.grantM)
    expect(r.island.cashM).toBeCloseTo(island.cashM + r.month!.netM + COUNCIL.grantM)
    expect(endOf(r.island).month!.grantM).toBe(0)
  })

  it("pays the bridged share when the letter is met in the bridge's months, and nothing when it is missed", () => {
    // No crates opened: short at month 4, bridged; the crates then meet it in the bridge.
    let island = islandStart(2, ZOO)
    for (let m = 0; m <= COUNCIL.by; m++) island = endOf(island).island
    expect(island.letters.bridged).toBe(true)
    const r = endOf(openCrates(island))
    expect(r.month!.letter).toMatchObject({ id: 'council', how: 'bridge' })
    expect(r.month!.grantM).toBeCloseTo(COUNCIL.grantM * ISLAND_BRIDGE.grantShare)
    let never = islandStart(2, ZOO)
    let paid = 0
    for (let m = 0; m <= COUNCIL.by + ISLAND_BRIDGE.months; m++) { const e = endOf(never); paid += e.month!.grantM; never = e.island }
    expect(never.letters.decided[0]).toMatchObject({ id: 'council', how: 'missed' })
    expect(paid).toBe(0)
  })

  it('pays the first safari (a zone, a dozen gallimimus, Tours) in the month the council is met, on each of the twenty seeds, for the player who opens the crates', () => {
    const short: string[] = [], unmet: number[] = [], stuck: number[] = []
    for (let seed = 1; seed <= 20; seed++) {
      const island = openCrates(islandStart(seed, zooOf('firstTimer', seed, zooSourceLive('firstTimer', seed))))
      const r = endOf(island)
      if (r.month!.letter?.id !== 'council') {
        unmet.push(seed)
        if (r.island.cashM < firstSafariM(r.island)) stuck.push(seed)
        continue
      }
      expect(r.month!.letter).toMatchObject({ id: 'council', how: 'first' })
      if (r.island.cashM < firstSafariM(r.island)) short.push(`seed ${seed}: $${r.island.cashM.toFixed(1)}M of $${firstSafariM(r.island)}M`)
    }
    expect(short).toEqual([])
    // Core eighteen (R171, TOWER.view [5, 7]): the follower's zoo buys no raptors in Series B on half the seeds, so the
    // crates alone no longer met the council in month 0 there (they did on all twenty at [3, 5]). Core nineteen: the
    // council asks 27, and the crates meet it in month 0 on all but four; of those only seed 11's brings no safari's cash
    // (5 and 9 were stuck at 30, and now meet it with the grant).
    expect(unmet).toEqual([2, 4, 8, 11])
    expect(stuck).toEqual([11])
  }, 120_000)
})

describe('the beds as the limit, in numbers (R161 (3))', () => {
  it("shows on the hover and the top bar the guests who would come beside the beds, so a full resort reads as the reason", () => {
    // Island 2 with seed 1's zoo (seed 2's until core eighteen: at TOWER.view [5, 7] seed 2's follower buys no raptors in Series B, and its crates fill 13 beds).
    let island = endOf(openCrates(islandStart(2, zooOf('firstTimer', 2, zooSourceLive('firstTimer', 1))))).island
    island = play(island, { do: 'take', zone: GRASS }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 })
    const v = islandView(island)
    expect([v.guests, v.beds]).toEqual([40, 40])
    const [locked, tours] = open(island, GRASS).switch
    // The crates fill the landing's 40 beds; Tours brings more who would come, and the beds hold the count at 40.
    expect([locked!.guests, tours!.guests, tours!.beds]).toEqual([40, 40, 40])
    expect(tours!.wanted).toBeGreaterThan(locked!.wanted)
    expect(tours!.wanted).toBeGreaterThan(tours!.beds)
    // A second resort: 80 beds, and the same Tours now fills more of them.
    const more = play(island, { do: 'build', zone: GRASS, what: 'resort' })
    const t2 = open(more, GRASS).switch[1]!
    expect(t2.beds).toBe(80)
    expect(t2.guests).toBe(Math.round(Math.min(t2.wanted, 80)))
    expect(islandView(more).beds).toBe(80)
  })
})

describe('Hunt sets the keep (R161 (4))', () => {
  const RICH: ZooAtTheMove = { cashM: 400, crates: [], leaseMonth: 7, movedMonth: 7 }
  const safari = (): Island => endOf(play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 }, { do: 'set', zone: GRASS, to: 'tours' })).island

  it("sets the keep at the sign's suggestion and previews the pay at that keep, not the whole pack shot", () => {
    const island = play(safari(), { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 6 })
    const hover = open(island, GRASS).switch[3]!
    const hunting = play(island, { do: 'set', zone: GRASS, to: 'hunt' })
    const keep = open(hunting, GRASS).sign!.keep!
    expect(keep.n).toBe(keep.suggested)
    expect(keep.n).toBe(8)
    const r = endOf(hunting)
    expect(r.month!.zones.find((z) => z.zone === GRASS)!.takingsM).toBeCloseTo(hover.payM)
    // Six raptors and their three young, shot down to the keep of 8: one kill, $4M, and its hunter's room.
    expect(r.month!.zones.find((z) => z.zone === GRASS)!.shot).toBe(1)
    expect(r.month!.zones.find((z) => z.zone === GRASS)!.hunters).toBe(8)
    // The keep turned off: the hunters shoot the whole pack, and the lit switch says so.
    const off = play(hunting, { do: 'keep', zone: GRASS, n: null })
    expect(open(off, GRASS).switch[3]!.payM).toBeGreaterThan(4 * hover.payM)
  })

  it('leaves a keep the player set', () => {
    const island = play(safari(), { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 6 }, { do: 'keep', zone: GRASS, n: 5 }, { do: 'set', zone: GRASS, to: 'hunt' })
    expect(open(island, GRASS).sign!.keep!.n).toBe(5)
  })
})

describe('too soon, at the drop (R161 (1d))', () => {
  const RICH: ZooAtTheMove = { cashM: 400, crates: [], leaseMonth: 7, movedMonth: 7 }
  it('says at the drop that six raptors on 17 gallimimus will starve, though no head is red yet; on 23 it says nothing', () => {
    let island = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 }, { do: 'set', zone: GRASS, to: 'tours' })
    island = endOf(island).island
    const soon = open(play(island, { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 6 }), GRASS).sign!
    expect(soon.prey!.n).toBe(17)
    expect([soon.pack!.red, soon.prey!.arrow]).toEqual([0, 'flat'])
    expect(soon.pack!.starvesIn).toBe(3)
    island = endOf(island).island
    const inTime = open(play(island, { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 6 }), GRASS).sign!
    expect(inTime.prey!.n).toBe(23)
    expect(inTime.pack!.starvesIn).toBeNull()
  })
})
