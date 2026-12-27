/** 520 (playtest far-10, 2026-12-27): two pens of one kind had the same picture on their doors, and he came up at the wrong one. */
import { expect, it } from 'vitest'
import { nthOfKind } from './animal.ts'

const pen = (id: number, species: 'triceratops' | 'stegosaurus', kind: 'pen' | 'ground' = 'pen') => ({ id, species, kind })

it('numbers the animals of a kind that stands more than once, the same whoever asks and in whatever order, and no other', () => {
  const pens = [pen(7, 'triceratops'), pen(3, 'stegosaurus'), pen(2, 'triceratops'), pen(9, 'triceratops', 'ground')]
  expect(pens.map((p) => nthOfKind(pens, p))).toEqual([2, null, 1, null])
  expect([...pens].reverse().map((p) => nthOfKind([...pens].reverse(), p))).toEqual([null, 1, null, 2])
})
