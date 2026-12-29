/** Lines of the island that said something untrue, or nothing, found as every line of the game was judged (2026-12-28): what each cost a player stands beside it. */
import { expect, it } from 'vitest'
import { keptBack, mayGo } from '../../core/areas/orders.ts'
import type { Order, Range } from '../../core/areas/state.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { isHunter } from '../../core/areas/hatchery.ts'
import { landIsle } from '../../core/areas/acts.ts'
import { herdSaleHtml } from './areasUi.ts'
import { SAFER } from './areasWords.ts'
import { familyHtml, ordersHtml } from './breedUi.ts'
import { figuresOf } from './breedWords.ts'

const plain = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

it('a security station blames safety for no guest its ground costs', () => {
  expect(SAFER(3, 6)).toBe('Safety 3 → 6/10')
  expect(SAFER(3, 6, -1)).toBe('Safety 3 → 6/10: 1 fewer guest')
})

it('the button that sells of a herd says how many it sells: "Sell − 1 + All 37 +$0.5M" sold one', () => {
  const herd = { id: 1, prey: { kind: 'gallimimus', n: 37 }, pack: null, keep: null } as unknown as Range
  expect(plain(herdSaleHtml(herd, 'prey', undefined, false))).toMatch(/All 37 Sell 1 \+\$/)
  expect(plain(herdSaleHtml(herd, 'prey', 37, false))).toMatch(/All 37 Sell 37 \+\$/)
})

it('an animal he has named fits an order and is not offered for it: the order says so', () => {
  const genes = { size: ['small', 'small'] } as const, order: Order = { key: 7, id: 'small', whom: 'any', wants: [['size', 'small']] }
  const isle = landIsle(1, { cashM: 100, crates: [{ species: 'triceratops', name: 'Cas', genes }] }), his = { ...isle, bred: { ...isle.bred, got: [{ who: isle.crates[0]!.who!, day: 0, want: { species: 'triceratops' as const, name: 'Cas', genes } }] } }
  expect([mayGo(isle, order).length, keptBack(isle, order)]).toEqual([1, undefined])
  expect(mayGo(his, order)).toEqual([])
  const row = (kept: string | null): string => plain(ordersHtml([{ o: order, picture: null, drawn: null, kept, who: [] }], null))
  expect(row(keptBack(his, order)!.name)).toContain('Cas fits, but')
  expect(row(null)).not.toContain('Cas')
})

it('a small animal is promised a smaller pen only where its pen is smaller', () => {
  const small = { size: ['small', 'small'] } as const, less = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => figuresOf(s, small, isHunter(s)).find((f) => f.key === 'pen')!.way < 0)
  expect(less).toEqual((Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].side > 3))
})

it('over the family of one kind stand the breeds of that kind and no other', () => {
  const breeds = (['triceratops', 'diplodocus'] as const).map((species) => ({ breed: { species, name: species === 'triceratops' ? 'TRIO' : 'DREAM', shows: [['size', 'small']] as const }, n: 1 }))
  const page = familyHtml([], null, breeds, '', () => null, ['triceratops', 'diplodocus'], 'diplodocus', false)
  expect(page).toContain('DREAM')
  expect(page).not.toContain('TRIO')
})
