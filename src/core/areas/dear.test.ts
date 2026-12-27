/** Whose place (R397): "Tumble fits nowhere here yet. With Bramble in a crate there would be room", of the child and its father; and an order's "Basil, just what they want" (day-5, D232, D233). */
import { describe, expect, it } from 'vitest'
import { OURS } from '../data/areas.ts'
import { DAY, done, landing, pairOn, settled, until } from '../testing/nursery.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { ownedOf, type Owned } from './bred.ts'
import { isHis, keepsPlace } from './dear.ts'
import { mayGo } from './orders.ts'
import { placeFor, type Found, type InHand } from './places.ts'
import { playIsle } from './play.ts'
import { areaOf, areaPriceM, type Isle, type Order } from './state.ts'
import { landingZoo } from './zoo.ts'

const child = (who: number | undefined): InHand => ({ part: { pen: 'diplodocus' }, ignore: -1, who, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'pen', species: 'diplodocus', corner, turn, fence: 'wire' } }) })
/** Whom a proposal would send off its place, by the pen; null for a house, a yard or nobody. */
const sentOff = (isle: Isle, area: Isle['areas'][number]['id'], f: Found): number | null => (f.makes && areaOf(isle, area)!.site.pens.some((p) => p.id === f.makes!.id) ? f.makes.id : null)

describe('a place for one that is grown', () => {
  it('is never that of a parent or of somebody he has made his own; and it is one somewhere else before anybody goes into a crate', () => {
    let elsewhere = 0, stock = 0
    // Each area filled up with runners first, so that nobody large has a place left.
    const full = (built: Isle, id: Isle['areas'][number]['id']): Isle => {
      let i: Isle = { ...built, cashM: 1e6 }
      for (let n = 0; n < 40; n++) {
        const f = placeFor(i, id, child(undefined))
        if (!f.best || f.best.way.fed === 0) return i
        const out = areaAct(i, { do: 'site', area: id, action: { type: 'pen', species: 'gallimimus', corner: f.best.corner, turn: f.best.turn, fence: 'wire' } })
        if (!out.ok) return i
        i = { ...out.isle, cashM: 1e6 }
      }
      return i
    }
    // A few islands, till there has been both: a full area with a place somewhere else, and one where somebody would go into a crate.
    const each = function* (): Generator<{ readonly isle: Isle; readonly id: Isle['areas'][number]['id'] }> {
      for (const seed of [3, 5, 7, 9]) {
        if (elsewhere && stock) return
        const { isle } = playIsle(seed, landingZoo(seed), 'sensible', 12, { breeds: 'goal' })
        for (const { id } of isle.areas.slice(0, 3)) yield { isle: full(isle, id), id }
      }
    }
    for (const { isle, id } of each()) {
      const area = areaOf(isle, id)!
      // As it is, and with every animal here named by him.
      const named: Isle = { ...isle, areas: isle.areas.map((a) => (a === area ? { ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, named: true as const })) } } : a)) }
      for (const i of [isle, named]) {
        const f = placeFor(i, area.id, child(undefined)), off = sentOff(i, area.id, f)
        if (off !== null) { stock++; expect(keepsPlace(i, areaOf(i, area.id)!, areaOf(i, area.id)!.site.pens.find((p) => p.id === off)!, undefined)).toBe(false) }
        if (f.elsewhere) { elsewhere++; expect(f.makes).toBeNull() }
        // Somebody goes into a crate only where no other area of his, nor one for sale, has a place.
        if (f.makes?.what === 'crate') for (const other of OURS.filter((o) => o !== area.id && (areaOf(i, o) || areaPriceM(i, o) !== null))) expect(areaOf(i, other) && placeFor(i, other, child(undefined)).best?.way.fed).not.toBe(1)
      }
      expect(sentOff(named, area.id, placeFor(named, area.id, child(undefined)))).toBeNull()
    }
    expect(elsewhere).toBeGreaterThan(0)
    expect(stock).toBeGreaterThan(0)
  }, 240_000)

  it('is not its parents\' though they have only the names they came with', () => {
    const born = until(settled(pairOn('triceratops', {}, {})), (i) => landing(i).brood!.young.length > 0), y = landing(born).brood!.young[0]!
    for (const p of landing(born).site.pens) { expect(keepsPlace(born, landing(born), p, undefined)).toBe(false); expect(keepsPlace(born, landing(born), p, y.who)).toBe(true) }
  })
})

describe('an order', () => {
  const any: Order = { key: 7, id: 'small', whom: 'any', wants: [['size', 'small']] }
  const small = { size: ['small', 'small'] } as const
  /** Two of no size and their young, grown and small by the laboratory's hand, with that letter on the board. */
  const isle = (): Isle => { const i = until(settled(pairOn('triceratops', {}, {})), (x) => (landing(x).brood!.young[0]?.days ?? 0) >= 3, 12 * DAY); return { ...i, areas: i.areas.map((a) => (a.brood ? { ...a, brood: { ...a.brood, young: a.brood.young.slice(0, 1).map((y) => ({ ...y, genes: small })) } } : a)), bred: { ...i.bred, orders: [any] } } }
  const goes = (i: Isle): string[] => mayGo(i, any).map((g) => g.who.at.kind)
  it('never names one he has named, painted, given a stone or drawn, and still names stock', () => {
    const i = isle(), y = landing(i).brood!.young[0]!, act = (a: AreaAct): Isle => done(i, a)
    expect(goes(i)).toEqual(['young'])
    expect(goes(act({ do: 'young', area: 'landing', key: y.key, to: { name: 'TUMBLE' } }))).toEqual([])
    expect(goes(act({ do: 'young', area: 'landing', key: y.key, to: { coat: 'moss' } }))).toEqual([])
    expect(goes({ ...i, bred: { ...i.bred, got: [{ want: { species: 'triceratops', name: 'Pip', genes: small }, who: y.who, day: 3 }] } })).toEqual([])
    // The name goes along into its crate.
    const crated = done(act({ do: 'young', area: 'landing', key: y.key, to: { name: 'TUMBLE' } }), { do: 'young', area: 'landing', key: y.key, to: 'crate' })
    expect(goes(crated)).toEqual([])
    expect(goes(done(i, { do: 'young', area: 'landing', key: y.key, to: 'crate' }))).toEqual(['crate'])
    // A stone of it anywhere.
    const who = ownedOf(i, 3).find((o): o is Owned => o.who === y.who)!
    expect(isHis(i, who)).toBe(false)
    expect(isHis({ ...i, areas: i.areas.map((a) => ({ ...a, site: { ...a.site, decor: [{ id: 1, kind: 'statue' as const, spot: 0, turn: 'south' as const, look: 0, ink: 0, day: 1, of: { pen: -1, species: y.species, name: y.name } }] } })) }, who)).toBe(true)
  })
  it('can be told no, and is off the board', () => {
    const i = isle(), out = areaAct(i, { do: 'noOrder', order: 7 })
    expect(out.ok && out.isle.bred.orders).toEqual([])
    expect(out.ok && out.isle.cashM).toBe(i.cashM)
    expect(areaAct(i, { do: 'noOrder', order: 8 }).ok).toBe(false)
  })
})
