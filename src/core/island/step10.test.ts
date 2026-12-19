/**
 * 07 step 10's rules on the screen, each as the view draws it and the clicks it takes: the hunter's quest and the hunts
 * with their kill money, the restaurant, the T. rex and the investors' letter, the Ice Age on a high zone (its marking,
 * its stakes, three a month, the cut at part N with N shown nowhere), the cut at the bell with who the day counted most,
 * and the morning after on the island (the town as an escape with the strip shut, what the night cost).
 */
import { describe, expect, it } from 'vitest'
import { HUNT, ISLAND_ICE, ISLAND_NIGHT, KEEP, LETTERS } from '../data/island.ts'
import { referenceIsland } from '../testing/islands.ts'
import { cutReading } from './cut.ts'
import { letterDate } from './month.ts'
import { islandMorningAfter } from './morning.ts'
import { islandNight } from './night.ts'
import { islandStart } from './start.ts'
import type { Island, ZooAtTheMove } from './state.ts'
import { islandClick, islandView, type IslandClick } from './view.ts'

const RICH: ZooAtTheMove = { cashM: 400, crates: [{ species: 'triceratops', heads: 1, name: 'Bramble', stars: 3, attention: 3 }], leaseMonth: 7, movedMonth: 7 }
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
// Island 2: the landing is zone 33; zone 24 (grass) and zone 25 touch it; the high zones are in columns 3 to 5.
const GRASS = 24
const open = (island: Island, zone: number) => islandView(island).zones[zone]!.open!

describe("the hunter's quest and the hunts (07 rules 12 and 13, section 8)", () => {
  it('shows him from the month he comes, what he wants and pays, and pays each step when his animal is shot', () => {
    let island = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'set', zone: GRASS, to: 'hunt' }, { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 6 })
    expect(islandView(island).hunter).toBeNull()
    island = { ...island, quest: { comes: island.month, step: 0 } }
    const v = islandView(island)
    expect(v.hunter).toEqual({
      came: island.month, step: 0, wants: { species: 'velociraptor', payM: 8, killM: 4 },
      ladder: HUNT.quest.map((s) => ({ species: s.kind, payM: s.payM, paid: false })),
    })
    // The hunt zone: its hunters shoot at most six a month, more with each step; a raptor's kill pays $4M.
    expect(open(island, GRASS).hunt).toEqual({ most: HUNT.most, killM: 4, shot: 0, killsM: 0 })
    const keep = open(island, GRASS).sign!.keep!.n!
    const r = endOf(island)
    const row = r.month!.zones.find((z) => z.zone === GRASS)!
    // No prey: three of the six starve; the hunters shoot the rest down to the keep the switch set (the suggestion, 2).
    expect(keep).toBe(2)
    expect([row.starved, row.shot, row.hunters]).toEqual([3, 1, keep])
    expect(row.killsM).toBe(row.shot * 4)
    expect(r.month!.questPaidM).toBe(8)
    island = r.island
    expect(open(island, GRASS).hunt).toEqual({ most: HUNT.most + HUNT.perStep, killM: 4, shot: row.shot, killsM: row.killsM })
    expect(islandView(island).hunter!.wants).toEqual({ species: 'dilophosaurus', payM: 12, killM: 5 })
    // His next: a dilophosaurus bought singly and ticked "Can be hunted"; the month's end shoots it and pays the step.
    const tick = open(island, GRASS).tick.find((t) => t.species === 'dilophosaurus')!
    expect(tick.offer).toEqual({ ok: true, priceM: 2.5 })
    island = play(island, { do: 'single', zone: GRASS, species: 'dilophosaurus' })
    const e = endOf(island)
    expect(e.month!.questPaidM).toBe(12)
    expect(e.month!.zones.find((z) => z.zone === GRASS)!.killsM).toBeGreaterThanOrEqual(5)
    expect(islandView(e.island).hunter!.ladder.map((s) => s.paid)).toEqual([true, true, false, false])
  })
})

describe('the restaurant (07 rule 8)', () => {
  it('serves heads above a keep, six a month a restaurant, before the sale, and the view says what it served and took', () => {
    let island = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'set', zone: GRASS, to: 'tours' },
      { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 40 }, { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 20 }, { do: 'keep', zone: GRASS, n: 4 })
    expect(islandView(island).kitchen).toEqual({ restaurants: 0, covers: 0, served: 0, takeM: 0 })
    island = play(island, { do: 'build', zone: GRASS, what: 'restaurant' })
    expect(islandView(island).kitchen.covers).toBe(KEEP.restaurantCovers)
    const r = endOf(island)
    const v = islandView(r.island)
    expect(v.kitchen.served).toBe(KEEP.restaurantCovers)
    expect(v.kitchen.takeM).toBeCloseTo(KEEP.restaurantCovers * KEEP.restaurantSmallM)
    expect(r.month!.zones.find((z) => z.zone === GRASS)!.sold).toBeGreaterThan(0)
  })
})

describe('the T. rex and the investors (07 section 8)', () => {
  it("asks for a T. rex in the investors' letter while none is on the island and no hunter came; a T. rex from the bar answers it", () => {
    let island = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'set', zone: GRASS, to: 'tours' })
    expect(islandView(island).rexAsked).toBe(false)
    island = { ...island, letters: { ...island.letters, open: 2, by: letterDate(island, 2), openedAt: { ...island.letters.openedAt, investors: island.month } } }
    expect(islandView(island).letter!.id).toBe('investors')
    expect(islandView(island).rexAsked).toBe(true)
    const lot = islandView(island).animals.find((a) => a.kind === 'tyrannosaurus')!
    // The lot reads what its pen charges (island round four: it read $30M and charged $31M, the pen's $1M on top).
    expect([lot.heads, lot.priceM]).toEqual([1, 31])
    const pen = lot.drop.find((d) => d.zone === GRASS)!.pen
    expect(pen.offer).toEqual({ ok: true, priceM: 31 })
    island = play(island, pen.click)
    expect(islandView(island).rexAsked).toBe(false)
    expect(open(island, GRASS).chip ?? null).toBeNull()
    expect(islandView(island).zones[GRASS]!.pens.map((p) => p.species)).toEqual(['tyrannosaurus'])
    // The chip counts the T. rex (rule 10: less 2).
    expect(open(endOf(island).island, GRASS).chip!.parts).toContainEqual({ part: 'rex', points: -2 })
  })
})

describe('the Ice Age on a high zone (07 rule 14)', () => {
  const asked = (island: Island, n: number): Island => ({ ...island, ice: { asked: island.month, n, zone: null, parts: 0, stakedThisMonth: 0 } })

  it('marks a high zone (its price where wild), stakes three a month, and cuts at the Nth part with N shown nowhere', () => {
    const base = play(islandStart(2, RICH), { do: 'take', zone: GRASS })
    expect(islandView(base).ice).toBeNull()
    expect(islandClick(base, { do: 'stake' })).toEqual({ ok: false, refusal: { code: 'not-asked' } })
    let island = asked(base, 6)
    const v = islandView(island).ice!
    expect(v).not.toHaveProperty('n')
    expect([v.parts, v.of, v.stakesLeft, v.zone]).toEqual([0, ISLAND_ICE.parts, ISLAND_ICE.partsAMonth, null])
    const high = v.mark.map((m) => m.zone)
    expect(high.length).toBe(2)
    for (const m of v.mark) expect(m.offer).toEqual({ ok: true, priceM: island.zones[m.zone]!.priceM })
    expect(islandClick(island, { do: 'ice', zone: GRASS })).toEqual({ ok: false, refusal: { code: 'not-high' } })
    expect(v.stake.offer).toEqual({ ok: false, refusal: { code: 'not-asked' } })
    island = play(island, { do: 'ice', zone: high[0]! })
    expect(island.zones[high[0]!]!.land).toBe('wild')
    island = play(island, { do: 'stake' }, { do: 'stake' }, { do: 'stake' })
    expect(islandView(island).ice).toMatchObject({ zone: high[0], parts: 4, stakesLeft: 0 })
    expect(islandView(island).ice!.stake.offer).toEqual({ ok: false, refusal: { code: 'this-month' } })
    expect(islandView(island).ice!.mark[0]!.offer).toEqual({ ok: false, refusal: { code: 'most' } })
    island = endOf(island).island
    expect(islandView(island).ice!.stakesLeft).toBe(ISLAND_ICE.partsAMonth)
    island = play(island, { do: 'stake' })
    expect(island.cut).toBeNull()
    const r = islandClick(island, { do: 'stake' })
    if (!r.ok) throw new Error(r.refusal.code)
    expect(r.island.cut).toEqual({ month: island.month, by: 'part' })
    const cut = islandView(r.island)
    expect(cut.cut).toMatchObject({ month: island.month, by: 'part' })
    // Nothing is clicked between the cut and the morning, and the refusal says why (core seventeen: stranger X met
    // "Forest $19M" and "High land $19M" refused with $301M and no reason).
    expect(islandClick(r.island, { do: 'endMonth' })).toEqual({ ok: false, refusal: { code: 'night' } })
    expect(cut.zones.find((z) => z.land === 'wild' && z.take.ok)).toBeUndefined()
    for (const z of cut.zones.filter((x) => x.land === 'wild')) expect(z.take.ok ? null : z.take.refusal).toEqual({ code: 'night' })
    expect(cut.landing.buildRunway).toEqual({ ok: false, refusal: { code: 'night' } })
  })

  it('marks a high zone of ours for nothing', () => {
    const island = asked(play(islandStart(2, RICH), { do: 'take', zone: GRASS }), 5)
    const high = islandView(island).ice!.mark[0]!.zone
    const ours = { ...island, zones: island.zones.map((z, i) => (i === high ? { ...(island.zones[GRASS] as never as object), x: z.x, y: z.y, terrain: z.terrain, priceM: z.priceM } : z)) } as Island
    expect(islandView(ours).ice!.mark.find((m) => m.zone === high)!.offer).toEqual({ ok: true, priceM: 0 })
  })
})

describe('the cut at the bell, and the morning after on the island (07 section 9, rule 19)', () => {
  it("cuts at the investors' bell with the three the day counted most, the first to lead", () => {
    let island = play(islandStart(2, RICH), { do: 'pen', zone: 33, crate: 0 })
    island = { ...island, letters: { ...island.letters, open: LETTERS.length - 1, by: island.month, bridged: true, openedAt: { ...island.letters.openedAt, investors: 0 } } }
    const r = endOf(island)
    expect(r.island.cut).toEqual({ month: island.month, by: 'bell' })
    const v = islandView(r.island)
    expect(v.cut!.leaders.map((l) => l.name)).toEqual(cutReading(r.island).leaders.map((l) => l.name))
    expect(v.cut!.leaders[0]).toMatchObject({ species: 'triceratops', name: 'Bramble', eldestOf: null })
  })

  it('takes the dead from where they lived, names the men lost, shuts the strip two months after a run for the town, and runs on', () => {
    const g = referenceIsland('rich')
    const night = islandNight(g.island)
    const pack = night.placed.find((p) => p.from === 'pack')!
    const before = (g.island.zones[pack.zone] as { pack: { n: number } }).pack.n
    const report = { ending: 'escape' as const, broken: [], dead: [{ home: pack.id, count: 2 }], fallen: [{ name: 'Ruiz', building: -1 }] }
    const town = islandMorningAfter(g.island, night, { ...report, way: 'town' })
    expect(town.morning).toEqual({ ending: 'town', stripOpens: g.island.month + ISLAND_NIGHT.townShutMonths, fallen: ['Ruiz'], lost: [{ zone: pack.zone, from: 'pack', species: pack.species, heads: 2 }] })
    expect((town.zones[pack.zone] as { pack: { n: number } }).pack.n).toBe(before - 2)
    const v = islandView(town)
    expect(v.morning).toMatchObject({ ending: 'town', stripShut: true })
    // The strip shut lands nobody: the beds stand empty for two months, and fill again after.
    let isl = town
    const filled: number[] = []
    for (let m = 0; m < 3; m++) { const e = endOf(isl); filled.push(e.month!.filled); isl = e.island }
    expect(filled[0]).toBe(0)
    expect(filled[1]).toBe(0)
    expect(filled[2]).toBeGreaterThan(0)
    expect(islandView(isl).morning!.stripShut).toBe(false)
    // The plane: mended, the strip open; the morning comes once.
    const plane = islandMorningAfter(g.island, night, { ...report, ending: 'contain' })
    expect(endOf(plane).month!.filled).toBeGreaterThan(0)
    expect(() => islandMorningAfter(plane, night, report)).toThrow()
  }, 60_000)
})
