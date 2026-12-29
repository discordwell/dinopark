/** "Class 3b is here, all twenty-six of them", and three or four people stood at the rail (playtest day-4, D143, 2026-12-26). */
import { expect, it } from 'vitest'
import { areaAct, landIsle, tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { squaresUnder, statueFor } from '../../core/areas/parties.ts'
import { areaOf, type Isle, type Party } from '../../core/areas/state.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { TURNS, cellOf, cheb, penEnds, sideOf, squareCells, type FbPen } from '../../core/frontback/park.ts'
import { SH, SW } from '../../core/frontback/pieces.ts'
import { PARTY_STANDS } from '../../core/view/partyWords.ts'
import { givenComes } from '../../core/view/givenWords.ts'
import { atTheRail, partyLacks, partyRow, printOf, shipGone, viewingSides } from './partyView.ts'

it('takes the picture somebody pays with so that the pens just fill it, one or two (R419)', () => {
  const pen = (x: number, y: number): FbPen => ({ ...areaOf(islands().next().value!, 'landing')!.site.pens[0]!, corner: cellOf(x, y) })
  const a = pen(6, 6), n = sideOf(a) * M, of = (...pens: FbPen[]): { x: number; z: number; half: number } => printOf(pens)
  const one = of(a)
  expect([one.x, one.z]).toEqual([6 * M + n / 2, 6 * M + n / 2])
  // It is n * 1.41 wide on the page and half as high, in a picture 1.6 times as wide as it is high.
  expect(one.half * 1.6 * 2).toBeGreaterThan(n * Math.SQRT2)
  expect(one.half * 1.6 * 2).toBeLessThan(n * Math.SQRT2 * 1.15)
  const two = of(a, pen(12, 6))
  expect(two.x).toBeCloseTo((6 * M + n / 2 + 12 * M + n / 2) / 2, 6)
  expect(two.half).toBeGreaterThan(one.half)
  expect(two.half * 3.2).toBeLessThan((n + 6 * M) * Math.SQRT2 * 1.1)
})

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
  expect(partyLacks(at!, p)).toBe('Hazel is not in a pen')
  const said = new Set<string>()
  for (let spot = 0; spot < SW * SH; spot += 7) {
    const out = areaAct(at!, { do: 'site', area: 'landing', action: { type: 'decor', take: [], put: [{ kind: 'statue', spot, turn: 'south', look: 0, ink: 0, model: { species: 'velociraptor', name: 'Hazel' } }] } })
    if (!out.ok || statueFor(out.isle, p)) continue
    const far = Math.min(...squaresUnder({ kind: 'statue', spot, turn: 'south' }).map((c) => cheb(c, front)))
    said.add(partyLacks(out.isle, p))
    expect(partyLacks(out.isle, p)).toBe(far <= 6 ? `Hazel’s statue is ${far} squares from Bramble’s guest side: 3 at most` : 'Hazel is not in a pen')
  }
  expect(said.size).toBeGreaterThan(1)
  // 51 of the strangers' pictures, 2026-12-29: "does not know which side is the front". A click on the goal marks it, as long as the pen is wide, on the side its guests stand.
  const goal = viewingSides({ ...at!, party: p })!
  expect([goal.area, goal.cells.length, new Set(goal.cells).size]).toEqual(['landing', sideOf(pen), sideOf(pen)])
  expect(goal.cells).toContain(front)
  expect(goal.cells.filter((c) => squareCells(pen.corner, sideOf(pen))!.includes(c))).toEqual([])
  expect(viewingSides({ ...at!, party: { ...p, how: 'loop' } })).toBeNull()
})

// 42, 43, 54 of the strangers' pictures, 2026-12-29: all four took what was agreed for a goal still to be met.
it('has what he said yes to as agreed, before its month and in it, and says of a thing how many there are', () => {
  const isle = islands().next().value!, who = [isle.areas[0]!.site.pens[0]!.who!]
  const visit = (day: number): Isle => ({ ...isle, day, party: { kind: 'rail', nth: 0, on: 1, by: 6, paysM: 7, costM: 1, who, yes: true } })
  expect(partyRow(visit(3))).toMatchObject({ agreed: true, text: expect.stringMatching(/^Private visit to Moss in \w+$/) })
  expect(partyRow(visit(5))).toMatchObject({ agreed: true, text: 'Private visit to Moss this month' })
  const sets = partyRow({ ...isle, party: { kind: 'sets', nth: 0, on: 1, by: 6, paysM: 4, costM: 0, who, sets: { piece: 'lamp', n: 5, at: 'pen' }, said: 'again:day:1' } })!
  expect(sets.text).toMatch(/^5 lamps at Moss’s pen by the end of \w+: 0 of 5$/)
  expect(sets.missing).toBeUndefined()
})

/** day-7, 2026-12-27 (D399): "'My ship'-guest still there an hour after the ship", which the cruise line had said it was sending back for them. */
it('whoever missed the boat goes with the one that is sent back', () => {
  let some = 0
  for (const isle of islands()) {
    const on: Isle = { ...isle, given: [], parties: [{ kind: 'sets', day: isle.day + 1, how: 'met', who: [isle.areas[0]!.site.pens[0]!.who!], said: 'great:cruise' }] }, site = areaOf(on, 'landing')!.site
    const there = (gone: boolean, i = on): number => atTheRail(i, 'landing', site, 3, gone).length
    if (!there(false)) continue
    some++
    expect(there(false)).toBe(11)
    // Gone with it, and not there again the next month.
    expect([there(true), there(false, { ...on, day: on.day + 1 })]).toEqual([0, 0])
  }
  expect(some).toBeGreaterThan(5)
  expect([shipGone(null, 900), shipGone(500, 500 + 100), shipGone(500, 500 + 200)]).toEqual([false, false, true])
})

it('has as many at a rail as the letter says, in the month it says so', () => {
  let rails = 0, all = 0
  for (const isle of islands()) {
    const g = { ...isle.given![0]!, came: true as const }, on: Isle = { ...isle, day: g.on, given: [g] }, site = areaOf(on, 'landing')!.site
    expect(givenComes(g, 'Moss')).toBe('The school class is here to see Moss.')
    const there = atTheRail(on, 'landing', site, 3)
    rails++
    if (there.filter((w) => w.size !== undefined).length === 26 && there.length === 27) all++
    expect(atTheRail({ ...on, day: g.on + 1 }, 'landing', site, 3)).toEqual([])
    // With the rail theirs for a month they are there as well, and not twice.
    const p = { kind: 'rail' as const, nth: 0, on: g.on, by: g.on + 1, paysM: 1, costM: 1, who: [g.who!], yes: true as const, friend: { kind: 'class' as const, nth: 0 } }
    expect(atTheRail({ ...on, party: p }, 'landing', site, 3)).toHaveLength(Math.min(there.length, PARTY_STANDS(p).all))
  }
  expect(rails).toBeGreaterThan(10)
  // Where the ground before a small pen is built up some of them stand behind it, out of sight.
  expect(all / rails).toBeGreaterThan(0.8)
})
