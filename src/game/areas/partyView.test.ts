/** "Class 3b is here, all twenty-six of them", and three or four people stood at the rail (playtest day-4, D143, 2026-12-26). */
import { expect, it } from 'vitest'
import { areaAct, landIsle, tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { TURNS, cellOf } from '../../core/frontback/park.ts'
import { PARTY_SAYS, PARTY_STANDS } from '../../core/view/partyWords.ts'
import { givenComes } from '../../core/view/givenWords.ts'
import { atTheRail } from './partyView.ts'

/** An island with Moss set down where it is seen from a path, some places of each island. */
function* islands(): Generator<Isle> {
  for (const seed of [1, 2, 3]) for (const species of ['gallimimus', 'triceratops', 'tyrannosaurus'] as const) {
    const isle: Isle = { ...landIsle(seed, { cashM: 900, crates: [{ species, name: 'Moss' }], given: [{ kind: 'class', nth: 0, species, name: 'Moss' }] }), cashM: 900 }
    let n = 0
    for (let y = 5; y < 17 && n < 2; y += 3) for (let x = 9; x < 25 && n < 2; x += 4) for (const turn of TURNS) {
      const act: AreaAct = { do: 'uncrate', area: 'landing', crate: isle.crates[0]!.key, corner: cellOf(x, y), turn }, out = areaAct(isle, act)
      if (!out.ok || !tryAct(isle, act).ok) continue
      n++
      yield out.isle
      break
    }
  }
}

it('has as many at a rail as the letter says, on the day it says so', () => {
  let rails = 0, all = 0
  for (const isle of islands()) {
    const g = { ...isle.given![0]!, came: true as const }, on: Isle = { ...isle, day: g.on, given: [g] }, site = areaOf(on, 'landing')!.site
    expect(givenComes(g, 'Moss')).toContain('twenty-six')
    const there = atTheRail(on, 'landing', site, 3, true)
    rails++
    if (there.filter((w) => w.size !== undefined).length === 26 && there.length === 27) all++
    expect(atTheRail({ ...on, day: g.on + 1 }, 'landing', site, 3, true)).toEqual([])
    // With the rail theirs for a day they are there as well, and not twice.
    const p = { kind: 'rail' as const, nth: 0, on: g.on, by: g.on + 1, paysM: 1, costM: 1, who: [g.who!], yes: true as const, friend: { kind: 'class' as const, nth: 0 } }
    expect(PARTY_SAYS(p, ['Moss'])).toContain('twenty-six')
    expect(atTheRail({ ...on, party: p }, 'landing', site, 3, true)).toHaveLength(Math.min(there.length, PARTY_STANDS(p).all))
  }
  expect(rails).toBeGreaterThan(10)
  // Where the ground before a small pen is built up some of them stand behind it, out of sight.
  expect(all / rails).toBeGreaterThan(0.8)
})
