/** Who has a name keeps it, wherever it runs (R425; day-7, 2026-12-27: five of his let loose were "3 of 6 it feeds. Sell 1" a day later). */
import { describe, expect, it } from 'vitest'
import { cellOf } from '../frontback/park.ts'
import { spotAt } from '../frontback/pieces.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { done, flat } from '../testing/nursery.ts'
import { areaAct, landIsle, type AreaAct } from './acts.ts'
import { ownedOf } from './bred.ts'
import { carersMet } from './carers.ts'
import { guns, herds } from './day.ts'
import { namesWorn } from './names.ts'
import { livesAt } from './ownDay.ts'
import { missingOf, seenSo } from './parties.ts'
import { rangeLand, rangeNight } from './range.ts'
import { readIsle } from './reading.ts'
import { guestsIn, headsOn, looseIn, namelessIn } from './roamers.ts'
import { startIsle } from './run.ts'
import { groundOf } from './site.ts'
import { areaOf, type Crate, type Isle, type Range } from './state.ts'

/** An island on open ground with a range fenced on the landing, and these three off the plane. */
function landed(to = cellOf(17, 13)): Isle {
  const isle = flat({ ...landIsle(4, { cashM: 0, crates: [
    { species: 'gallimimus', name: 'Robin', carer: 1, care: { named: 1, painted: 0, moved: 0, looked: 6, tower: 0 }, look: { fence: 4, ground: 5, plants: 2, sign: 0 }, casts: [2] },
    { species: 'gallimimus', name: 'Basil', coat: 'ash', carer: 3, had: [{ what: 'posters', when: 'Month 8', at: 400, on: 'zoo' }] },
    { species: 'gallimimus', name: 'Tumble' },
  ] }), cashM: 900 })
  // One whose fence was paid for on the island, and crated up there.
  return done({ ...isle, crates: isle.crates.map((c) => (c.name === 'Basil' ? { ...c, fence: 'electric' as const } : c)) }, { do: 'range', area: 'landing', range: null, from: cellOf(8, 6), to })
}
const range = (i: Isle): Range => areaOf(i, 'landing')!.ranges[0]!, crateOf = (i: Isle, name: string) => i.crates.find((c) => c.name === name)!
const out = (i: Isle, name: string): Isle => done(i, { do: 'found', area: 'landing', range: range(i).id, crate: crateOf(i, name).key })
const loose = (i: Isle, name: string) => looseIn(areaOf(i, 'landing')!).find((l) => l.who.name === name)!.who
const act = (i: Isle, a: AreaAct) => { const o = areaAct(i, a); if (!o.ok) throw new Error(o.refusal.code); return o }

describe('one let loose on a range', () => {
  const isle = landed(), free = out(out(isle, 'Robin'), 'Basil'), basil = loose(free, 'Basil')

  it('is there as itself, one head of the herd that takes after it', () => {
    expect(range(free).prey).toEqual({ kind: 'gallimimus', n: 2 })
    // A field has its own fence: what was paid for round its pen comes back, and nobody knew what had become of it (2026-12-29).
    const { key, fence: _fence, ...was } = crateOf(isle, 'Basil')
    expect(basil).toEqual({ ...was, strong: true, id: basil.id })
    expect(act(isle, { do: 'found', area: 'landing', range: range(isle).id, crate: key }).priceM).toBe(-1)
    expect(range(free).founders).toEqual([crateOf(isle, 'Robin').genes, crateOf(isle, 'Basil').genes])
    expect(ownedOf(free, 3).find((o) => o.name === 'Robin')).toMatchObject({ who: 1, at: { kind: 'range', area: 'landing', pen: loose(free, 'Robin').id } })
    // Robin's statue came in its crate, and waits in the Garden here.
    expect(areaOf(free, 'landing')!.site.crated).toMatchObject([{ kind: 'statue', look: 2, came: true, of: { name: 'Robin', species: 'gallimimus' } }])
    const stood = done(free, { do: 'site', area: 'landing', action: { type: 'decor', take: [], put: [{ kind: 'statue', spot: spotAt(4, 4), turn: 'south', look: 2, ink: 0, crate: areaOf(free, 'landing')!.site.crated![0]!.id }] } })
    expect(areaOf(stood, 'landing')!.site.decor).toMatchObject([{ kind: 'statue', of: { name: 'Robin' } }])
    // Nobody else is given its name, and nobody mourns it.
    expect(namesWorn(free).has('Robin')).toBe(true)
    expect(livesAt(free, { area: 'landing', pen: basil.id })?.name).toBe('Basil')
  })

  it('is named, painted and given to another keeper as one in a pen is', () => {
    const site = (i: Isle, action: Extract<AreaAct, { do: 'site' }>['action']): Isle => done(i, { do: 'site', area: 'landing', action })
    const now = site(site(site(free, { type: 'rename', id: basil.id, name: 'Olga' }), { type: 'paint', id: basil.id, coat: 'moss' }), { type: 'carer', id: basil.id, who: 5 })
    expect(loose(now, 'Olga')).toMatchObject({ coat: 'moss', carer: 5, care: { named: 1, painted: 1 } })
    expect(now.bred.kin.find((k) => k.who === basil.who)!.name).toBe('Olga')
    expect(areaOf(now, 'landing')!.site.pens).toEqual([])
    expect(areaAct(free, { do: 'site', area: 'landing', action: { type: 'sell', id: basil.id } }).ok).toBe(false)
    // Whoever has nobody yet gets somebody at nightfall.
    const three = carersMet(out(free, 'Tumble'))
    expect(loose(three, 'Tumble').carer).toBeTypeOf('number')
    expect(loose(three, 'Robin').carer).toBe(1)
  })

  it('is fetched home as it went, for nothing, and goes into a pen from there', () => {
    const home = act(free, { do: 'fetchHome', area: 'landing', id: basil.id }), { key: _a, ...back } = crateOf(home.isle, 'Basil'), { id: _b, ...was } = basil
    expect(home.priceM).toBe(0)
    expect(back).toEqual(was)
    expect(range(home.isle).prey!.n).toBe(1)
    const penned = done(home.isle, { do: 'uncrate', area: 'landing', crate: crateOf(home.isle, 'Basil').key, corner: cellOf(20, 8), turn: 'south' })
    expect(areaOf(penned, 'landing')!.site.pens[0]).toMatchObject({ name: 'Basil', coat: 'ash', fence: 'wire', carer: 3 })
    // The last of them gone, there is no herd to take after anybody.
    const none = act(home.isle, { do: 'fetchHome', area: 'landing', id: loose(home.isle, 'Robin').id }).isle
    expect(range(none).prey).toBeNull()
    expect(range(none).founders).toBeUndefined()
  })

  it('is never sold with the herd, and has its crate when the range is taken down', () => {
    expect(areaAct(free, { do: 'clear', area: 'landing', range: range(free).id, what: 'prey' }).ok).toBe(false)
    const herd = done(free, { do: 'lot', area: 'landing', range: range(free).id, kind: 'gallimimus' }), others = range(herd).prey!.n - 2
    expect(namelessIn(range(herd), 'prey')).toBe(others)
    const sold = act(herd, { do: 'clear', area: 'landing', range: range(herd).id, what: 'prey' })
    expect(range(sold.isle).prey!.n).toBe(2)
    expect(looseIn(areaOf(sold.isle, 'landing')!).map((l) => l.who.name)).toEqual(['Robin', 'Basil'])
    const down = act(herd, { do: 'openUp', area: 'landing', range: range(herd).id })
    expect(down.priceM).toBe(sold.priceM)
    expect(down.isle.crates.map((c) => c.name).sort()).toEqual(['Basil', 'Robin', 'Tumble'])
    expect(act(free, { do: 'openUp', area: 'landing', range: range(free).id }).priceM).toBeCloseTo(0)
  })

  it('does not starve and is not eaten, however little there is and whoever else is there', () => {
    // Three on ground for hardly one, and then with raptors among them for a week.
    let i = landed(cellOf(11, 8))
    for (const name of ['Robin', 'Basil', 'Tumble']) i = out(i, name)
    i = done(i, { do: 'lot', area: 'landing', range: range(i).id, kind: 'gallimimus' })
    i = done(i, { do: 'lot', area: 'landing', range: range(i).id, kind: 'velociraptor' })
    for (let n = 0; n < 7; n++) {
      i = herds(i).isle
      expect(range(i).prey!.n).toBeGreaterThanOrEqual(3)
      expect(looseIn(areaOf(i, 'landing')!)).toHaveLength(3)
    }
    expect(range(i).prey!.n).toBe(3)
    expect(rangeNight(range(i), rangeLand(areaOf(i, 'landing')!, groundOf(areaOf(i, 'landing')!, range(i).id)!.cells)).eaten).toBe(0)
  })

  it('is itself to whoever looks out of a resort, and to a letter that asks for it', () => {
    const two = { who: [1, 2], how: 'window' } as const, rail = { who: [1, 2], how: 'rail' } as const
    expect(missingOf(isle, two)).toEqual({ what: 'crate', who: 1 })
    expect(missingOf(free, rail)).toEqual({ what: 'loose', who: 1 })
    let seen = false
    for (const turn of ['north', 'south', 'east', 'west'] as const) for (let corner = 0; corner < 600 && !seen; corner++) {
      const o = areaAct(free, { do: 'resort', area: 'landing', corner, turn })
      if (o.ok && seenSo(o.isle, two)) { seen = true; expect(missingOf(o.isle, two)).toBeNull() }
    }
    expect(seen).toBe(true)
  })

  it('may be of another kind than the herd: somebody among them, who eats and is looked at, and nobody\'s kin', () => {
    const with_ = (i: Isle, name: string, species: Crate['species']): Isle => ({ ...i, crates: [...i.crates, { key: 90, species, name, genes: {}, who: 90 }] })
    const herd = done(free, { do: 'lot', area: 'landing', range: range(free).id, kind: 'gallimimus' }), both = out(with_(herd, 'Nettle', 'triceratops'), 'Nettle'), read = (i: Isle) => readIsle(i).areas[0]!.ranges[0]!
    expect(range(both).prey).toEqual(range(herd).prey)
    expect(range(both).founders).toEqual(range(herd).founders)
    expect(guestsIn(range(both)).map((g) => g.name)).toEqual(['Nettle'])
    expect(headsOn(range(both))).toBe(headsOn(range(herd)) + 1)
    expect(read(both).holds).toBe(read(herd).holds - 3)
    expect(read(both).wanted).toBeGreaterThan(read(herd).wanted)
    // The others gone, the range is hers and the two who have names; and a lot of any kind may come to those.
    const alone = act(both, { do: 'clear', area: 'landing', range: range(both).id, what: 'prey' }).isle, more = done(alone, { do: 'lot', area: 'landing', range: range(alone).id, kind: 'triceratops' })
    expect(looseIn(areaOf(more, 'landing')!).map((l) => l.who.name)).toEqual(['Robin', 'Basil', 'Nettle'])
    expect(range(more).prey!.kind).toBe('triceratops')
    expect(range(more).founders).toEqual([{}])
    expect(namelessIn(range(more), 'prey')).toBe(range(more).prey!.n - 1)
    expect(guestsIn(range(more)).map((g) => g.name)).toEqual(['Robin', 'Basil'])
    // Everybody of the herd's kind fetched home, whoever is left there is the herd.
    const left = ['Robin', 'Basil'].reduce((i, n) => act(i, { do: 'fetchHome', area: 'landing', id: loose(i, n).id }).isle, alone)
    expect(range(left).prey).toEqual({ kind: 'triceratops', n: 1 })
  })

  it('may be a hunter, where there is something for it that nobody knows by name; and it hunts only that', () => {
    const hazel = (i: Isle): Isle => ({ ...i, crates: [...i.crates, { key: 91, species: 'velociraptor' as const, name: 'Hazel', genes: {}, who: 91 }] })
    const refused = areaAct(hazel(free), { do: 'found', area: 'landing', range: range(free).id, crate: 91 })
    expect(!refused.ok && refused.refusal.code).toBe('nothing-to-eat')
    const herd = hazel(done(free, { do: 'lot', area: 'landing', range: range(free).id, kind: 'gallimimus' })), land = (i: Isle) => rangeLand(areaOf(i, 'landing')!, groundOf(areaOf(i, 'landing')!, range(i).id)!.cells)
    let i = out(herd, 'Hazel')
    expect(range(i).pack).toEqual({ kind: 'velociraptor', n: 1 })
    expect(rangeNight(range(i), land(i)).eaten).toBe(1)
    i = { ...i, areas: i.areas.map((a) => ({ ...a, ranges: a.ranges.map((r) => ({ ...r, keep: 0, prey: { ...r.prey!, n: 3 } })) })) }
    for (let n = 0; n < 5; n++) i = guns(herds(i).isle).isle
    // The herd is eaten down to those with names; she is there yet, neither starved nor sold for being over his keep.
    expect(looseIn(areaOf(i, 'landing')!).map((l) => l.who.name)).toEqual(['Robin', 'Basil', 'Hazel'])
    expect(range(i).prey!.n).toBeGreaterThanOrEqual(2)
    expect(range(i).pack!.n).toBeGreaterThanOrEqual(1)
  })

  // day-7, 2026-12-27 (D373): two new gallimimus beside Basil and Tumble, and "has Basil a child?"
  it('has young that are known for its own, one a month at the most, and that are somebody once they have a name', () => {
    let i = out(free, 'Tumble'), born = 0
    for (let n = 0; n < 6; n++) {
      const m = herds(i), calves = m.happened.filter((h) => h.kind === 'born' && h.calf)
      expect(calves.length).toBeLessThanOrEqual(1)
      born += calves.length
      i = { ...m.isle, day: i.day + 1 }
    }
    const { young, prey, named } = range(i), last = young!.at(-1)!
    expect(born).toBeGreaterThan(2)
    expect(young!.length).toBeLessThanOrEqual(4)
    expect(new Set([...young!.map((c) => c.key), ...named!.map((n) => n.id)]).size).toBe(young!.length + 3)
    expect(last.of.some((w) => named!.some((n) => n.who === w))).toBe(true)
    expect(namelessIn(range(i), 'prey')).toBe(prey!.n - 3)
    const all = act(i, { do: 'nameCalf', area: 'landing', range: range(i).id, key: last.key, name: ' Pim ' }).isle, pim = loose(all, 'Pim')
    expect(range(all).prey).toEqual(prey)
    expect(pim).toMatchObject({ id: last.key, genes: last.genes, species: 'gallimimus' })
    expect(all.bred.kin.find((k) => k.who === pim.who)).toMatchObject({ name: 'Pim', of: last.of })
    expect(range(all).young!.some((c) => c.key === last.key)).toBe(false)
    expect(areaAct(i, { do: 'nameCalf', area: 'landing', range: range(i).id, key: last.key, name: '  ' }).ok).toBe(false)
    // Without a name it is of the herd, and goes with it.
    const sold = act(all, { do: 'clear', area: 'landing', range: range(all).id, what: 'prey' }).isle
    expect(looseIn(areaOf(sold, 'landing')!).map((l) => l.who.name)).toEqual(['Robin', 'Basil', 'Tumble', 'Pim'])
    expect(range(sold).young).toEqual([])
  })

  it('outlives the game being closed', () => {
    const run = startIsle(free), back = openIsle(encodeIsle({ run }, 0))!.run.isle
    expect(areaOf(back, 'landing')!.ranges).toEqual(areaOf(free, 'landing')!.ranges)
  })
})
