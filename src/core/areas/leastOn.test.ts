/** The fifth jobs, 2026-12-30: a tile said $8.0M, and at every place the animal cost $11M and more, for the ways to it; "The price said first is the price paid." */
import { expect, it } from 'vitest'
import { fitCorners } from './fits.ts'
import { leastOf, ownM, type Sought } from './leastOn.ts'
import { playIsle } from './play.ts'
import { choiceOn, costsOn, servedSo } from './servedOn.ts'
import { landingZoo } from './zoo.ts'
import type { AreaAct } from './acts.ts'
import type { Isle } from './state.ts'
import { leastNow } from '../frontback/least.ts'
import { TURNS } from '../frontback/park.ts'
import { PAYS_IN, monthsOf, taken } from '../frontback/serves.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { HeartId } from '../data/areas.ts'
import { FB_BUILDING } from '../data/frontBack.ts'
import { firstWith } from '../testing/isleWith.ts'

const sought = (area: HeartId, species: SpeciesId): Sought => ({ part: { pen: species }, ignore: -1, act: (corner, turn): AreaAct => ({ do: 'site', area, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) })
/** An island with places enough in its first two zones where a triceratops is fed, one way or the other. */
const isle: Isle = firstWith(2, (n) => {
  const on = { ...playIsle(n, landingZoo(n), 'squares', 4, { breeds: 'none' }).isle, cashM: 900 }
  const fed = on.areas.slice(0, 2).flatMap(({ id, ...a }) => TURNS.flatMap((t) => fitCorners({ id, ...a }, { pen: 'triceratops' }, t).filter((c) => { const w = choiceOn(on, sought(id, 'triceratops').act(c, t), true); return w?.first?.costs.fed && w.back?.costs.fed })))
  return fed.length > 15 ? on : null
})

it('is found at no place of the zone for less, is found at one, and is more than the animal alone where a way has to be laid', () => {
  let dearer = 0, asked = 0
  for (const area of isle.areas.slice(0, 2)) for (const species of ['stegosaurus', 'triceratops'] as const) {
    const s = sought(area.id, species), least = leastNow(leastOf(isle, area.id, s)!)
    if (least === null) continue
    let found = Infinity
    for (const turn of TURNS) for (const corner of fitCorners(area, s.part, turn)) {
      const c = choiceOn(isle, s.act(corner, turn), true)
      for (const w of [c?.first, c?.back]) if (w?.costs.fed) { asked++; found = Math.min(found, w.costs.priceM) }
    }
    expect(found, `${species} in ${area.id}`).toBeGreaterThanOrEqual(least - 1e-6)
    if (least > ownM(isle, s) + 0.05) dearer++
  }
  expect(asked).toBeGreaterThan(20)
  expect(dearer).toBeGreaterThan(0)
})

// Seen by tools/areas/twoRules.ts: every house had the yard's price, and a station said "from $6.0M" where $8.0M is paid.
it('knows each house by its own price', () => {
  for (const kind of ['yard', 'station'] as const) {
    const s: Sought = { part: { building: true }, ignore: -1, act: (corner, turn) => ({ do: 'site', area: isle.areas[0]!.id, action: { type: 'building', kind, corner, turn } }) }
    expect(ownM(isle, s)).toBe(FB_BUILDING[kind].priceM)
    expect(leastNow(leastOf(isle, isle.areas[0]!.id, s)!)).toBeGreaterThanOrEqual(FB_BUILDING[kind].priceM)
  }
})

it('lies in the hand the way that is the better by the months it takes to pay, and both are there wherever a pen can be fed both ways', () => {
  let two = 0, dug = 0
  for (const area of isle.areas) for (const turn of TURNS) for (const corner of fitCorners(area, { building: true }, turn).slice(0, 60)) {
    const c = choiceOn(isle, { do: 'site', area: area.id, action: { type: 'building', kind: 'yard', corner, turn } }, true)
    if (!c?.first || !c.back) continue
    if (taken(c, undefined, 900) === c.first) dug++
  }
  expect(dug).toBeGreaterThan(0)
  for (const area of isle.areas) for (const turn of TURNS) for (const corner of fitCorners(area, { pen: 'triceratops' }, turn).slice(0, 12)) {
    const c = choiceOn(isle, sought(area.id, 'triceratops').act(corner, turn), true)
    // "No choice between road and tunnel was offered" where nobody could walk round it (a newcomer, 2026-12-31).
    const by = (way: 'back' | 'tunnel') => costsOn(isle, area.id, servedSo(sought(area.id, 'triceratops').act(corner, turn), { way })!, area.site.nextId)?.fed
    if (by('back') && by('tunnel')) { expect(c?.first).not.toBeNull(); expect(c?.back).not.toBeNull() }
    if (!c?.first || !c.back) continue
    two++
    expect(taken(c, undefined, 900)).toBe(monthsOf(c.first.costs, c.back.costs) <= PAYS_IN ? c.first : c.back)
    // Where he has the money for the plain one alone it is that, unless he has just pressed for the other.
    if (c.first.costs.priceM > c.back.costs.priceM + 0.1) { const purse = c.back.costs.priceM + 0.05; expect(taken(c, undefined, purse)).toBe(c.back); expect(taken(c, 'first', purse)).toBe(c.first) }
  }
  expect(two).toBeGreaterThan(5)
})
