/** The hatchery as rules (R277, R278; notes/design/round-13/heart-hatchery.md): who sees whom, eggs, young, coats, the road. */
import { describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, WISHES } from '../data/areas.ts'
import { coatOf, coatParts, repainted } from '../data/coatMix.ts'
import { bornCoat, givesOf, type Genes } from '../data/genes.ts'
import { N, TURNS, cellOf, cheb, sideOf, squareCells, xOf, yOf } from '../frontback/park.ts'
import { spotAt } from '../frontback/pieces.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { broods } from './broods.ts'
import { months } from '../running/clock.ts'
import { wishesMet } from './day.ts'
import { coupleOf } from './looksFor.ts'
import { readIsle } from './reading.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { screens, seenFrom, sees } from './sight.ts'
import { withKind, type ZoneThere } from '../testing/isleWith.ts'
import { onSquares } from '../testing/zonesThere.ts'
import { areaOf, firstOf, type Isle, type Young } from './state.ts'
import { wishNow } from './wishes.ts'
import { startIsle } from './run.ts'

const seeds = Array.from({ length: 12 }, (_, i) => i + 1)
/** An island with a breeding zone on six squares, rich, on open ground with no wood, water or rock. */
const PLAN = onSquares(2, 'hatchery', [5, 6, 7, 17, 18, 19], 900, true), NESTS = PLAN.id, hatchery = (): Isle => PLAN.isle
/** The same as his first zone on any island, on its own ground, on so many squares. */
const bred = (seed: number, n = 4): ZoneThere => withKind({ ...landIsle(seed, { cashM: 900, crates: [] }), cashM: 900 }, 'hatchery', 0, [n])
function done(isle: Isle, act: AreaAct): Isle {
  const out = areaAct(isle, act)
  if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`)
  return { ...out.isle, cashM: 900 }
}
/** The first place, from the north-west, where a thing can stand and `want` holds of the island after it; null for none. `among`: the corners where it could do so at all. */
function find(isle: Isle, what: SpeciesId | 'yard' | 'station', want: (isle: Isle) => boolean, among: (corner: number) => boolean = () => true): Isle | null {
  for (let corner = 0; corner < N; corner++) if (among(corner)) for (const turn of TURNS) {
    const t = tryAct(isle, { do: 'site', area: area(isle).id, action: what === 'yard' || what === 'station' ? { type: 'building', kind: what, corner, turn } : { type: 'pen', species: what, corner, turn, fence: 'wire' } })
    if (t.ok && want(t.isle)) return { ...t.isle, cashM: 900 }
  }
  return null
}
const lays = (isle: Isle, species: SpeciesId): boolean => read(isle).brood!.pairs.some((p) => p.species === species && p.lays)
/** A pair of a kind that lays, wherever it finds room, with a yard of its own where the keepers walk too far. `still`: what has to hold with each of the two there. */
function pairOf(isle: Isle, species: SpeciesId, still: (isle: Isle) => boolean = () => true): Isle {
  let two = twoOf(isle, species, still)
  if (two === null) find(isle, 'yard', (i) => still(i) && (two = twoOf(i, species, still)) !== null)
  if (two === null) throw new Error(`no two of ${species} find room in ${area(isle).id} of island ${isle.seed}`)
  return two
}
/** The same with what yards there are; null: there is no such place beside the first one that is fed. */
const twoOf = (isle: Isle, species: SpeciesId, still: (isle: Isle) => boolean = () => true): Isle | null => { const one = find(isle, species, (i) => still(i) && read(i).site.pens.at(-1)!.kept); return one && find(one, species, (i) => still(i) && read(i).brood!.pairs.some((p) => p.species === species && p.why !== 'hungry')) }
const area = (isle: Isle) => firstOf(isle, 'hatchery')!
const read = (isle: Isle) => readIsle(isle).areas.find((a) => a.area.id === area(isle).id)!
const days = (isle: Isle, n: number, seen: string[] = []): Isle => { for (let i = 0; i < n * HATCHERY.steps; i++) { const p = broods(isle); isle = { ...wishesMet(p.isle, months(i / HATCHERY.steps)).isle, cashM: 900 }; if (i % HATCHERY.steps === HATCHERY.steps - 1) isle = { ...isle, day: isle.day + 1 }; seen.push(...p.happened.map((h) => h.kind)) } return isle }
/** A stegosaurus, fed, that sees the yard; and its mate, in sight of it and fed. */
const ONE = find(hatchery(), 'stegosaurus', (i) => read(i).brood!.parents[0]!.seesYard && read(i).site.pens[0]!.kept)!, PAIR = find(ONE, 'stegosaurus', (i) => lays(i, 'stegosaurus'))!, paired = (): Isle => PAIR
/** Whether the last that was set down is as near to one of the others as an animal sees. */
const close = (isle: Isle): boolean => { const all = area(isle).site.pens, cells = (p: typeof all[number]): readonly number[] => squareCells(p.corner, sideOf(p))!, last = cells(all.at(-1)!); return all.slice(0, -1).some((p) => cells(p).some((c) => last.some((d) => cheb(c, d) <= HATCHERY.sight))) }
/** The hatchery's pens as animals born with these, in the order they stand. */
const born = (isle: Isle, genes: readonly Genes[]): Isle => ({ ...isle, areas: isle.areas.map((a) => (a.brood ? { ...a, site: { ...a.site, pens: a.site.pens.map((p, i) => { if (!genes[i]) return p; const { coat: _worn, ...bare } = p, coat = bornCoat(genes[i]); return { ...bare, genes: genes[i], ...(coat ? { coat } : {}) } }) } } : a)) })
const withYoung = (isle: Isle, young: readonly Partial<Young>[]): Isle => ({ ...isle, areas: isle.areas.map((a) => (a.brood ? { ...a, brood: { ...a.brood, young: young.map((y, i) => ({ key: 100 + i, who: 900 + i, species: 'stegosaurus' as const, name: `Y${i}`, parents: ['A', 'B'] as const, days: 0, genes: {}, ...y })) } } : a)) })

describe('who can see whom', () => {
  it('goes both ways, as far as an animal sees, and no house, wood or ridge is seen through', () => {
    for (const seed of seeds.slice(0, 4)) {
      const a = bred(seed).area, shut = screens(a)
      for (let i = 0; i < 400; i++) {
        const p = (i * 137 + seed * 31) % N, q = (i * 211 + 17) % N
        expect(sees(shut, [p], [q])).toBe(sees(shut, [q], [p]))
        if (cheb(p, q) > HATCHERY.sight) expect(sees(shut, [p], [q])).toBe(false)
      }
    }
    const shut = screens(area(hatchery()))
    // Across the nest house in the west, and over the open ground south of it.
    expect(sees(shut, [cellOf(5, 4)], [cellOf(8, 4)])).toBe(false)
    expect(sees(shut, [cellOf(5, 9)], [cellOf(8, 9)])).toBe(true)
    // The yard has a rail, not a wall.
    expect(sees(shut, [cellOf(12, 6)], [cellOf(17, 6)])).toBe(true)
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
    const fenced = done({ ...base, areas: base.areas.map((q) => (q.id === NESTS ? wooded : q)) }, { do: 'site', area: NESTS, action: { type: 'pen', species: 'triceratops', corner: cellOf(4, 13), turn: 'east', fence: 'wire' } })
    expect(across(area(fenced))).toBe(true)
  })
})

describe('a pair and its eggs', () => {
  it('is two of a kind that see each other: an egg after a day, then one every other day, each hatched in a day and grown in three more', () => {
    const isle = paired(), happened: string[] = []
    expect(read(isle).brood!.pairs.map((p) => p.lays)).toEqual([true])
    // He chooses as they lie there.
    let later = isle
    for (let i = 0; i < (2 * HATCHERY.hatchDays + 2 * HATCHERY.seasonDays) * HATCHERY.steps; i++) {
      later = days(later, 1 / HATCHERY.steps, happened)
      for (const c of area(later).brood!.clutches) if (!c.settled) later = done(later, { do: 'egg', area: NESTS, clutch: c.key, egg: 0 })
    }
    expect(happened.filter((h) => h === 'laid').length).toBe(3)
    expect(happened.filter((h) => h === 'hatched').length).toBe(3)
    expect(happened.filter((h) => h === 'grown').length).toBe(1)
    expect(read(later).brood!.young.length).toBe(3)
  })

  it('is none while a house stands between the two, though both are fed', () => {
    const apart = find(ONE, 'stegosaurus', (i) => close(i) && read(i).site.pens.every((p) => p.kept) && read(i).brood!.pairs.length === 0)!
    const r = read(apart)
    expect(r.brood!.pairs).toEqual([])
    expect(r.brood!.parents.every((p) => p.unseen !== null)).toBe(true)
    expect(read(days(apart, 7)).brood!.clutches).toEqual([])
  })

  it('stops while a hunter of another kind sees one of them, and begins again behind a wall', () => {
    // Near enough to be seen, and a house stands between: beside a pair that has one of the houses by it.
    let watched = null as Isle | null
    find(ONE, 'stegosaurus', (i) => lays(i, 'stegosaurus') && (watched = find(i, 'velociraptor', (j) => close(j) && lays(j, 'stegosaurus'))) !== null)
    expect(watched).not.toBeNull()
    const seen = find(paired(), 'velociraptor', (i) => !lays(i, 'stegosaurus'))!
    const pair = read(seen).brood!.pairs[0]!
    expect([pair.lays, pair.why]).toEqual([false, 'hunter'])
    expect(read(days(seen, 4)).brood!.clutches).toEqual([])
    // Hunters of one kind do not mind each other: they pair.
    const hunters = find(watched!, 'velociraptor', (i) => read(i).brood!.pairs.length > 1)!
    expect(read(hunters).brood!.pairs.map((p) => p.species)).toEqual(['stegosaurus', 'velociraptor'])
  // 18 seconds by itself, and beside others more than the usual 30.
  }, 120_000)

  it('has a building of the player\'s for a wall as well as a house of its own', () => {
    // A raptor that looks on from where one house of his would shut it out.
    let walled: Isle | null = null
    // A house is in the way of a look only where it stands between them: within the square that holds all of their pens.
    const between = (i: Isle) => { const all = area(i).site.pens, x = all.map((p) => xOf(p.corner)), y = all.map((p) => yOf(p.corner)), most = Math.max(...all.map(sideOf)); return (c: number): boolean => xOf(c) >= Math.min(...x) - 2 && xOf(c) <= Math.max(...x) + most && yOf(c) >= Math.min(...y) - 2 && yOf(c) <= Math.max(...y) + most }
    const stopped = find(paired(), 'velociraptor', (i) => !lays(i, 'stegosaurus') && (walled = find(i, 'station', (j) => lays(j, 'stegosaurus'), between(i))) !== null)
    expect(stopped).not.toBeNull()
    expect(lays(walled!, 'stegosaurus')).toBe(true)
    // 14 seconds by itself; beside others on a busy machine it ran out of the usual 30 twice (2026-12-29).
  }, 120_000)

  it('has a nest while one of the three houses is free', () => {
    let isle = paired()
    for (const s of ['gallimimus', 'triceratops', 'diplodocus'] as const) isle = pairOf(isle, s)
    const pairs = read(isle).brood!.pairs
    expect(pairs.length).toBe(4)
    expect(pairs.filter((p) => p.lays).length).toBe(HATCHERY.nests)
    expect(pairs.find((p) => !p.lays)!.why).toBe('nests')
  })

  it('has room for two that lay on nearly every island, on four squares, with no yard of his own', () => {
    // On eleven of twelve; on island 4 they want one (measured 2026-12-28).
    const without = seeds.filter((seed) => { const two = twoOf(bred(seed).isle, 'stegosaurus'); return two === null || !lays(two, 'stegosaurus') })
    expect(without.length, `none on ${without.join(', ')}`).toBeLessThan(3)
  }, 120_000)
})

describe('the young', () => {
  it('bring guests, more with one of their kind in sight of the yard, and none while a hunter looks in', () => {
    const looksIn = (i: Isle): boolean => read(i).brood!.watched !== null, one = withYoung(ONE, [{ species: 'stegosaurus' }]), called = read(one).brood!.young[0]!
    expect(called.calls).not.toBeNull()
    const lonely = read(withYoung(hatchery(), [{ species: 'triceratops' }])).brood!.young[0]!
    expect(lonely.calls).toBeNull()
    expect(called.guests / HATCHERY.calls / 150).toBeCloseTo(lonely.guests / 170, 6)
    const watched = read(find(one, 'velociraptor', looksIn)!)
    expect(watched.brood!.young[0]).toMatchObject({ hides: watched.area.site.pens.at(-1)!.id, guests: 0 })
    // A hunter's own young do not hide from it.
    const own = find(withYoung(hatchery(), [{ species: 'velociraptor' }]), 'velociraptor', looksIn)!
    expect(read(own).brood!.young[0]).toMatchObject({ hides: null })
    // With two that look in, they hide from the one of another kind, whichever stood there first.
    const two = find(own, 'dilophosaurus', (i) => read(i).brood!.young[0]!.hides !== null)!
    expect(read(two).brood!.watched).toBe(area(two).site.pens.at(-2)!.id)
    expect(read(two).brood!.young[0]!.hides).toBe(area(two).site.pens.at(-1)!.id)
  })

  it('that are grown take no guests from a younger one of their kind', () => {
    const alone = read(withYoung(hatchery(), [{ days: 1 }])).brood!.young[0]!.guests
    expect(read(withYoung(hatchery(), [{ days: HATCHERY.growDays }, { days: 1 }])).brood!.young[1]!.guests).toBeCloseTo(alone, 6)
  })

  it('leave only when grown: to a buyer, for less with each of the kind sold of late, or in a crate with name and coat', () => {
    let isle = withYoung(hatchery(), [{ days: 1 }, { days: HATCHERY.growDays, name: 'Pip', coat: 'moss+rust' }, { days: HATCHERY.growDays }, { days: HATCHERY.growDays }])
    const small = areaAct(isle, { do: 'young', area: NESTS, key: 100, to: 'sell' })
    expect(!small.ok && small.refusal.code).toBe('young')
    const sold = (i: Isle, key: number): number => { const o = areaAct(i, { do: 'young', area: NESTS, key, to: 'sell' }); return o.ok ? -o.priceM : NaN }
    const first = sold(isle, 102)
    isle = done(isle, { do: 'young', area: NESTS, key: 102, to: 'sell' })
    expect(sold(isle, 103)).toBeLessThan(first)
    expect(sold(days(isle, HATCHERY.sellDays), 103)).toBeCloseTo(first, 6)
    isle = done(isle, { do: 'young', area: NESTS, key: 101, to: 'crate' })
    const crate = isle.crates.at(-1)!
    expect(crate).toMatchObject({ name: 'Pip', coat: 'moss+rust', at: NESTS, raised: true })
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
    const room = days(done(later, { do: 'young', area: NESTS, key: 100, to: 'sell' }), 1)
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
    isle = done(isle, { do: 'site', area: NESTS, action: { type: 'paint', id: area(isle).site.pens[0]!.id, coat: 'ash' } })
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
    const paint = (i: Isle, k: number, coat: string): Isle => done(i, { do: 'site', area: NESTS, action: { type: 'paint', id: area(i).site.pens[k]!.id, coat } })
    // The two lay together, and are looked at together (R373).
    expect(guests(plain, 1)).toBeLessThan(guests(plain, 0) * (HATCHERY.couple + 0.05))
    expect(guests(paint(plain, 1, 'rust'), 1)).toBe(guests(plain, 1))
    const mixed = paint(plain, 1, 'moss+rust')
    expect(guests(mixed, 1)).toBeCloseTo(guests(plain, 1) / HATCHERY.couple, 0)
    // The same two colours on another are no news.
    const third = paint(find(mixed, 'stegosaurus', () => true)!, 2, 'moss+rust')
    expect(read(third).pens[2]!.own).not.toBe('coat')
  })
})

describe('its nurse and its save', () => {
  it('asks for one new thing at a time, each to be had', () => {
    let isle = hatchery()
    expect(WISHES.hatchery.map((w) => w.id)).toEqual(['pair', 'calls', 'teeth', 'away', 'fullYard', 'rexEgg'])
    expect(wishNow(isle, NESTS)).toMatchObject({ id: 'pair', done: false })
    isle = days(paired(), 1)
    expect(wishNow(isle, NESTS)).toMatchObject({ id: 'calls', have: 0, need: 2 })
    // Two kinds of young at once, each with one of its own in sight of the yard.
    isle = withYoung(pairOf(isle, 'triceratops'), [{ species: 'stegosaurus' }, { species: 'triceratops' }])
    isle = read(isle).brood!.young.every((y) => y.calls !== null) ? isle : find(isle, 'triceratops', (i) => read(i).brood!.young.every((y) => y.calls !== null))!
    isle = days(isle, 1)
    expect(wishNow(isle, NESTS)).toMatchObject({ id: 'teeth', done: false })
    isle = days(pairOf(isle, 'velociraptor', (i) => lays(i, 'stegosaurus')), 1)
    expect(wishNow(isle, NESTS)).toMatchObject({ id: 'away', have: 0, need: 3 })
    isle = days(withYoung(isle, [{}, {}, {}]), HATCHERY.growDays)
    for (const [key, x] of [[100, 8], [101, 14], [102, 20]] as const) {
      isle = done(isle, { do: 'young', area: NESTS, key, to: 'crate' })
      isle = done(isle, { do: 'uncrate', area: 'landing', crate: isle.crates.at(-1)!.key, corner: cellOf(x, 8), turn: 'south' })
    }
    isle = days(isle, 1)
    // What hatched meanwhile may have filled the yard, which is the next.
    expect(isle.wishes[NESTS]).toBeGreaterThan(3)
  })

  it('comes back from a save with every egg and young one, and plays on the same', () => {
    const text = (i: Isle): string => encodeIsle({ run: startIsle(i) }, 0)
    const isle = days(paired(), 5), back = openIsle(text(isle))!.run.isle
    expect(back).toEqual(isle)
    expect(text(days(isle, 3))).toBe(text(days(back, 3)))
  })

  it('shows a hunter\'s ground with the shadows of the houses in it', () => {
    const a = area(hatchery()), seen = seenFrom(screens(a), squareCells(cellOf(2, 3), 3)!)
    // East of the nest house in the west is out of its sight; the open ground south of it is in it.
    expect(seen[cellOf(8, 4)]).toBe(0)
    expect(seen[cellOf(6, 9)]).toBe(1)
  })
})
