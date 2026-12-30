/** The fifth jobs, 2026-12-30: a tile said $8.0M, and at every place the animal cost $11M and more, for the ways to it; "The price said first is the price paid." */
import { expect, it } from 'vitest'
import { fitCorners } from './fits.ts'
import { leastOf, ownM, type Sought } from './leastOn.ts'
import { playIsle } from './play.ts'
import { choiceOn } from './servedOn.ts'
import { landingZoo } from './zoo.ts'
import type { AreaAct } from './acts.ts'
import type { Isle } from './state.ts'
import { leastNow } from '../frontback/least.ts'
import { TURNS } from '../frontback/park.ts'
import { taken } from '../frontback/serves.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { HeartId } from '../data/areas.ts'

const isle: Isle = { ...playIsle(1, landingZoo(1), 'squares', 4, { breeds: 'none' }).isle, cashM: 900 }
const sought = (area: HeartId, species: SpeciesId): Sought => ({ part: { pen: species }, ignore: -1, act: (corner, turn): AreaAct => ({ do: 'site', area, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) })

it('is found at no place of the zone for less, is found at one, and is more than the animal alone where a way has to be laid', () => {
  let dearer = 0, asked = 0
  for (const area of isle.areas.slice(0, 2)) for (const species of ['stegosaurus', 'triceratops'] as const) {
    const s = sought(area.id, species), least = leastNow(leastOf(isle, area.id, s)!)
    if (least === null) continue
    let found = Infinity
    for (const turn of TURNS) for (const [i, corner] of fitCorners(area, s.part, turn).entries()) {
      if (i % 3) continue
      const c = choiceOn(isle, s.act(corner, turn), true)
      for (const w of [c?.first, c?.back]) if (w?.costs.fed) { asked++; found = Math.min(found, w.costs.priceM) }
    }
    expect(found, `${species} in ${area.id}`).toBeGreaterThanOrEqual(least - 1e-6)
    if (least > ownM(isle, s) + 0.05) dearer++
  }
  expect(asked).toBeGreaterThan(20)
  expect(dearer).toBeGreaterThan(0)
})

it('lies in the hand the plain way first, and after that the way he chose last, whatever is usual', () => {
  let two = 0
  for (const area of isle.areas) for (const turn of TURNS) for (const corner of fitCorners(area, { pen: 'triceratops' }, turn).slice(0, 12)) {
    const c = choiceOn(isle, sought(area.id, 'triceratops').act(corner, turn), true)
    if (!c?.first || !c.back) continue
    two++
    expect(taken(c, undefined, 900, 'back')).toBe(c.back)
    expect(taken(c, undefined, 900, 'first')).toBe(c.first)
    // Where he has the money for the plain one alone it is that, unless he has just pressed for the other.
    if (c.first.costs.priceM > c.back.costs.priceM + 0.1) { const purse = c.back.costs.priceM + 0.05; expect(taken(c, undefined, purse, 'first')).toBe(c.back); expect(taken(c, 'first', purse, 'back')).toBe(c.first) }
  }
  expect(two).toBeGreaterThan(5)
})
