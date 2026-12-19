/**
 * 07 step 11's rules (core sixteen, step 4): building on after the morning. The island's pens carry their stars and a
 * pen broken in the night draws nothing until it is mended; the morning takes the dead from their own pen; the player
 * builds on and the mammoths land on the Ice Age's zone (07's check: a scripted player does so).
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_ICE, ISLAND_MAMMOTHS, ISLAND_MEND } from '../data/island.ts'
import { referenceIsland } from '../testing/islands.ts'
import { playOnAfterTheMorning } from '../testing/islandPlayed.ts'
import { drawOf } from './guests.ts'
import { islandMorningAfter } from './morning.ts'
import { islandNight } from './night.ts'
import { ratingOf } from './rating.ts'
import type { Island, OurZone } from './state.ts'
import { islandClick, islandView } from './view.ts'

const quiet = { ending: 'contain' as const, broken: [] as number[], fallen: [] as { name: string; building: number }[] }
const endOf = (island: Island): Island => { const r = islandClick(island, { do: 'endMonth' }); if (!r.ok) throw new Error(r.refusal.code); return r.island }

describe("07 step 11: building on after the morning (core sixteen, step 4)", () => {
  it('a scripted player builds on after the morning, stakes the Ice Age to its seventh part, and the mammoths land and draw', () => {
    const g = referenceIsland('rich')
    expect(g.island.ice.asked).not.toBeNull()
    const morning = islandMorningAfter(g.island, islandNight(g.island), quiet)
    const { island, clicks } = playOnAfterTheMorning('follower', morning)
    expect(clicks.flat().length).toBeGreaterThan(0)
    expect(clicks.flat().some((a) => a.do !== 'stake' && a.do !== 'ice')).toBe(true)
    const ice = island.ice
    if (ice.asked === null) throw new Error('no Ice Age')
    expect(ice.parts).toBe(ISLAND_ICE.parts)
    expect(ice.landed).toBeGreaterThanOrEqual(ice.asked + ISLAND_MAMMOTHS.landMonths)
    const z = island.zones[ice.zone!]!
    expect(z.land).toBe('ours')
    // They draw as a pen: the zone's penned draw counts them.
    const bare = { ...island, ice: { ...ice, landed: null } }
    expect(drawOf(island, z as OurZone, 5).pens).toBeGreaterThan(drawOf(bare, z as OurZone, 5).pens)
    // The top bar: the letter still open (the Ice Age no longer its next), then, once it is decided, the town.
    let on = island
    for (let i = 0; i < 6 && islandView(on).letter; i++) {
      expect(islandView(on).bar).toMatchObject({ kind: 'letter', next: null })
      on = endOf(on)
    }
    expect(islandView(on).bar).toEqual({ kind: 'town', zone: on.town, priceM: on.zones[on.town]!.priceM })
    // The day is cut once: staking after the morning never cuts it again.
    expect(island.cut).toEqual(g.island.cut)
  }, 120_000)

  it('the top bar after the morning: the mammoths until they land', () => {
    const g = referenceIsland('rich')
    const morning = islandMorningAfter(g.island, islandNight(g.island), quiet)
    const ice = morning.ice
    if (ice.asked === null) throw new Error('no Ice Age')
    const v = islandView(morning)
    if (v.letter) expect(v.bar).toMatchObject({ kind: 'letter', next: 'ice' })
    else expect(v.bar).toEqual({ kind: 'mammoths', zone: ice.zone, parts: ice.parts, of: ISLAND_ICE.parts, landsAt: ice.asked + ISLAND_MAMMOTHS.landMonths })
  }, 60_000)

  it('a pen broken in the night draws nothing until it is mended a month on, and the dead come from their own pen', () => {
    const g = referenceIsland('rich')
    // Two raptor pens side by side in one zone: the second's dead are its own.
    const zi = g.island.zones.findIndex((z) => z.land === 'ours' && z.pens.some((p) => p.species === 'velociraptor'))
    expect(zi).toBeGreaterThanOrEqual(0)
    const z0 = g.island.zones[zi] as OurZone
    const rap = z0.pens.find((p) => p.species === 'velociraptor')!
    expect(rap.stars).toBeTypeOf('number')
    const island: Island = { ...g.island, zones: g.island.zones.map((z, i) => (i === zi ? { ...z0, pens: [...z0.pens, { ...rap, name: 'Twin' }] } : z)) }
    const night = islandNight(island)
    const twinAt = (island.zones[zi] as OurZone).pens.length - 1
    const twin = night.placed.find((p) => p.zone === zi && p.from === 'pen' && p.pen === twinAt)
    expect(twin).toBeDefined()
    const after = islandMorningAfter(island, night, { ...quiet, broken: [twin!.id], dead: [{ home: twin!.id, count: 2 }] })
    const pens = (after.zones[zi] as OurZone).pens
    expect(pens.find((p) => p.name === rap.name)!.heads).toBe(rap.heads)
    expect(pens[twinAt]).toMatchObject({ name: 'Twin', heads: rap.heads - 2, mendsAt: island.month + ISLAND_MEND.months })
    expect(after.morning!.lost).toContainEqual({ zone: zi, from: 'pen', species: 'velociraptor', heads: 2 })
    // Broken: the twin draws nothing this month; mended, it draws again.
    const zAfter = after.zones[zi] as OurZone
    const whole = { ...after, zones: after.zones.map((z, i) => (i === zi ? { ...zAfter, pens: zAfter.pens.map(({ mendsAt: _m, ...p }) => p) } : z)) }
    expect(drawOf(after, zAfter, ratingOf(after, zAfter)).pens).toBeLessThan(drawOf(whole, whole.zones[zi] as OurZone, ratingOf(after, zAfter)).pens)
    const next = endOf(after)
    const zNext = next.zones[zi] as OurZone
    const nextWhole: Island = { ...next, zones: next.zones.map((z, i) => (i === zi ? { ...zNext, pens: zNext.pens.map(({ mendsAt: _m, ...p }) => p) } : z)) }
    expect(drawOf(next, zNext, 5).pens).toBeCloseTo(drawOf(nextWhole, nextWhole.zones[zi] as OurZone, 5).pens)
    expect(islandView(after).zones[zi]!.pens[twinAt]).toMatchObject({ name: 'Twin', mendsAt: island.month + ISLAND_MEND.months })
  }, 120_000)
})
