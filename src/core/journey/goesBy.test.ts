/** R371: the area of the night in which its largest animal goes by before him. Until 2026-12-28 it fell by lot on an area with no tyrannosaur in it: on 40 scripted islands he saw it in his own night on one. */
import { expect, it } from 'vitest'
import type { Journey } from '../../contract/journey.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import type { FenceKind } from '../data/frontBack.ts'
import { goesByHere } from './goesBy.ts'

type Pens = readonly (readonly [species: SpeciesId, fence?: FenceKind])[]
/** Where it is to go by in a night over the landing and these areas, in this order; `seen`: he sees it the first time it is to, or there was never a place for it. */
function where(by: readonly Pens[], seen: boolean, rode?: Journey['rode']): readonly number[] {
  const ids = (['landing', 'stables', 'high', 'aviary'] as const).slice(0, by.length + 1) as readonly HeartId[], out: number[] = []
  const isle = { areas: ids.map((id, i) => ({ id, site: { pens: (i === 0 ? [['tyrannosaurus'] as const] : by[i - 1]!).map(([species, fence = 'wire'], k) => ({ id: k + 1, species, fence })) } })) } as unknown as Pick<Isle, 'areas'>
  let goneBy = false
  for (let n = 1; n < ids.length; n++) {
    const out_ = by[n - 1]!.filter(([, fence]) => fence !== 'moat').map(([s]) => s), big = (['tyrannosaurus', 'triceratops', 'stegosaurus'] as const).find((s) => out_.includes(s))
    const here = goesByHere(isle, { areas: ids, seen: ids.slice(0, n + 1), ...(goneBy ? { goneBy: true as const } : {}), ...(rode === undefined ? {} : { rode }) }, { byRoad: true, ...(big === undefined ? {} : { bigOne: { pen: 1 as never, species: big } }) })
    if (here) { out.push(n); goneBy = seen }
  }
  return out
}
const REX: Pens = [['tyrannosaurus'], ['gallimimus']], HORNS: Pens = [['triceratops']], PLATES: Pens = [['stegosaurus']], KEPT: Pens = [['tyrannosaurus', 'moat'], ['stegosaurus']]

it('is where a tyrannosaur lives, once, and in the first area he comes to only if no other to come has one', () => {
  expect(where([REX, HORNS, HORNS], true)).toEqual([1])
  expect(where([REX, REX, HORNS], true)).toEqual([2])
  expect(where([REX, HORNS, REX], true)).toEqual([3])
  expect(where([HORNS, REX, REX], true)).toEqual([2])
  expect(where([REX], true)).toEqual([1])
})

it('is a triceratops where no tyrannosaur of his is out on his way, and nobody where there is neither', () => {
  expect(where([HORNS, HORNS, PLATES], true)).toEqual([2])
  expect(where([HORNS, KEPT, PLATES], true)).toEqual([1])
  expect(where([PLATES, KEPT, PLATES], true)).toEqual([])
})

it('is for the next one where he did not see it', () => {
  expect(where([REX, REX, REX], false)).toEqual([2, 3])
  expect(where([REX, HORNS, HORNS], false)).toEqual([1, 2, 3])
})

it('is not one that somebody rode away on (R434)', () => {
  expect(where([HORNS, HORNS], true, { species: 'triceratops', name: 'Moss', area: 'high', pen: 1 } as never)).toEqual([1])
})
