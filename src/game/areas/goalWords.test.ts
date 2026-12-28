/** What somebody would have him do stands alone in the book of goals, with nothing round it that says what "it" or "here" is (the coordinator, 2026-12-28: "Sights on a loop nothing crosses: 0 of 4" is a riddle). */
import { expect, it } from 'vitest'
import { WISHES, type WishId } from '../../core/data/areas.ts'
import { QUIET } from '../../core/view/partyWords.ts'
import { WISH_SHORT_NOW } from './areasWords.ts'
import { partyPicture } from './partyPictures.ts'
import type { Where } from '../../core/areas/where.ts'

const shelf: Where = { on: 'shelf', shelf: 'build', tile: null }
const all = Object.values(WISHES).flat().map(({ id }) => [id, WISH_SHORT_NOW(id as WishId, shelf, 'The landing')] as const)

it('points at nothing that is not said in it, and names the zone', () => {
  expect(all.filter(([, says]) => /\b(it|them|they|here|there|this|these)\b/i.test(says.replace(/ across it$/, '')))).toEqual([])
  expect(WISH_SHORT_NOW('threeStars', shelf, 'The landing')).toBe('Animals at the landing with three stars')
  expect(WISH_SHORT_NOW('lodgeBeds', shelf, 'Zoo 2')).toBe('A resort at Zoo 2, away from the guns')
})
it('has a picture of everybody who wants it quiet, for none of them asks after an animal', () => {
  for (const { from } of QUIET) expect(partyPicture(from), from).toContain('<svg')
})
