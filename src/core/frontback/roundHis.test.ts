/**
 * day-5, 2026-12-26, who had planted fields of trees and flowers in her zoo: every place where a new animal would be fed lay on them, "The keepers' lane cuts your
 * trees and your lamp", the third time that the good place lay on her garden (D184). A lane goes round where there is a way that feeds the animal all the same, and
 * the gold square costs nothing of his own while one that is fed does not.
 */
import { expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { playRunning } from '../running/play.ts'
import { cutBy } from '../view/cutSays.ts'
import { goodSpot } from '../view/goodSpot.ts'
import { act, type Action, type Put } from './actions.ts'
import { reading } from './hand.ts'
import { N, cellOf, inParcel, isLane, newFbPark, xOf, yOf, type FbPark } from './park.ts'
import { penOptions } from './players.ts'
import { plantedOn, spotAt } from './pieces.ts'

const done = (park: FbPark, a: Action): FbPark => { const out = act(park, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.park }
const tree = (cell: number): Put => ({ kind: 'trees', spot: spotAt(xOf(cell) * 4 + 1, yOf(cell) * 4 + 1), turn: 'south', look: 0, ink: 0 })

it('goes round a long row of trees, and through it only where there is no way round', () => {
  const flat: FbPark = { ...newFbPark(1, Array.from({ length: N }, (): Terrain => 'open')), round: 2, cashM: 300, sightlines: true }
  // The lab's lane begins at its door in row 17; the pen's back looks to it from row 13, and the row of trees lies between.
  const wide = Math.max(...Array.from({ length: N }, (_, c) => (inParcel(flat, c) ? xOf(c) : 0)))
  const pen: Action = { type: 'pen', species: 'triceratops', corner: cellOf(6, 9), turn: 'north', fence: 'wire' }
  const rowOf = (from: number, to: number): FbPark => done(flat, { type: 'decor', put: Array.from({ length: to - from + 1 }, (_, i) => tree(cellOf(from + i, 15))), take: [] })
  const lost = (park: FbPark): number => park.decor!.length - (done(park, pen).decor?.length ?? 0)
  // Straight through, the row would lose one of its trees to the lane; round its end that is eight squares longer, as far as a keeper still goes.
  const row = rowOf(6, 11), after = done(row, pen), lanes = (park: FbPark): number[] => [...park.kind.keys()].filter((c) => yOf(c) === 15 && isLane(park.kind[c]!)).map(xOf)
  expect(lost(row)).toBe(0)
  expect(lanes(after)).toEqual([12])
  expect(reading(after).pens[0]!.kept).toBe(true)
  // Shut from side to side there is no way round, for the lane nor for the walk.
  expect(lost(rowOf(0, wide))).toBe(2)
})

it('marks in gold ground that costs him nothing of his own, while there is some where it is fed', () => {
  let kinds = 0, whole = 0
  for (const seed of [101, 102, 103, 104, 105, 106]) {
    let park: FbPark = { ...playRunning(seed, 'follower', { days: 7, gardens: 'none', answers: 'closed' }).run.park, cashM: 900 }
    // Trees wherever the first gold square would lay something: the place he had liked for his garden.
    const first = goodSpot(park, 'triceratops')
    if (!first) continue
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x += 2) { const out = act(park, { type: 'decor', put: [tree(first.corner + x + y * 30)], take: [] }); if (out.ok) park = out.park }
    expect(plantedOn(park).size).toBeGreaterThan(0)
    for (const species of ['triceratops', 'stegosaurus', 'gallimimus'] as const) {
      const gold = goodSpot(park, species), other = penOptions(park, [species], () => 'wire', 40, false, false).some((a) => { const o = act(park, a); return o.ok && !cutBy(park, o.park, o.laid) && reading(o.park).pens.find((p) => p.pen.id === park.nextId)!.kept })
      if (!gold?.fed || !other) continue
      kinds++
      const out = act(park, { type: 'pen', species, corner: gold.corner, turn: gold.turn, fence: 'wire' })
      if (out.ok && !cutBy(park, out.park, out.laid)) whole++
    }
  }
  expect(kinds).toBeGreaterThan(5)
  expect(whole).toBe(kinds)
}, 120_000)
