/**
 * The island's rules as 07 states them (docs/design/07-island.md sections 3, 6, 10 and 21): the herd's worked month, the
 * sign's suggestion and red heads, the rating's ladder, the switch's prices, the keep's cut, the letters and the hunter.
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_MISS, ISLAND_READINGS, LETTERS, READINGS_SIM } from '../data/island.ts'
import { islandAct, priceOfAct } from './acts.ts'
import { drawOf } from './guests.ts'
import { capOf, forecast, herdStep, redOf, suggestedKeep } from './herd.ts'
import { islandGround } from './map.ts'
import { endMonth } from './month.ts'
import { billOf, ratingOf } from './rating.ts'
import { islandStart, landingPriceM } from './start.ts'
import type { Island, IslandAct, OurZone, ZooAtTheMove } from './state.ts'
import { touchesOurs } from './zones.ts'

const ZOO: ZooAtTheMove = {
  cashM: 300,
  crates: [
    { species: 'gallimimus', heads: 1, name: 'Rook', stars: 3, attention: 2.1 },
    { species: 'velociraptor', heads: 6, name: 'Fang', stars: 2, attention: 1.4 },
  ],
  leaseMonth: 7,
  movedMonth: 7,
}

const zone = (over: Partial<OurZone> = {}): OurZone => ({
  x: 0, y: 0, terrain: 'grass', fromTown: 6, people: 0, priceM: 4, land: 'ours', use: { setting: 'tours', track: true, keep: null }, herd: null, pack: null, pens: [], fields: [],
  buildings: { resorts: 0, stations: 0, fence: false, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false },
  attention: { zone: 0, herd: 0, pack: 0 }, toursSince: null, peak: 0, crashes: 0, ...over,
})
const planted = [{ planted: -9 }, { planted: -9 }] as const

function ok(island: Island, a: IslandAct): Island {
  const r = islandAct(island, a)
  if (!r.ok) throw new Error(`${a.do}: ${JSON.stringify(r.refusal)}`)
  return r.island
}
/** A wild zone touching the landing, of a land, if the seed has one. */
const touching = (island: Island, terrain?: string): number => island.zones.findIndex((z) => z.land === 'wild' && touchesOurs(island, z) && (!terrain || z.terrain === terrain))

describe("the herd's month (07 section 6)", () => {
  it('steps the worked example: grass with two fields, P 38, R 6 to P 44, R 9', () => {
    const z = zone({ fields: planted, herd: { kind: 'gallimimus', n: 38 }, pack: { kind: 'velociraptor', n: 6 } })
    expect(capOf(z, 0)).toBe(112)
    const s = herdStep(z, 0)
    expect([s.born, s.eaten, s.fed, s.young]).toEqual([12, 6, 6, 3])
    expect([s.prey, s.hunters]).toEqual([44, 9])
  })

  it('starves half the unfed, rounded up, and kills half the prey over what the plants feed', () => {
    expect(herdStep(zone({ pack: { kind: 'velociraptor', n: 5 } }), 0).hunters).toBe(2)
    expect(herdStep(zone({ herd: { kind: 'gallimimus', n: 90 } }), 0)).toMatchObject({ hungry: 5, prey: 85 })
  })

  it('leaves the cover uneaten: raptors never eat a herd below the land\'s cover', () => {
    const s = herdStep(zone({ terrain: 'forest', herd: { kind: 'gallimimus', n: 14 }, pack: { kind: 'velociraptor', n: 8 } }), 0)
    expect(s.eaten).toBe(2)
  })

  it('feeds a T. rex one large prey a month and a raptor none of it', () => {
    expect(herdStep(zone({ herd: { kind: 'triceratops', n: 10 }, pack: { kind: 'tyrannosaurus', n: 1 } }), 0).eaten).toBe(1)
    expect(herdStep(zone({ herd: { kind: 'triceratops', n: 10 }, pack: { kind: 'velociraptor', n: 4 } }), 0).eaten).toBe(0)
  })

  it('a field feeds from the month end two months after it was planted', () => {
    const z = zone({ fields: [{ planted: 5 }], herd: { kind: 'gallimimus', n: 1 } })
    expect(capOf(z, 6)).toBe(80)
    expect(capOf(z, 7)).toBe(96)
  })
})

describe('the sign (07 section 6)', () => {
  it('suggests C/10, at least 2: 11 on grass with two fields, 8 on bare grass, 8 on forest with two, 6 on scrub with two', () => {
    const g = { kind: 'gallimimus' as const, n: 10 }
    expect(suggestedKeep(zone({ fields: planted, herd: g }), 0)).toBe(11)
    expect(suggestedKeep(zone({ herd: g }), 0)).toBe(8)
    expect(suggestedKeep(zone({ terrain: 'forest', fields: planted, herd: g }), 0)).toBe(8)
    expect(suggestedKeep(zone({ terrain: 'scrub', fields: planted, herd: g }), 0)).toBe(6)
    expect(suggestedKeep(zone({ terrain: 'beach' }), 0)).toBe(2)
  })

  it('shows a pack with no prey all red, and none in a locked zone', () => {
    expect(redOf(zone({ pack: { kind: 'velociraptor', n: 6 } }), 0)).toBe(6)
    expect(redOf(zone({ use: { setting: 'locked' }, pack: { kind: 'velociraptor', n: 6 } }), 0)).toBe(0)
  })

  it('turns a head red for each raptor beyond the prey\'s births, and forecasts with the keep applied', () => {
    // 07's start at month 7 (prey 48, raptors 19 on grass with two fields): births at 48 of C 112 are
    // floor(0.5 x 48 x (1 - 48/112)) = 13, so 19 - 13 = 6 raptors the herd cannot breed for.
    const z = zone({ fields: planted, herd: { kind: 'gallimimus', n: 48 }, pack: { kind: 'velociraptor', n: 19 } })
    expect(redOf(z, 0)).toBe(6)
    expect(redOf(zone({ fields: planted, herd: { kind: 'gallimimus', n: 38 }, pack: { kind: 'velociraptor', n: 6 } }), 0)).toBe(0)
    expect(forecast({ ...z, use: { setting: 'tours', track: true, keep: 11 } }, 0).hunters).toBe(11 - 19)
  })
})

describe('the security rating (07 rule 10, section 10)', () => {
  const island = islandStart(1, ZOO)
  const safari = zone({ x: 5, y: 5, herd: { kind: 'gallimimus', n: 40 }, pack: { kind: 'velociraptor', n: 10 } })
  const at = (b: Partial<OurZone['buildings']>): number => ratingOf(island, { ...safari, buildings: { ...safari.buildings, ...b } })

  it('climbs section 10\'s ladder: 0, a station 3, and a fence 5, a shelter and an escape 7, a moat and a second station 10', () => {
    expect(at({})).toBe(0)
    expect(at({ stations: 1 })).toBe(3)
    expect(at({ stations: 1, fence: true })).toBe(5)
    expect(at({ stations: 1, fence: true, guestShelter: true, guestEscape: true })).toBe(7)
    expect(at({ stations: 2, fence: true, guestShelter: true, guestEscape: true, moat: true })).toBe(10)
  })

  it('bills breakouts by the rating where meat-eaters run loose, half with a guest shelter, nothing from 7', () => {
    expect(billOf(safari, 0)).toBe(4)
    expect(billOf({ ...safari, buildings: { ...safari.buildings, guestShelter: true } }, 2)).toBe(1)
    expect(billOf(safari, 7)).toBe(0)
    expect(billOf(zone(), 0)).toBe(0)
  })

  it('takes a third of the draw away at 0 and a fifth at 8: the comfort of 3 to 7 is the curve', () => {
    const z = zone({ use: { setting: 'tours', track: true, keep: null }, herd: { kind: 'gallimimus', n: 12 } })
    expect(drawOf(island, z, 0).see / drawOf(island, z, 5).see).toBeCloseTo(0.35)
    expect(drawOf(island, z, 8).see / drawOf(island, z, 5).see).toBeCloseTo(0.8)
  })
})

describe('the landing and the switch (07 rules 1, 2 and 4, section 21)', () => {
  it('lands with the first zone ours, a resort beside the strip and $35M of the zoo\'s money spent', () => {
    const island = islandStart(1, ZOO)
    const first = island.zones[island.landing] as OurZone
    expect(first.land).toBe('ours')
    expect(first.buildings.resorts).toBe(1)
    expect(landingPriceM(first)).toBe(35)
    expect(island.cashM).toBe(ZOO.cashM - 35)
    expect(island.readings).toEqual(ISLAND_READINGS)
    expect(ISLAND_READINGS).toEqual(READINGS_SIM)
  })

  it('prices land by the people bought out, and takes only a zone touching ours', () => {
    const island = islandStart(3, ZOO)
    expect(island.zones[island.town]!.priceM).toBe(604)
    expect(island.zones.filter((z) => z.fromTown === 1).every((z) => z.priceM === 49)).toBe(true)
    const far = island.zones.findIndex((z) => z.land === 'wild' && !touchesOurs(island, z))
    expect(priceOfAct(island, { do: 'take', zone: far })).toEqual({ ok: false, refusal: { code: 'not-next-to-ours' } })
    expect(priceOfAct(island, { do: 'set', zone: far, to: 'tours' })).toEqual({ ok: false, refusal: { code: 'not-ours' } })
    const near = touching(island)
    expect(priceOfAct(island, { do: 'take', zone: near })).toEqual({ ok: true, priceM: 4 })
  })

  it('prices the switch as section 21: Tours $4M beside a resort, $16M with none in reach; Roam and Hunt $1M', () => {
    let island = islandStart(1, ZOO)
    const near = touching(island)
    island = ok(island, { do: 'take', zone: near })
    expect(priceOfAct(island, { do: 'set', zone: near, to: 'tours' })).toEqual({ ok: true, priceM: 4 })
    expect(priceOfAct(island, { do: 'set', zone: near, to: 'roam' })).toEqual({ ok: true, priceM: 1 })
    const ground = islandGround(1)
    const two = island.zones.findIndex((z, i) => z.land === 'wild' && touchesOurs(island, z) && Math.max(Math.abs(z.x - ground.zones[ground.landing]!.x), Math.abs(z.y - ground.zones[ground.landing]!.y)) === 2 && i >= 0)
    island = ok(island, { do: 'take', zone: two })
    expect(priceOfAct(island, { do: 'set', zone: two, to: 'tours' })).toEqual({ ok: true, priceM: 16 })
  })

  it('lays the track with tours, keeps it on roam, pulls it up with the keep when the zone is locked again', () => {
    let island = islandStart(1, ZOO)
    const near = touching(island)
    island = ok(ok(island, { do: 'take', zone: near }), { do: 'set', zone: near, to: 'tours' })
    island = ok(island, { do: 'keep', zone: near, n: 8 })
    island = ok(island, { do: 'set', zone: near, to: 'roam' })
    expect((island.zones[near] as OurZone).use).toEqual({ setting: 'roam', track: true, keep: 8 })
    island = ok(island, { do: 'set', zone: near, to: 'locked' })
    expect((island.zones[near] as OurZone).use).toEqual({ setting: 'locked' })
    expect(priceOfAct(island, { do: 'keep', zone: near, n: 4 }).ok).toBe(false)
  })

  it('refuses what cannot be paid and changes nothing; a third station, a third field and a stable off roam are not offered', () => {
    let island = islandStart(1, ZOO)
    const near = touching(island)
    island = { ...ok(island, { do: 'take', zone: near }), cashM: 3 }
    expect(islandAct(island, { do: 'set', zone: near, to: 'tours' })).toEqual({ ok: false, refusal: { code: 'cash', priceM: 4, cashM: 3 } })
    island = { ...island, cashM: 200 }
    island = ok(ok(island, { do: 'build', zone: near, what: 'station' }), { do: 'build', zone: near, what: 'station' })
    expect(priceOfAct(island, { do: 'build', zone: near, what: 'station' }).ok).toBe(false)
    island = ok(ok(island, { do: 'plant', zone: near }), { do: 'plant', zone: near })
    expect(priceOfAct(island, { do: 'plant', zone: near }).ok).toBe(false)
    expect(priceOfAct(island, { do: 'build', zone: near, what: 'stable' }).ok).toBe(false)
  })
})

describe("the month's end (07 rules 7 to 9 and 12)", () => {
  it('pens the crates and fills the beds from them: the pens draw, the small zoo\'s bonus, at most the resort\'s 40', () => {
    const raptors = { species: 'velociraptor' as const, heads: 6, name: 'Fang', stars: 2, attention: 1.4 }
    let island = islandStart(1, { ...ZOO, crates: [raptors, raptors, raptors, { species: 'diplodocus', heads: 1, name: 'Tansy', stars: 3, attention: 2.1 }] })
    for (let i = 0; i < island.crates.length; i++) island = ok(island, { do: 'pen', zone: island.landing, crate: i })
    expect(island.crates.every((c) => c.heads === 0)).toBe(true)
    const first = island.zones[island.landing] as OurZone
    const see = drawOf(island, first, ratingOf(island, first)).see
    const e = endMonth(island)
    expect(e.report.filled).toBe(Math.round(Math.min(40, see)))
    expect(e.island.letters.open).toBe(e.report.filled >= LETTERS[0]!.ask ? 1 : 0)
  })

  it('gives a letter short at its date two more months and $10M once, then counts it missed', () => {
    let island = islandStart(2, ZOO)
    const cash: number[] = []
    const events: unknown[] = []
    for (let m = 0; m < 7 && island.letters.open === 0; m++) { cash.push(island.cashM); const e = endMonth(island); events.push(e.report.letter); island = e.island }
    // Core nineteen (ISLAND_MISS): missed after its bridge, the bridge's money goes back.
    expect(events.filter(Boolean)).toEqual([{ id: 'council', how: 'bridged' }, { id: 'council', month: 6, how: 'missed', repaidM: ISLAND_MISS.missRepaysM }])
    expect(island.letters.open).toBe(1)
  })

  it('cuts a pack above its keep: to a hunt zone with room first, then sold at half the egg price', () => {
    let island = { ...islandStart(1, ZOO), cashM: 500 }
    const a = touching(island, 'grass') >= 0 ? touching(island, 'grass') : touching(island)
    island = ok(ok(island, { do: 'take', zone: a }), { do: 'set', zone: a, to: 'tours' })
    island = ok(ok(island, { do: 'herd', zone: a, kind: 'gallimimus', n: 60 }), { do: 'pack', zone: a, kind: 'velociraptor', n: 20 })
    island = ok(island, { do: 'keep', zone: a, n: 4 })
    const e = endMonth(island)
    const z = e.island.zones[a] as OurZone
    expect(z.pack?.n).toBe(4)
    const row = e.report.zones.find((r) => r.zone === a)!
    expect(row.sold + row.moved + row.served).toBeGreaterThan(0)
    expect(e.island.ledger.sales).toBeCloseTo(row.sold * 2 * 0.5)
  })

  it('sends the hunter three months into the Tourist Board\'s letter when no zone is set to tours', () => {
    let island: Island = { ...islandStart(1, ZOO), letters: { open: 1, by: 12, bridged: false, openedAt: { council: 0, tourism: 1, investors: null }, decided: [] } }
    let came = -1
    for (let m = 0; m < 6 && came < 0; m++) { const e = endMonth(island); if (e.report.hunterCame) came = e.report.month; island = e.island }
    expect(came).toBe(4)
  })
})
