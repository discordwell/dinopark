import { describe, expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { H, W, newFbPark, squareCells } from '../frontback/park.ts'
import { placing } from '../frontback/view.ts'
import { playGame } from '../frontback/play.ts'
import { fitsOf, ownerMoment } from './fbView.ts'

describe("the owner's three lines (R118 (5))", () => {
  it('the cloning line belongs to the first look at the animals, before the first pen', () => {
    expect(ownerMoment(newFbPark(4))).toBe('clone')
  })

  it('"Personally I recommend..." comes with the first hunters on sale, and not before', () => {
    const park = newFbPark(4)
    expect(ownerMoment({ ...park, round: 1, pens: [] })).toBeNull()
    const huntersRound = Math.min(...Object.values(FB_SPECIES).filter((s) => s.tags.includes('hunter')).map((s) => s.round))
    expect(ownerMoment({ ...park, round: huntersRound, cashM: 100 })).toBe('expect')
  })

  it('"Underwhelmed?" comes once a large predator stands', () => {
    const end = [1, 2, 3, 4, 5, 6].map((s) => playGame(s, 'optimiser').park).find((p) => p.pens.some((x) => FB_SPECIES[x.species].large))
    expect(end).toBeDefined()
    expect(ownerMoment(end!)).toBe('underwhelmed')
  })
})

describe('the ground a held part fits on', () => {
  it('is every cell of every square the part may be placed on, and no other', () => {
    const park = newFbPark(16)
    const part = { type: 'pen', species: 'triceratops', fence: 'wire' } as const
    const lit = new Set(fitsOf(park, { kind: 'part', part }, 'south'))
    const covered = new Set<number>()
    for (let corner = 0; corner < W * H; corner++) {
      if (act(park, placing(part, corner, 'south')).ok) for (const c of squareCells(corner, 4) ?? []) covered.add(c)
    }
    expect(covered.size).toBeGreaterThan(0)
    expect(lit).toEqual(covered)
  })
})
