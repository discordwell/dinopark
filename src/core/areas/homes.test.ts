/** What the nurse does by herself once she is told what he looks for (R393): the grown ones nobody has a use for go to good homes, and word comes from there; and a pair may rest (day-5, D254). */
import { describe, expect, it } from 'vitest'
import { HATCHERY, HOMES } from '../data/areas.ts'
import { DAY, done, pairOn, settled, stepped, until } from '../testing/nursery.ts'
import { broods } from './broods.ts'
import { restsNow, yardFull } from './hatchery.ts'
import { homesFor, spareIn } from './homes.ts'
import { NOTHING, coupleOf, type LooksFor } from './looksFor.ts'
import { areaOf, withArea, type Isle, type Young } from './state.ts'
import { readIsle } from './reading.ts'

const plain = (key: number, more: Partial<Young> = {}): Young => ({ key, who: 900 + key, species: 'triceratops', name: `Plain${key}`, genes: {}, parents: ['A', 'B'], days: HATCHERY.growDays + HOMES.afterDays, ...more } as Young)
const pair = settled(pairOn('triceratops', {}, {}))
const base = pair
const withYard = (young: readonly Young[], looks: Isle['bred']['looks']): Isle => {
  const a = base.areas.find((x) => x.brood)!, isle = withArea(base, { ...a, brood: { ...a.brood!, young: [...young], clutches: [] } })
  return { ...isle, bred: { ...isle.bred, want: null, orders: [], breeds: [], looks: looks ?? null } }
}
const yard = (isle: Isle): string[] => isle.areas.flatMap((a) => a.brood?.young ?? []).map((y) => y.name)

describe('the grown ones', () => {
  it('go when he has told her, a day after they are grown, for what a buyer pays; those he has named, painted or looks for stay', () => {
    const all = [plain(1), plain(2, { named: true }), plain(3, { coat: 'moss' }), plain(4, { genes: { size: ['small', 'small'] } }), plain(5, { days: HATCHERY.growDays })]
    const out = broods(withYard(all, { ...NOTHING, sizes: ['small'], homes: true })), home = out.happened.filter((h) => h.kind === 'home')
    expect(yard(out.isle)).toEqual(['Plain2', 'Plain3', 'Plain4', 'Plain5'])
    expect(home).toMatchObject([{ name: 'Plain1', species: 'triceratops' }])
    expect(out.paidM).toBeGreaterThan(0)
    expect(yard(broods(withYard(all, null)).isle)).toHaveLength(5)
    // day-6 and day-3b, 2026-12-27 (D322): "Find them good homes" was chosen by itself as soon as they asked her for less.
    expect(yard(broods(withYard(all, { ...NOTHING, sizes: ['small'] })).isle)).toHaveLength(5)
  })
  it('are heard of once each, some days later, never two at a time', () => {
    let isle = withYard([plain(1), plain(2)], { ...NOTHING, homes: true })
    const words: { day: number; name: string | null }[] = []
    for (let d = 0; d < 14; d++) for (let i = 0; i < HATCHERY.hours.length; i++) {
      const out = broods({ ...isle, day: base.day + d })
      isle = out.isle
      for (const h of out.happened) if (h.kind === 'word') { words.push({ day: d, name: h.name }); expect(h.to).toBeLessThan(h.name === null ? HOMES.eggs : homesFor(h.species)) }
    }
    expect(words.filter((w) => w.name !== null).map((w) => w.name)).toEqual(['Plain1', 'Plain2'])
    for (let i = 1; i < words.length; i++) expect(words[i]!.day - words[i - 1]!.day).toBeGreaterThanOrEqual(HOMES.wordDays)
  })
  it('are the same that he can sell with one click', () => {
    const isle = withYard([plain(1), plain(2, { named: true })], null), a = isle.areas.find((x) => x.brood)!
    expect(spareIn(isle, a).map((y) => y.name)).toEqual(['Plain1'])
  })
})

describe('a pair let rest', () => {
  it('lays nothing until he says otherwise, and goes on from where it was', () => {
    const isle = stepped(pair, 1), a = readIsle(isle).areas.find((x) => x.brood?.pairs.length)!, [p, q] = a.brood!.pairs[0]!.pens.map((id) => areaOf(isle, a.area.id)!.site.pens.find((x) => x.id === id)!.who!)
    const who = coupleOf(p!, q!), rests = done(isle, { do: 'rest', who, on: true })
    expect(readIsle(rests).areas.find((x) => x.area.id === a.area.id)!.brood!.pairs[0]).toMatchObject({ why: 'rests', lays: false })
    const later = stepped(rests, 6 * DAY)
    expect(later.areas.flatMap((x) => x.brood?.clutches ?? []).length).toBe(isle.areas.flatMap((x) => x.brood?.clutches ?? []).length)
    const awake = done(later, { do: 'rest', who, on: false })
    expect(until(awake, (i) => i.bred.clutches > later.bred.clutches, 4 * DAY).bred.clutches).toBeGreaterThan(later.bred.clutches)
    // It is no loss to anybody: the two draw as many as they did.
    const guests = (i: Isle): number => readIsle(i).areas.find((x) => x.area.id === a.area.id)!.pens.reduce((n, x) => n + x.guests, 0)
    expect(guests(rests)).toBeCloseTo(guests(isle), 6)
  })
})

/**
 * day-7, D377: "the eggs begin to come round like a bus: two clutches every two days"; "a coop fills up with animals I have names for and no time for". The yard holds three. What nobody
 * waits for comes no more while it is full, and at once when it is not; whoever wants them has them.
 */
describe('a full yard', () => {
  const eggsIn = (i: Isle): number => i.bred.clutches
  const full = (looks: LooksFor | null, want: Isle['bred']['want'] = null): Isle => {
    const isle = stepped(withYard([plain(1, { days: 0 }), plain(2, { days: 0 }), plain(3, { days: 0 })], looks), 1)
    return { ...isle, bred: { ...isle.bred, want } }
  }
  const area = (i: Isle) => readIsle(i).areas.find((x) => x.brood?.pairs.length)!
  const two = (i: Isle): readonly [number, number] => { const a = area(i), [p, q] = a.brood!.pairs[0]!.pens.map((id) => a.area.site.pens.find((x) => x.id === id)!.who!); return coupleOf(p!, q!) }
  it('lets the parents rest by themselves; as soon as somebody leaves it they lay', () => {
    const isle = full(null), a = area(isle)
    expect(yardFull(a.area)).toBe(true)
    expect(restsNow(isle.bred, a.area, a.brood!.pairs[0]!)).toBe(true)
    const later = stepped(isle, 5 * DAY)
    expect(eggsIn(later)).toBe(eggsIn(isle))
    expect(later.areas.flatMap((x) => x.brood?.clutches ?? []).length).toBeLessThanOrEqual(isle.areas.flatMap((x) => x.brood?.clutches ?? []).length)
    const left: Isle = { ...later, areas: later.areas.map((x) => (x.brood ? { ...x, brood: { ...x.brood, young: x.brood.young.slice(1) } } : x)) }
    expect(eggsIn(stepped(left, 2))).toBe(eggsIn(isle) + 1)
  })
  it('stops nobody he waits for: the kind he drew, a pair he asked to see all of, two he told to lay', () => {
    const plainly = full(null), a = area(plainly), species = a.brood!.pairs[0]!.species, rests = (i: Isle): boolean => { const x = area(i); return restsNow(i.bred, x.area, x.brood!.pairs[0]!) }
    expect(rests(full(null, { species, name: 'Heather', genes: {} }))).toBe(false)
    expect(rests(full({ ...NOTHING, pairs: [two(plainly)] }))).toBe(false)
    expect(rests(full(NOTHING))).toBe(true)
    const told = done(plainly, { do: 'rest', who: two(plainly), on: false })
    expect(rests(told)).toBe(false)
    expect(until(told, (i) => eggsIn(i) > eggsIn(told), 4 * DAY).bred.clutches).toBeGreaterThan(eggsIn(told))
    // And he may let them rest again with one more press.
    expect(area(done(told, { do: 'rest', who: two(plainly), on: true })).brood!.pairs[0]!.why).toBe('rests')
  })
})
