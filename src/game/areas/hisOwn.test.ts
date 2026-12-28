/**
 * The animal he drew himself comes into the world and is seen to (R392). day-4 waited twelve days for KEVZILLA: it hatched at the fast speed as "Speckle", and "The yard is full"
 * stood over the line that said so before he had stopped the clock (D218).
 */
import { describe, expect, it } from 'vitest'
import { areaOf, type Happened, type Isle, type Want } from '../../core/areas/state.ts'
import type { Genes } from '../../core/data/genes.ts'
import { DAY, clutches, done, landing, pairOn, settled, stepped, until } from '../../core/testing/nursery.ts'
import { createOwnMoment, hisOwnIn, stillThere, type HisOwn } from './hisOwn.ts'
import { createLastSet } from './lastSet.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { youngCard } from './broodUi.ts'
import { givesAway, isMuchGiven } from './gives.ts'

const SPOTTED: Genes = { size: ['small', 'small'], marking: ['spots', 'spots'] }
const want: Want = { species: 'triceratops', name: 'KEVZILLA', genes: SPOTTED }
/** Every one of his moments in so many steps, each with the event it came with. */
function played(isle: Isle, steps: number): { readonly isle: Isle; readonly own: readonly (HisOwn & { readonly at: Happened['kind'] })[]; readonly hatched: number; readonly grown: number } {
  const own: (HisOwn & { at: Happened['kind'] })[] = []
  let hatched = 0, grown = 0
  isle = stepped(isle, steps, (h, now) => {
    if (h.kind === 'hatched') hatched++
    if (h.kind === 'grown') grown++
    const m = hisOwnIn(h, now)
    if (m) own.push({ ...m, at: h.kind })
  })
  return { isle, own, hatched, grown }
}

describe('the animal he drew', () => {
  it('has its moments, the egg, the hatching and the day it is grown, and no other young one has any', () => {
    // Every egg of these two is as he drew it, so the second and the third are brothers of the one that was.
    const { own, hatched, grown } = played(done(settled(pairOn('triceratops', SPOTTED, SPOTTED)), { do: 'want', want }), 8 * DAY)
    expect(own.map((m) => `${m.at} ${m.kind}`)).toEqual(['laid egg', 'got hatched', 'grown grown'])
    expect(hatched).toBeGreaterThan(1)
    expect(grown).toBeGreaterThan(1)
    const [, out, big] = own
    expect(out!.kind === 'hatched' && big!.kind === 'grown' && out!.key === big!.key).toBe(true)
  })

  it('gives none to an animal like any other, whoever is drawn', () => {
    const { own, hatched } = played(done(settled(pairOn('triceratops', {}, {})), { do: 'want', want }), 6 * DAY)
    expect(hatched).toBeGreaterThan(0)
    expect(own).toEqual([])
  })

  it('is born with the name he gave it on paper, unless somebody here wears that', () => {
    const born = until(done(settled(pairOn('triceratops', SPOTTED, SPOTTED)), { do: 'want', want }), (i) => i.bred.got.length > 0)
    expect(landing(born).brood!.young[0]!.name).toBe('KEVZILLA')
    const worn = until(done(settled(pairOn('triceratops', SPOTTED, SPOTTED)), { do: 'want', want: { ...want, name: 'ADA' } }), (i) => i.bred.got.length > 0)
    expect(landing(worn).brood!.young[0]!.name.toLowerCase()).not.toBe('ada')
  })

  it('leads nowhere once the egg is chosen or the young one has gone', () => {
    const laid = until(done(settled(pairOn('triceratops', SPOTTED, SPOTTED)), { do: 'want', want }), (i) => clutches(i).length > 0), c = clutches(laid)[0]!
    const egg = hisOwnIn({ kind: 'laid', area: 'landing', key: c.key, species: 'triceratops', parents: c.parents }, laid)!
    expect(stillThere(egg, laid)).toBe(true)
    expect(stillThere(egg, done(laid, { do: 'egg', area: 'landing', clutch: c.key, egg: 0 }))).toBe(false)
    const grown = until(laid, (i) => (areaOf(i, 'landing')!.brood!.young[0]?.days ?? 0) >= 3), y = landing(grown).brood!.young[0]!
    const m = hisOwnIn({ kind: 'grown', area: 'landing', key: y.key, name: y.name, species: y.species }, grown)!
    expect(stillThere(m, grown)).toBe(true)
    expect(stillThere(m, done(grown, { do: 'young', area: 'landing', key: y.key, to: 'crate' }))).toBe(false)
  })
})

describe('the card of a young one', () => {
  const card = (isle: Isle, his: boolean): string => { const y = landing(isle).brood!.young[0]!; return youngCard(readIsle(isle).areas.find((a) => a.area.id === 'landing')!, y.key, '', null, '', '', his) }
  // day-5, D231: "And beneath the baby: 'Sell +$5.0M': WINCE, the worst place for that button."
  it('has no price under one that is small, and under a grown one that he drew it stands last, by itself', () => {
    const born = until(settled(pairOn('triceratops', {}, {})), (i) => landing(i).brood!.young.length > 0)
    for (let days = 0; days < 3 * DAY - 1; days++) expect(card(stepped(born, days), false)).not.toMatch(/Sell|\$/)
    const grown = until(born, (i) => landing(i).brood!.young[0]!.days >= 3)
    expect(card(grown, false)).toMatch(/Move to a pen.*Sell \+\$/)
    expect(card(grown, true)).toMatch(/Move to a pen<\/button><\/div><div[^>]*><button data-a="sellYoung"/)
  })
  it('and the one he drew is never sold at one press, whatever is in the purse', () => {
    const grown = until(done(settled(pairOn('triceratops', SPOTTED, SPOTTED)), { do: 'want', want }), (i) => (landing(i).brood!.young[0]?.days ?? 0) >= 3)
    const sell = { do: 'young', area: 'landing', key: landing(grown).brood!.young[0]!.key, to: 'sell' } as const, asks = (isle: Isle): boolean => isMuchGiven(givesAway(isle, sell), 1e5)
    expect(asks(grown)).toBe(true)
    expect(asks({ ...grown, bred: { ...grown.bred, got: [] } })).toBe(false)
  })
})

describe('its moment', () => {
  const m: HisOwn = { kind: 'egg', area: 'landing', clutch: 1, of: ['Ada', 'Bea'] }
  it('has nobody else speak till he has answered, and a breath after he has gone there', () => {
    const own = createOwnMoment()
    expect(own.hushes(10)).toBe(false)
    own.comes(m, 10)
    expect(own.hushes(500)).toBe(true)
    own.over(500)
    expect(own.up()).toBeNull()
    expect([own.hushes(503), own.hushes(508)]).toEqual([true, false])
    // As long as he goes along with it they stay so, but not for ever.
    for (let t = 505; t < 530; t++) own.with(t)
    expect([own.hushes(529.5), own.hushes(531)]).toEqual([true, false])
    own.with(545)
    expect(own.hushes(545.5)).toBe(false)
    // Put aside, everybody goes on at once.
    own.comes(m, 600)
    own.over(601, false)
    expect(own.hushes(601)).toBe(false)
  })
  it('keeps the fences quiet for a while and not for as long as he leaves it standing', () => {
    const own = createOwnMoment()
    own.comes(m, 0)
    expect([own.keepsPeace(20), own.keepsPeace(100)]).toEqual([true, false])
  })
})

describe('what R turns with nothing in the hand', () => {
  // day-3, D168: three times Olive was turned by one who believed something else in the hand.
  it('is the thing just set down, until he has turned to something else', () => {
    for (const to of ['tool', 'tab', 'area', { card: 8 }] as const) {
      const last = createLastSet()
      expect(last.atIt()).toBe(false)
      last.set(7)
      last.to({ card: 7 })
      expect(last.atIt()).toBe(true)
      last.to(to)
      expect(last.atIt()).toBe(false)
    }
  })
})
