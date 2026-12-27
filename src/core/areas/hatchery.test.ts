/** The hatchery as rules (R277, R278; docs/design/round-13/heart-hatchery.md): who sees whom, eggs, young, coats, the road. */
import { describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, WISHES } from '../data/areas.ts'
import { coatOf, coatParts, repainted } from '../data/coatMix.ts'
import { bornCoat, givesOf, type Genes } from '../data/genes.ts'
import { N, TURNS, cellOf, cheb, squareCells, type Turn } from '../frontback/park.ts'
import { spotAt } from '../frontback/pieces.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { broods } from './broods.ts'
import { months } from '../running/clock.ts'
import { wishesMet } from './day.ts'
import { coupleOf } from './looksFor.ts'
import { readIsle } from './reading.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { screens, seenFrom, sees } from './sight.ts'
import { newArea } from './site.ts'
import { areaOf, type Isle, type Young } from './state.ts'
import { wishNow } from './wishes.ts'
import { startIsle } from './run.ts'

const seeds = Array.from({ length: 12 }, (_, i) => i + 1)
/** An island with a hatchery, rich, on open ground with no wood, water or rock. */
function hatchery(flat = true, seed = 1): Isle {
  let isle: Isle = { ...landIsle(seed, { cashM: 900, crates: [] }), cashM: 900 }
  isle = done(isle, { do: 'buy', area: 'hatchery' })
  return flat ? { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) } : isle
}
function done(isle: Isle, act: AreaAct): Isle {
  const out = areaAct(isle, act)
  if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`)
  return { ...out.isle, cashM: 900 }
}
const pen = (isle: Isle, species: SpeciesId, x: number, y: number, turn: Turn): Isle => done(isle, { do: 'site', area: 'hatchery', action: { type: 'pen', species, corner: cellOf(x, y), turn, fence: 'wire' } })
/** The first place, from the north-west, where a thing can stand and `want` holds of the island after it; null for none. */
function find(isle: Isle, what: SpeciesId | 'yard' | 'station', want: (isle: Isle) => boolean): Isle | null {
  for (let corner = 0; corner < N; corner++) for (const turn of TURNS) {
    const t = tryAct(isle, { do: 'site', area: 'hatchery', action: what === 'yard' || what === 'station' ? { type: 'building', kind: what, corner, turn } : { type: 'pen', species: what, corner, turn, fence: 'wire' } })
    if (t.ok && want(t.isle)) return { ...t.isle, cashM: 900 }
  }
  return null
}
const lays = (isle: Isle, species: SpeciesId): boolean => read(isle).brood!.pairs.some((p) => p.species === species && p.lays)
/** A pair of a kind that lays, wherever it finds room, with a yard of its own where the keepers walk too far. */
function pairOf(isle: Isle, species: SpeciesId): Isle {
  const two = find(find(isle, species, () => true)!, species, (i) => read(i).brood!.pairs.some((p) => p.species === species))!
  const fed = (i: Isle): boolean => read(i).brood!.pairs.find((p) => p.species === species)!.why !== 'hungry'
  return fed(two) ? two : find(two, 'yard', fed)!
}
const area = (isle: Isle) => areaOf(isle, 'hatchery')!
const read = (isle: Isle) => readIsle(isle).areas.find((a) => a.area.id === 'hatchery')!
const days = (isle: Isle, n: number, seen: string[] = []): Isle => { for (let i = 0; i < n * HATCHERY.steps; i++) { const p = broods(isle); isle = { ...wishesMet(p.isle, months(i / HATCHERY.steps)).isle, cashM: 900 }; if (i % HATCHERY.steps === HATCHERY.steps - 1) isle = { ...isle, day: isle.day + 1 }; seen.push(...p.happened.map((h) => h.kind)) } return isle }
/** The heart's own stegosaurus stands north-east of the yard; its mate beside it, in sight and fed. */
const paired = (): Isle => pen(hatchery(), 'stegosaurus', 24, 2, 'north')
/** The hatchery's pens as animals born with these, in the order they stand. */
const born = (isle: Isle, genes: readonly Genes[]): Isle => ({ ...isle, areas: isle.areas.map((a) => (a.brood ? { ...a, site: { ...a.site, pens: a.site.pens.map((p, i) => { if (!genes[i]) return p; const { coat: _worn, ...bare } = p, coat = bornCoat(genes[i]); return { ...bare, genes: genes[i], ...(coat ? { coat } : {}) } }) } } : a)) })
const withYoung = (isle: Isle, young: readonly Partial<Young>[]): Isle => ({ ...isle, areas: isle.areas.map((a) => (a.brood ? { ...a, brood: { ...a.brood, young: young.map((y, i) => ({ key: 100 + i, who: 900 + i, species: 'stegosaurus' as const, name: `Y${i}`, parents: ['A', 'B'] as const, days: 0, genes: {}, ...y })) } } : a)) })

describe('who can see whom', () => {
  it('goes both ways, as far as an animal sees, and no house, wood or ridge is seen through', () => {
    for (const seed of seeds.slice(0, 4)) {
      const a = newArea(seed, 'hatchery', 0), shut = screens(a)
      for (let i = 0; i < 400; i++) {
        const p = (i * 137 + seed * 31) % N, q = (i * 211 + 17) % N
        expect(sees(shut, [p], [q])).toBe(sees(shut, [q], [p]))
        if (cheb(p, q) > HATCHERY.sight) expect(sees(shut, [p], [q])).toBe(false)
      }
    }
    const shut = screens(area(hatchery()))
    // Across the northern house, and along the open ground beside it.
    expect(sees(shut, [cellOf(10, 3)], [cellOf(15, 3)])).toBe(false)
    expect(sees(shut, [cellOf(10, 3)], [cellOf(4, 3)])).toBe(true)
    // The yard has a rail, not a wall.
    expect(sees(shut, [cellOf(11, 9)], [cellOf(17, 9)])).toBe(true)
  })

  // Played by hand on the first day (isle-of-breeds): a raptor saw the mother, a hedge hid the works from people and not her from him.
  it('is stopped by a hedge that hides the works from people, both ways, and not by flowers', () => {
    const base = hatchery(), a = area(base), row = (kind: 'hedge' | 'flowers'): typeof a => {
      const decor = Array.from({ length: 12 }, (_, i) => ({ id: 900 + i, kind, spot: spotAt(6 * 4 + 1, 13 * 4 + i), turn: 'north' as const, look: 0, ink: 0, day: 0 }))
      return { ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const), decor } }
    }
    const west = [cellOf(4, 14)], east = [cellOf(8, 14)]
    for (const [from, to] of [[west, east], [east, west]] as const) {
      expect(sees(screens(row('flowers')), from, to)).toBe(true)
      expect(sees(screens(row('hedge')), from, to)).toBe(false)
    }
  })

  it('sees over a pen, though trees stood on its ground', () => {
    const base = hatchery(), a = area(base)
    const wooded = { ...a, site: { ...a.site, terrain: a.site.terrain.map((_, c) => (squareCells(cellOf(4, 13), 4)!.includes(c) ? 'forest' as const : 'open' as const)) } }
    const across = (x: typeof a): boolean => sees(screens(x), [cellOf(3, 14)], [cellOf(8, 14)])
    expect(across(wooded)).toBe(false)
    const fenced = done({ ...base, areas: base.areas.map((q) => (q.id === 'hatchery' ? wooded : q)) }, { do: 'site', area: 'hatchery', action: { type: 'pen', species: 'triceratops', corner: cellOf(4, 13), turn: 'east', fence: 'wire' } })
    expect(across(area(fenced))).toBe(true)
  })
})

describe('a pair and its eggs', () => {
  it('is two of a kind that see each other: an egg after a day, then one every other day, each hatched in a day and grown in three more', () => {
    const isle = paired(), happened: string[] = []
    expect(read(isle).brood!.pairs.map((p) => p.lays)).toEqual([true])
    const later = days(isle, 2 * HATCHERY.hatchDays + 2 * HATCHERY.seasonDays, happened)
    expect(happened.filter((h) => h === 'laid').length).toBe(3)
    expect(happened.filter((h) => h === 'hatched').length).toBe(3)
    expect(happened.filter((h) => h === 'grown').length).toBe(1)
    expect(read(later).brood!.young.length).toBe(3)
  })

  it('is none while a house stands between the two, though both are fed', () => {
    const apart = pen(hatchery(), 'stegosaurus', 20, 12, 'south')
    const r = read(apart)
    expect(r.brood!.pairs).toEqual([])
    expect(r.brood!.parents.every((p) => p.unseen !== null)).toBe(true)
    expect(read(days(apart, 7)).brood!.clutches).toEqual([])
  })

  it('stops while a hunter of another kind sees one of them, and begins again behind a wall', () => {
    const watched = pen(paired(), 'velociraptor', 18, 12, 'south')
    expect(read(watched).brood!.pairs[0]!.lays).toBe(true)
    const seen = pen(paired(), 'velociraptor', 26, 9, 'south')
    const pair = read(seen).brood!.pairs[0]!
    expect([pair.lays, pair.why]).toEqual([false, 'hunter'])
    expect(read(days(seen, 4)).brood!.clutches).toEqual([])
    // Hunters of one kind do not mind each other: they pair.
    const hunters = pen(watched, 'velociraptor', 22, 12, 'south')
    expect(read(hunters).brood!.pairs.map((p) => p.species)).toEqual(['stegosaurus', 'velociraptor'])
  })

  it('has a building of the player\'s for a wall as well as a house of its own', () => {
    const stopped = pen(paired(), 'velociraptor', 24, 11, 'east')
    expect(lays(stopped, 'stegosaurus')).toBe(false)
    const walled = done(stopped, { do: 'site', area: 'hatchery', action: { type: 'building', kind: 'station', corner: cellOf(25, 9), turn: 'east' } })
    expect(lays(walled, 'stegosaurus')).toBe(true)
  })

  it('has a nest while one of the three houses is free', () => {
    let isle = paired()
    for (const s of ['gallimimus', 'triceratops', 'diplodocus'] as const) isle = pairOf(isle, s)
    const pairs = read(isle).brood!.pairs
    expect(pairs.length).toBe(4)
    expect(pairs.filter((p) => p.lays).length).toBe(HATCHERY.nests)
    expect(pairs.find((p) => !p.lays)!.why).toBe('nests')
  })

  it('begins on every island with its stegosaurus in sight of the yard, and room for a mate it can see', () => {
    for (const seed of seeds) {
      const isle = hatchery(false, seed)
      expect(read(isle).brood!.parents[0]!.seesYard, `seed ${seed}`).toBe(true)
      expect(find(isle, 'stegosaurus', (i) => lays(i, 'stegosaurus')), `seed ${seed}`).not.toBeNull()
    }
  })
})

describe('the young', () => {
  it('bring guests, more with one of their kind in sight of the yard, and none while a hunter looks in', () => {
    const one = withYoung(hatchery(), [{ species: 'stegosaurus' }]), called = read(one).brood!.young[0]!
    expect(called.calls).not.toBeNull()
    const lonely = read(withYoung(hatchery(), [{ species: 'triceratops' }])).brood!.young[0]!
    expect(lonely.calls).toBeNull()
    expect(called.guests / HATCHERY.calls / 150).toBeCloseTo(lonely.guests / 170, 6)
    const watched = read(pen(one, 'velociraptor', 7, 6, 'south'))
    expect(watched.brood!.young[0]).toMatchObject({ hides: watched.area.site.pens.at(-1)!.id, guests: 0 })
    // A hunter's own young do not hide from it.
    expect(read(pen(withYoung(hatchery(), [{ species: 'velociraptor' }]), 'velociraptor', 7, 6, 'south')).brood!.young[0]).toMatchObject({ hides: null })
    // With two that look in, they hide from the one of another kind, whichever stood there first.
    const two = pen(pen(withYoung(hatchery(), [{ species: 'velociraptor' }]), 'velociraptor', 7, 6, 'south'), 'dilophosaurus', 7, 12, 'south')
    expect(read(two).brood!.watched).toBe(area(two).site.pens.at(-2)!.id)
    expect(read(two).brood!.young[0]!.hides).toBe(area(two).site.pens.at(-1)!.id)
  })

  it('that are grown take no guests from a younger one of their kind', () => {
    const alone = read(withYoung(hatchery(), [{ days: 1 }])).brood!.young[0]!.guests
    expect(read(withYoung(hatchery(), [{ days: HATCHERY.growDays }, { days: 1 }])).brood!.young[1]!.guests).toBeCloseTo(alone, 6)
  })

  it('leave only when grown: to a buyer, for less with each of the kind sold of late, or in a crate with name and coat', () => {
    let isle = withYoung(hatchery(), [{ days: 1 }, { days: HATCHERY.growDays, name: 'Pip', coat: 'moss+rust' }, { days: HATCHERY.growDays }, { days: HATCHERY.growDays }])
    const small = areaAct(isle, { do: 'young', area: 'hatchery', key: 100, to: 'sell' })
    expect(!small.ok && small.refusal.code).toBe('young')
    const sold = (i: Isle, key: number): number => { const o = areaAct(i, { do: 'young', area: 'hatchery', key, to: 'sell' }); return o.ok ? -o.priceM : NaN }
    const first = sold(isle, 102)
    isle = done(isle, { do: 'young', area: 'hatchery', key: 102, to: 'sell' })
    expect(sold(isle, 103)).toBeLessThan(first)
    expect(sold(days(isle, HATCHERY.sellDays), 103)).toBeCloseTo(first, 6)
    isle = done(isle, { do: 'young', area: 'hatchery', key: 101, to: 'crate' })
    const crate = isle.crates.at(-1)!
    expect(crate).toMatchObject({ name: 'Pip', coat: 'moss+rust', at: 'hatchery', raised: true })
    isle = done(isle, { do: 'uncrate', area: 'landing', crate: crate.key, corner: cellOf(14, 8), turn: 'south' })
    expect(areaOf(isle, 'landing')!.site.pens.at(-1)).toMatchObject({ name: 'Pip', coat: 'moss+rust', species: 'stegosaurus' })
    expect(area(isle).brood!.away).toBe(1)
  })

  it('wait as eggs while the yard is full', () => {
    // Of two he has told to lay all the same: by themselves they would rest while it is full (homes.test.ts, D377).
    const quiet = days(withYoung(paired(), Array.from({ length: HATCHERY.room }, () => ({ days: 0 }))), 1), pair = read(quiet).brood!.pairs[0]!.pens.map((id) => area(quiet).site.pens.find((p) => p.id === id)!.who!)
    const full = done(quiet, { do: 'rest', who: coupleOf(pair[0]!, pair[1]!), on: false })
    const later = days(full, 4)
    expect(area(later).brood!.young.length).toBe(HATCHERY.room)
    expect(area(later).brood!.clutches.length).toBeGreaterThan(0)
    // And nobody lays once every lamp has its egg.
    const long = days(full, HATCHERY.seasonDays * (HATCHERY.lamps + 2))
    expect(area(long).brood!.clutches.length).toBe(HATCHERY.lamps)
    expect(read(long).brood!.pairs[0]!.why).toBe('lamps')
    const room = days(done(later, { do: 'young', area: 'hatchery', key: 100, to: 'sell' }), 1)
    expect(area(room).brood!.young.length).toBe(HATCHERY.room)
  })
})

describe('a coat of two', () => {
  it('is the body of one parent and the back of the other', () => {
    let isle = born(paired(), [{ coat: ['moss', 'moss'] }, { coat: ['rust', 'rust'] }])
    const seen = new Set<string>()
    isle = days(isle, 2)
    for (let i = 0; i < 8; i++) { isle = days(isle, HATCHERY.seasonDays); for (const y of area(isle).brood!.young) seen.add(y.coat ?? ''); isle = withYoung(isle, []) }
    expect([...seen].sort()).toEqual(['moss+rust', 'rust+moss'])
    expect(coatOf(coatParts('+rust'))).toBe('+rust')
    expect(repainted('moss+rust', 'ash')).toBe('ash+rust')
  })

  // Three fresh players on the island (2026-12-23) painted two parents to see what would hatch: "Gravel has hatched! Green like Basil".
  it('has the colours its parents wear: a brush on a parent shows in the young', () => {
    let isle = born(paired(), [{ coat: ['moss', 'moss'] }, { coat: ['rust', 'rust'] }])
    isle = done(isle, { do: 'site', area: 'hatchery', action: { type: 'paint', id: area(isle).site.pens[0]!.id, coat: 'ash' } })
    const seen = new Set<string>()
    isle = days(isle, 2)
    for (let i = 0; i < 8; i++) { isle = days(isle, HATCHERY.seasonDays); for (const y of area(isle).brood!.young) seen.add(y.coat ?? ''); isle = withYoung(isle, []) }
    expect([...seen].sort()).toEqual(['ash+rust', 'rust+ash'])
    expect(givesOf({ genes: { size: ['big', null], coat: ['moss', null] }, coat: 'ash' })).toEqual({ size: ['big', null], coat: ['ash', 'ash'] })
    expect(givesOf({ genes: { coat: ['moss', null] }, coat: 'moss+' })).toEqual({ coat: ['moss', null] })
    expect(givesOf({})).toEqual({})
    expect(givesOf({ genes: { coat: ['moss', null] } })).toEqual({ coat: ['moss', null] })
  })

  it('makes a second of a kind draw as a first, once', () => {
    const guests = (i: Isle, k: number): number => read(i).pens[k]!.guests
    const plain = born(paired(), [{}, {}])
    const paint = (i: Isle, k: number, coat: string): Isle => done(i, { do: 'site', area: 'hatchery', action: { type: 'paint', id: area(i).site.pens[k]!.id, coat } })
    // The two lay together, and are looked at together (R373).
    expect(guests(plain, 1)).toBeLessThan(guests(plain, 0) * (HATCHERY.couple + 0.05))
    expect(guests(paint(plain, 1, 'rust'), 1)).toBe(guests(plain, 1))
    const mixed = paint(plain, 1, 'moss+rust')
    expect(guests(mixed, 1)).toBeCloseTo(guests(plain, 1) / HATCHERY.couple, 0)
    // The same two colours on another are no news.
    const third = paint(pen(mixed, 'stegosaurus', 18, 13, 'south'), 2, 'moss+rust')
    expect(read(third).pens[2]!.own).not.toBe('coat')
  })
})

describe('its nurse and its save', () => {
  it('asks for one new thing at a time, each to be had', () => {
    let isle = hatchery()
    expect(WISHES.hatchery.map((w) => w.id)).toEqual(['pair', 'calls', 'teeth', 'away', 'fullYard', 'rexEgg'])
    expect(wishNow(isle, 'hatchery')).toMatchObject({ id: 'pair', done: false })
    isle = days(pen(isle, 'stegosaurus', 24, 2, 'north'), 1)
    expect(wishNow(isle, 'hatchery')).toMatchObject({ id: 'calls', have: 0, need: 2 })
    // Two kinds of young at once, each with one of its own in sight of the yard.
    isle = withYoung(pairOf(isle, 'triceratops'), [{ species: 'stegosaurus' }, { species: 'triceratops' }])
    isle = read(isle).brood!.young.every((y) => y.calls !== null) ? isle : find(isle, 'triceratops', (i) => read(i).brood!.young.every((y) => y.calls !== null))!
    isle = days(isle, 1)
    expect(wishNow(isle, 'hatchery')).toMatchObject({ id: 'teeth', done: false })
    isle = days(find(pen(isle, 'velociraptor', 19, 12, 'south'), 'velociraptor', (i) => lays(i, 'velociraptor') && lays(i, 'stegosaurus'))!, 1)
    expect(wishNow(isle, 'hatchery')).toMatchObject({ id: 'away', have: 0, need: 3 })
    isle = days(withYoung(isle, [{}, {}, {}]), HATCHERY.growDays)
    for (const [key, x] of [[100, 8], [101, 14], [102, 20]] as const) {
      isle = done(isle, { do: 'young', area: 'hatchery', key, to: 'crate' })
      isle = done(isle, { do: 'uncrate', area: 'landing', crate: isle.crates.at(-1)!.key, corner: cellOf(x, 8), turn: 'south' })
    }
    isle = days(isle, 1)
    expect(isle.wishes.hatchery).toBe(4)
  })

  it('comes back from a save with every egg and young one, and plays on the same', () => {
    const text = (i: Isle): string => encodeIsle({ run: startIsle(i) }, 0)
    const isle = days(paired(), 5), back = openIsle(text(isle))!.run.isle
    expect(back).toEqual(isle)
    expect(text(days(isle, 3))).toBe(text(days(back, 3)))
  })

  it('shows a hunter\'s ground with the shadows of the houses in it', () => {
    const a = area(hatchery()), seen = seenFrom(screens(a), squareCells(cellOf(18, 12), 3)!)
    // North of the eastern house is out of its sight; the open ground south of it is in it.
    expect(seen[cellOf(20, 7)]).toBe(0)
    expect(seen[cellOf(23, 15)]).toBe(1)
  })
})
