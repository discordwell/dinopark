/** "Class 3b is here, all twenty-six of them", and three or four people stood at the rail (playtest day-4, D143, 2026-12-26). */
import { expect, it } from 'vitest'
import { areaAct, landIsle, tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { squaresUnder, statueFor } from '../../core/areas/parties.ts'
import { areaOf, type Isle, type Party } from '../../core/areas/state.ts'
import { TURNS, cellOf, cheb, penEnds } from '../../core/frontback/park.ts'
import { SH, SW } from '../../core/frontback/pieces.ts'
import { PARTY_SAYS, PARTY_STANDS } from '../../core/view/partyWords.ts'
import { givenComes } from '../../core/view/givenWords.ts'
import { atTheRail, partyLacks } from './partyView.ts'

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

/** day-7 (D359, D370): a golden Hazel stood by Bramble for the photographer, and his row spoke of the living Hazel alone. */
it('says of a statue he has set for one of two how far it is, and of the animals where none is meant for it', () => {
  const isle: Isle = { ...landIsle(3, { cashM: 900, crates: [{ species: 'triceratops', name: 'Bramble' }, { species: 'velociraptor', name: 'Hazel' }] }), cashM: 900 }
  let at: Isle | null = null
  for (let c = 0; c < 600 && !at; c++) for (const turn of TURNS) { const out = areaAct(isle, { do: 'uncrate', area: 'landing', crate: isle.crates[0]!.key, corner: c, turn }); if (out.ok && penEnds(out.isle.areas[0]!.site.pens[0]!).front % 30 > 12) { at = out.isle; break } }
  const pen = at!.areas[0]!.site.pens[0]!, front = penEnds(pen).front, p: Party = { kind: 'sees', nth: 0, on: 1, by: 4, paysM: 12, costM: 3, how: 'rail', who: isle.crates.map((c) => c.who!) }
  expect(partyLacks(at!, p)).toBe('Hazel is in no pen yet')
  const said = new Set<string>()
  for (let spot = 0; spot < SW * SH; spot += 7) {
    const out = areaAct(at!, { do: 'site', area: 'landing', action: { type: 'decor', take: [], put: [{ kind: 'statue', spot, turn: 'south', look: 0, ink: 0, model: { species: 'velociraptor', name: 'Hazel' } }] } })
    if (!out.ok || statueFor(out.isle, p)) continue
    const far = Math.min(...squaresUnder({ kind: 'statue', spot, turn: 'south' }).map((c) => cheb(c, front)))
    said.add(partyLacks(out.isle, p))
    expect(partyLacks(out.isle, p)).toBe(far <= 6 ? `Hazel’s statue is ${far} squares from Bramble’s rail: 3 at most` : 'Hazel is in no pen yet')
  }
  expect(said.size).toBeGreaterThan(1)
})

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
