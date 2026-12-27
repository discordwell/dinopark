/** day-7, 2026-12-27 (D398), of the third clutch of one pair: "the lamp was only the same three sentences in another order" (its picture 5165). */
import { expect, it } from 'vitest'
import { TRAITS, type Genes } from '../../core/data/genes.ts'
import { broods } from '../../core/areas/broods.ts'
import { clutches, pairOn, settled } from '../../core/testing/nursery.ts'
import { clutchNth, eggsSay } from './eggWords.ts'

/** Bramble and Moss's three, again and again. */
const SMALL: Genes = { size: ['small', null], marking: ['stripes', 'stripes'] }, LEAN: Genes = { build: ['lean', null], voice: ['deep', null], marking: ['stripes', 'stripes'], coat: ['ochre', null] }
const three = [{ genes: LEAN }, { genes: SMALL }, { genes: SMALL }], NAMED = ['size', 'coat', 'marking', 'voice', 'build'] as const

it('has something else to say of each egg, and for ten clutches nothing of it again', () => {
  const last = new Map<string, number>()
  for (let nth = 1; nth <= 60; nth++) {
    const says = eggsSay(nth, three, NAMED)
    expect(says).toHaveLength(3)
    expect(new Set(says).size).toBe(3)
    for (const s of says) { expect(s).toBeTruthy(); expect(nth - (last.get(s!) ?? -Infinity), s!).toBeGreaterThanOrEqual(10); last.set(s!, nth) }
    expect(eggsSay(nth, three, NAMED)).toEqual(says)
  }
})

it('says of what an egg has only where it has it, and of a trait nobody has a word for yet nothing', () => {
  const all = (genes: Genes, named: readonly (typeof TRAITS)[number][]): string => Array.from({ length: 10 }, (_, n) => eggsSay(n, [{ genes }], named)[0]).join(' ')
  expect(all({}, TRAITS)).not.toMatch(/stripes|spots|kick|squeak|throat|yolk|lunch/)
  expect(all(LEAN, TRAITS)).toMatch(/yolk/)
  expect(all(LEAN, TRAITS)).toMatch(/cup rattles/)
  expect(all(LEAN, [])).not.toMatch(/yolk|cup|lunch|stripes/)
})

it('knows which clutch of the island it is, though others lie there', () => {
  let isle = { ...settled(pairOn('triceratops', {}, {})), day: 9 }
  isle = { ...isle, bred: { ...isle.bred, clutches: 6 } }
  const seen = new Map<number, number>()
  for (let i = 0; i < 400 && seen.size < 4; i++) {
    isle = { ...isle, ...broods(isle).isle, cashM: 900 }
    for (const c of clutches(isle)) { const n = clutchNth(isle, c); expect(seen.get(c.key) ?? n).toBe(n); seen.set(c.key, n) }
  }
  expect([...seen.values()]).toEqual([7, 8, 9, 10].slice(0, seen.size))
  expect(seen.size).toBeGreaterThan(1)
})
