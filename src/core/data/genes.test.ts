/** What an animal is born with (R290): two copies of each trait, one from each parent, and what they come to. */
import { describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import { createRng } from '../rng.ts'
import { FB_SPECIES } from './frontBack.ts'
import { TRAITS, bornCoat, bornWith, chances, childOf, coatCopies, copiesOf, eggsMay, genesOf, lacksOf, lookKey, lookOf, ofItsKind, shareMet, shown, statsOf, withCopies, type Genes } from './genes.ts'

const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
const tail: Genes = { marking: ['stripes', null] }

describe('a pair of tail tips', () => {
  it('gives one egg in four striped all over, two a tail tip and one plain', () => {
    const rng = createRng(3).fork('eggs'), n = { 0: 0, 1: 0, 2: 0 }
    for (let i = 0; i < 4000; i++) n[(shown(childOf(tail, tail, rng), 'marking')[0]?.n ?? 0) as 0 | 1 | 2]++
    expect([n[0], n[1], n[2]].map((x) => Math.round(x / 200) / 5)).toEqual([1, 2, 1].map((x) => x))
    expect(chances(tail, tail, 'marking')).toEqual([['stripes', 'stripes'], ['stripes', null], [null, 'stripes'], [null, null]])
    expect(shareMet({ marking: ['stripes', 'stripes'] }, tail, tail)).toBe(0.25)
    // A plain mate never gives it; a striped one gives every egg a tail tip.
    expect(shareMet({ marking: ['stripes', 'stripes'] }, tail, {})).toBe(0)
    expect(shareMet({ marking: ['stripes', null] }, { marking: ['stripes', 'stripes'] }, {})).toBe(1)
  })

  it('falls trait by trait, each by itself', () => {
    const a: Genes = { marking: ['stripes', null], size: ['big', null] }
    expect(shareMet({ marking: ['stripes', 'stripes'], size: ['big', 'big'] }, a, a)).toBe(1 / 16)
  })
})

/** day-2, 2026-12-25: the pair's sheet promised yellow young with red backs whichever parent he painted red, and one of the first three came red with a yellow back. */
it('shows on a pair\u2019s sheet what the nest gives, a coat both ways round', () => {
  const rng = createRng(4).fork('coats'), pairs: readonly (readonly [Genes, Genes])[] = [[{ coat: ['ochre', 'ochre'] }, { coat: ['rust', 'rust'] }], [{ coat: ['ochre', null] }, { coat: ['rust', 'rust'] }], [{ coat: ['ochre', null] }, {}]]
  for (const [a, b] of pairs) {
    const may = eggsMay(a, b, 'coat'), key = (p: unknown): string => JSON.stringify(p), n = new Map<string, number>()
    for (let i = 0; i < 4000; i++) { const k = key(copiesOf(childOf(a, b, rng), 'coat')); n.set(k, (n.get(k) ?? 0) + 1) }
    expect([...n.keys()].sort()).toEqual([...new Set(may.map(key))].sort())
    for (const [k, times] of n) expect(times / 4000).toBeCloseTo(may.filter((p) => key(p) === k).length / may.length, 1)
  }
})

describe('what a bought animal is born with', () => {
  it('is a little of something of its own kind, never two copies, and the same for the same seed and key', () => {
    let plain = 0, all = 0
    for (const s of KINDS) for (let key = 0; key < 60; key++) {
      const g = bornWith(7, key, s)
      expect(bornWith(7, key, s)).toEqual(g)
      all++
      if (!Object.keys(g).length) plain++
      for (const t of TRAITS) for (const { copy, n } of shown(g, t)) { expect(n).toBe(1); expect(ofItsKind(s, t)).toContain(copy); expect(t).not.toBe('coat') }
    }
    expect(plain / all).toBeLessThan(0.25)
  })

  it('reads an old coat into its record, and says it back as it was written', () => {
    expect(genesOf({ species: 'triceratops', coat: 'moss' }, 1, 4).coat).toEqual(['moss', 'moss'])
    for (const coat of ['moss', 'moss+rust', '+rust', 'rust+']) expect(bornCoat({ coat: coatCopies(coat)! })).toBe(coat)
    expect(bornCoat({})).toBeUndefined()
    // A record already there is not read again from its paint.
    expect(genesOf({ species: 'triceratops', coat: 'moss', genes: {} }, 1, 4)).toEqual({})
  })
})

describe('what two parents of two coats give', () => {
  it('is the body of one and the back of the other', () => {
    const rng = createRng(5).fork('coats'), seen = new Set<string>()
    for (let i = 0; i < 60; i++) seen.add(bornCoat(childOf({ coat: ['moss', 'moss'] }, { coat: ['rust', 'rust'] }, rng)) ?? '')
    expect([...seen].sort()).toEqual(['moss+rust', 'rust+moss'])
    expect(shareMet({ coat: ['moss', 'rust'] }, { coat: ['moss', 'moss'] }, { coat: ['rust', 'rust'] })).toBe(0.5)
  })
})

describe('an animal against the usual one', () => {
  it('has figures within a quarter, less than half of them for one copy, and none for two that pull apart', () => {
    const two = statsOf('triceratops', { size: ['big', 'big'] }, false), one = statsOf('triceratops', { size: ['big', null] }, false)
    // What it eats goes by half; whom it draws by less, for people come for what they can see (R311).
    expect(one.food - 1).toBeCloseTo((two.food - 1) / 2, 9)
    expect(one.guests).toBeGreaterThan(1)
    expect(one.guests - 1).toBeLessThan((two.guests - 1) / 2)
    expect(statsOf('triceratops', { size: ['big', 'small'] }, false)).toEqual(statsOf('triceratops', {}, false))
    expect(statsOf('triceratops', { size: ['small', 'small'] }, false).pen).toBe(1)
    expect(statsOf('velociraptor', { temper: ['fierce', 'fierce'] }, true).guests).toBeGreaterThan(statsOf('triceratops', { temper: ['fierce', 'fierce'] }, false).guests)
    expect(statsOf('triceratops', { brood: ['red', 'red'] }, false)).toMatchObject({ eggs: 4, keep: 2 })
  })

  it('is drawn from one record: its own crown taller, another kind\'s grown', () => {
    const g: Genes = { crown: ['frill', 'frill'], marking: ['stripes', 'mask'] }
    expect(lookOf('triceratops', g).crowns).toEqual([{ what: 'frill', n: 2, own: true }])
    expect(lookOf('velociraptor', g).crowns).toEqual([{ what: 'frill', n: 2, own: false }])
    expect(lookOf('velociraptor', g).markings).toEqual([{ what: 'stripes', n: 1 }, { what: 'mask', n: 1 }])
    // Whichever parent gave which, one body has one key.
    expect(lookKey({ marking: ['stripes', 'mask'] })).toBe(lookKey({ marking: ['mask', 'stripes'] }))
    expect(withCopies(g, 'crown', [null, null])).toEqual({ marking: ['stripes', 'mask'] })
  })

  it('lacks of what is wanted one for each copy that is not there', () => {
    const want: Genes = { marking: ['stripes', 'stripes'], size: ['small', 'small'] }
    expect(lacksOf(want, {})).toBe(4)
    expect(lacksOf(want, { marking: [null, 'stripes'], size: ['small', 'small'] })).toBe(1)
    // A trait nobody named may be anything.
    expect(lacksOf(want, { marking: ['stripes', 'stripes'], size: ['small', 'small'], temper: ['fierce', 'fierce'] })).toBe(0)
    expect(copiesOf(undefined, 'glow')).toEqual([null, null])
  })
})
