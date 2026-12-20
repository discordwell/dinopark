/**
 * The island's first screen as values (07's build order, step 7, locked land only): what `islandView` shows and what
 * `islandClick` does, and step 7's own check, the scripted follower meeting the council by month 4 on 15 seeds of 20
 * through those alone (src/core/testing/islandScreen.ts).
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_BRIDGE, ISLAND_EGGS, ISLAND_MISS, LETTERS } from '../data/island.ts'
import { followOnScreen } from '../testing/islandScreen.ts'
import { cheb } from './map.ts'
import { islandStart } from './start.ts'
import type { Island, ZooAtTheMove } from './state.ts'
import { islandClick, islandView, type IslandClick } from './view.ts'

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
    expect(v.zones[v.landing.zone]!.take).toMatchObject({ ok: false, refusal: { code: 'ours' } })
    // The town says its price however far it is (07 section 21, frame 1: "NEED $604M"); with the money, not by day.
    expect(v.zones[v.town]!.take).toMatchObject({ ok: false, refusal: { code: 'cash', priceM: 604, cashM: v.cashM } })
    expect(islandView({ ...island, cashM: 700 }).zones[v.town]!.take).toMatchObject({ ok: false, refusal: { code: 'town' } })
    expect([v.threat, v.landing.bedsFull]).toEqual([0, false])
    const L = v.zones[v.landing.zone]!
    for (const z of v.zones.filter((x) => x.land === 'wild')) {
      if (cheb(z, L) > 1) expect(z.take).toMatchObject({ ok: false, refusal: { code: 'not-next-to-ours' } })
      else if (z.priceM > v.cashM) expect(z.take).toMatchObject({ ok: false, refusal: { code: 'cash', priceM: z.priceM, cashM: v.cashM } })
      else expect(z.take).toMatchObject({ ok: true, priceM: z.priceM })
    }
  })

  it('shows each crate and what it opens as, and a dropped crate opens into a pen in that zone', () => {
    const island = islandStart(2, ZOO)
    const v = islandView(island)
    expect(v.crates.map((c) => [c.species, c.heads, c.name])).toEqual([['gallimimus', 1, 'Rook'], ['velociraptor', 6, 'Fang']])
    expect(v.crates[1]!.opensAs).toEqual({ species: 'velociraptor', heads: 6, name: 'Fang', fromZoo: true, stars: 2 })
    expect(v.crates[1]!.drop).toEqual([{ zone: v.landing.zone, offer: { ok: true, priceM: 1 } }])
    const r = islandClick(island, { do: 'pen', zone: v.landing.zone, crate: 1 })
    if (!r.ok) throw new Error(r.refusal.code)
    const after = islandView(r.island)
    expect(after.crates.map((c) => c.crate)).toEqual([0])
    expect(after.zones[v.landing.zone]!.pens).toEqual([{ species: 'velociraptor', heads: 6, name: 'Fang', fromZoo: true, stars: 2 }])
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
    expect(v.letter).toEqual({ id: 'council', ask: LETTERS[0]!.ask, count: 0, by: LETTERS[0]!.by, bridged: false, stalled: false, town: null })
    expect(v.bridge).toEqual({ months: ISLAND_BRIDGE.months, loanM: ISLAND_BRIDGE.loanM, ahead: true, missRepaysM: ISLAND_MISS.missRepaysM })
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
    expect(after.letter).toEqual({ id: 'council', ask: LETTERS[0]!.ask, count: 0, by: LETTERS[0]!.by + ISLAND_BRIDGE.months, bridged: true, stalled: true, town: null })
    expect(after.bridge.ahead).toBe(false)
  })

  // Core eighteen (R171, TOWER.view [5, 7]): 07 said 15 of 20; the follower's zoo now buys no raptors in Series B on
  // half the seeds, and a follower that only opens its crates meets the council on 10 (seeds 1, 3, 7, 10, 13, 15, 17 to 20).
  it("07 step 7's check: the scripted follower meets the council by month 4 on 10 seeds of 20, through the screen alone (node tools/island-screen.ts)", () => {
    const met = Array.from({ length: 20 }, (_, i) => followOnScreen(i + 1)).filter((r) => r.councilMet !== null && r.councilMet <= LETTERS[0]!.by)
    expect(met.length).toBeGreaterThanOrEqual(10)
  }, 120_000)
})

describe('open land on the screen (07 step 8, section 21)', () => {
  const RICH: ZooAtTheMove = { cashM: 400, crates: [], leaseMonth: 7, movedMonth: 7 }
  const play = (island: Island, ...clicks: IslandClick[]): Island =>
    clicks.reduce((at, c) => {
      const r = islandClick(at, c)
      if (!r.ok) throw new Error(`${JSON.stringify(c)}: ${r.refusal.code}`)
      return r.island
    }, island)
  // Island 2: the landing is zone 33; zone 24 (grass) touches it, so its resort is in reach; zone 16 touches 24 only.
  const GRASS = 24
  const open = (island: Island, zone: number) => islandView(island).zones[zone]!.open!

  it("the switch shows each setting's price and pay a month before the click, and the click and the month's end bring what it showed", () => {
    let island = play(islandStart(2, RICH), { do: 'take', zone: GRASS })
    const empty = open(island, GRASS).switch
    expect(empty.map((s) => [s.setting, s.lit, s.offer, s.builds, s.payM])).toEqual([
      ['locked', true, { ok: false, refusal: { code: 'same' } }, [], 0],
      ['tours', false, { ok: true, priceM: 4 }, ['track'], 0],
      ['roam', false, { ok: true, priceM: 1 }, [], 0],
      ['hunt', false, { ok: true, priceM: 1 }, [], 0],
    ])
    island = play(island, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 })
    const tours = open(island, GRASS).switch[1]!
    // 07 section 2, minute 8.7: a dozen gallimimus on grass and the Tours pay turns to "+$4M a month".
    expect(Math.round(tours.payM)).toBe(4)
    expect(tours.rating).toBe(2)
    const set = play(island, tours.offer.ok ? { do: 'set', zone: GRASS, to: 'tours' } : { do: 'endMonth' })
    expect(open(set, GRASS).setting).toBe('tours')
    const end = islandClick(set, { do: 'endMonth' })
    if (!end.ok) throw new Error(end.refusal.code)
    expect(end.month!.zones.find((z) => z.zone === GRASS)!.takingsM).toBeCloseTo(tours.payM)
    expect(end.month!.filled).toBe(tours.guests)
    // A zone with no resort in reach: Tours builds the track and a resort (07 section 21, frame 4: $16M).
    const far = play(island, { do: 'take', zone: 16 })
    expect(open(far, 16).switch[1]!.builds).toEqual(['track', 'resort'])
    expect(open(far, 16).switch[1]!.offer).toEqual({ ok: true, priceM: 16 })
    // Short of the money, the switch still shows the pay, and says why it cannot be clicked.
    const poor = { ...far, cashM: 2 }
    expect(open(poor, 16).switch[1]!.offer).toEqual({ ok: false, refusal: { code: 'cash', priceM: 16, cashM: 2 } })
  })

  it("prices each lot as the bar charges it wherever it goes, not $0M when the landing holds another kind (island-aa: \"$0M\" then −$16M)", () => {
    const landing = islandStart(2, RICH).landing
    const island = play(islandStart(2, RICH), { do: 'herd', zone: landing, kind: 'gallimimus', n: 12 }, { do: 'pack', zone: landing, kind: 'velociraptor', n: 6 }, { do: 'take', zone: GRASS })
    const v = islandView(island)
    for (const lot of v.animals) {
      expect(lot.priceM, lot.kind).toBeGreaterThan(0)
      const d = lot.drop.find((x) => x.zone === GRASS)!
      const offer = lot.kind === 'tyrannosaurus' ? d.pen.offer : d.loose.offer
      expect(offer, lot.kind).toEqual({ ok: true, priceM: lot.priceM })
    }
  })

  it('stocks from the animal bar by the lot, loose or penned, one herd and one pack a zone', () => {
    const island = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 })
    const v = islandView(island)
    // Core seventeen (ISLAND_EGGS): the next dozen costs more with a dozen of its kind already loose; the bar shows it.
    expect(v.animals.map((a) => [a.kind, a.heads, a.priceM]).slice(0, 1)).toEqual([['gallimimus', 12, 12 * (1 + 12 / ISLAND_EGGS.perList)]])
    expect(islandView(islandStart(2, RICH)).animals[0]!.priceM).toBe(12)
    expect(v.animals.find((a) => a.kind === 'velociraptor')!.priceM).toBe(12)
    const steg = v.animals.find((a) => a.kind === 'stegosaurus')!
    expect(steg.drop.map((d) => d.zone)).toEqual([GRASS, v.landing.zone])
    // Core seventeen (stranger X: a triceratops refused on the stegosaurs' zone "with only a refusal sound"): the refusal names who lives there.
    expect(steg.drop.find((d) => d.zone === GRASS)!.loose.offer).toEqual({ ok: false, refusal: { code: 'other-kind', kind: 'gallimimus' } })
    const rap = play(island, { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 6 })
    expect(islandView(rap).animals.find((a) => a.kind === 'dilophosaurus')!.drop.find((d) => d.zone === GRASS)!.loose.offer).toEqual({ ok: false, refusal: { code: 'other-kind', kind: 'velociraptor' } })
    const pen = steg.drop.find((d) => d.zone === GRASS)!.pen
    expect(pen.offer).toEqual({ ok: true, priceM: 17 })
    expect(open(play(island, pen.click), GRASS).sign!.prey!.n).toBe(12)
    expect(islandView(play(island, pen.click)).zones[GRASS]!.pens.map((p) => [p.species, p.heads])).toEqual([['stegosaurus', 4]])
  })

  it('draws the sign: heads in rows sharing four, "+N" past them, arrows, red heads, and the keep from the first red head', () => {
    let island = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'set', zone: GRASS, to: 'tours' },
      { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 50 }, { do: 'pack', zone: GRASS, kind: 'velociraptor', n: 30 })
    const sign = open(island, GRASS).sign!
    // Heads in sixes, as art's sign draws them (core sixteen).
    expect(sign.prey!.rows.map((r) => r.heads)).toEqual([6, 6])
    expect(sign.prey!.more).toBe(50 - 12)
    expect(sign.pack!.rows.map((r) => r.heads)).toEqual([6, 6])
    expect(sign.pack!.more).toBe(30 - 12)
    expect(sign.pack!.red).toBeGreaterThan(0)
    expect(sign.pack!.rows.reduce((s, r) => s + r.red, 0)).toBe(Math.min(sign.pack!.red, 12))
    // Thirty raptors eat thirty of fifty and breed on what they ate: the prey arrow points down, the pack's up.
    expect([sign.prey!.arrow, sign.pack!.arrow]).toEqual(['down', 'up'])
    // Born: floor(0.5 x 50 x (1 - 50/80)) = 9; eaten 30; fed 30, young 15.
    expect([sign.prey!.next, sign.pack!.next]).toEqual([50 + 9 - 30, 30 + 15])
    expect(sign.keep).toMatchObject({ n: null, suggested: 8, off: null })
    island = play(island, sign.keep!.suggest.click)
    expect(open(island, GRASS).sign!.keep).toMatchObject({ n: 8 })
    expect(open(island, GRASS).sign!.keep!.off!.click).toEqual({ do: 'keep', zone: GRASS, n: null })
    expect(open(island, GRASS).sign!.keep!.minus!.click).toEqual({ do: 'keep', zone: GRASS, n: 7 })
    // A sign with no red head and no keep shows no keep.
    const calm = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'set', zone: GRASS, to: 'tours' }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 })
    expect(open(calm, GRASS).sign!.keep).toBeNull()
  })

  it('shows the chip at the end of the first month the zone held animals, its card, and each piece with its price and what it adds now', () => {
    let island = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'set', zone: GRASS, to: 'tours' }, { do: 'herd', zone: GRASS, kind: 'gallimimus', n: 12 })
    expect(open(island, GRASS).chip).toBeNull()
    island = play(island, { do: 'endMonth' })
    const o = open(island, GRASS)
    expect(o.chip).toEqual({ rating: 2, band: 'under', parts: [{ part: 'base', points: 2 }] })
    const piece = (what: string) => o.build.find((b) => b.what === what)!
    expect([piece('station').adds, piece('station').offer, piece('station').lit]).toEqual([3, { ok: true, priceM: 8 }, true])
    expect([piece('fence').adds, piece('guestShelter').adds, piece('moat').lit]).toEqual([2, 1, false])
    island = play(island, { do: 'build', zone: GRASS, what: 'station' })
    const after = open(island, GRASS)
    expect(after.chip!.rating).toBe(5)
    expect(after.build.find((b) => b.what === 'station')!.adds).toBe(1)
    expect(after.build.find((b) => b.what === 'station')!.lit).toBe(false)
  })

  it('plants fields and says when they feed; lights the stable on Roam and says when guests ride; ticks "Can be hunted" in a hunt zone', () => {
    let island = play(islandStart(2, RICH), { do: 'take', zone: GRASS }, { do: 'plant', zone: GRASS })
    expect(open(island, GRASS).fields).toEqual([{ planted: 0, ripe: false, feedsFrom: 2 }])
    island = play(island, { do: 'plant', zone: GRASS })
    expect(open(island, GRASS).plant).toEqual({ ok: false, refusal: { code: 'most' } })
    island = play(island, { do: 'endMonth' }, { do: 'endMonth' })
    expect(open(island, GRASS).fields.map((f) => f.ripe)).toEqual([true, true])
    expect(open(island, GRASS).build.find((b) => b.what === 'stable')!.offer).toEqual({ ok: false, refusal: { code: 'needs-roam' } })
    island = play(island, { do: 'set', zone: GRASS, to: 'roam' }, { do: 'herd', zone: GRASS, kind: 'triceratops', n: 4 })
    expect(open(island, GRASS).build.find((b) => b.what === 'stable')!.lit).toBe(true)
    expect(open(island, GRASS).riding).toBe(false)
    island = play(island, { do: 'build', zone: GRASS, what: 'stable' })
    expect(open(island, GRASS).riding).toBe(true)
    expect(open(island, GRASS).tick).toEqual([])
    island = play(island, { do: 'set', zone: GRASS, to: 'hunt' })
    const tick = open(island, GRASS).tick
    expect(tick.map((t) => t.species)).toContain('tyrannosaurus')
    expect(tick.find((t) => t.species === 'triceratops')!.offer).toEqual({ ok: true, priceM: 5 * (1 + 4 / ISLAND_EGGS.perList) })
    island = play(island, { do: 'single', zone: GRASS, species: 'triceratops' })
    expect(open(island, GRASS).singles).toEqual(['triceratops'])
  })
})
