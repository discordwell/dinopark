/**
 * The ways the game lays by itself keep to the rule of the path he pulls: beside a staff path, and over it once, straight, on a bridge. Of 79 squares of both on ten islands 51 were a flat walk along the top of a staff path, with a gate "STAFF ONLY"
 * at its end (2026-12-31; counted by tools/areas/overStaff.ts).
 */
import { describe, expect, it } from 'vitest'
import { act, type Action } from './actions.ts'
import { bridgesOf } from './bridge.ts'
import { reading } from './hand.ts'
import { KIND, W, cellOf, draftOf, isPath, newFbPark, ringOf, sideOf, type FbPark } from './park.ts'
import { fieldOf, layRoute, routeTo, wayTo } from './ways.ts'

const flat = (): FbPark => ({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1000 })
const lies = (park: FbPark, of: 'path' | 'lane', cells: readonly number[]): FbPark => {
  const kind = park.kind.slice(), parent = (of === 'path' ? park.pathParent : park.laneParent).slice()
  for (const c of cells) { kind[c] = of === 'path' ? KIND.path : KIND.lane; parent[c] = -1 }
  return { ...park, kind, ...(of === 'path' ? { pathParent: parent } : { laneParent: parent }) }
}
const row = (y: number, from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => cellOf(from + i, y))
const both = (park: FbPark): number[] => [...park.kind.keys()].filter((c) => park.kind[c] === KIND.under)
const laid = (park: FbPark, mode: 'path' | 'lane', to: number): FbPark => { const draft = draftOf(park), way = wayTo(draft, mode, to)!; layRoute(draft, mode, way); return draft }

describe('a way the game lays', () => {
  /** A pass one square wide with a way of the one kind in it, and a way round it through a pond that crosses that once and is a little dearer. */
  const pass = (there: 'path' | 'lane'): FbPark => {
    const from = cellOf(6, 8), open = new Set([...row(8, 6, 12), ...row(4, 5, 13), ...[5, 6, 7, 8].map((y) => cellOf(5, y)), ...[5, 6, 7, 8].map((y) => cellOf(13, y)), ...[1, 2, 3, 5, 6, 7].map((y) => cellOf(9, y))])
    const park = { ...flat(), terrain: flat().terrain.map((_, c) => (row(4, 6, 7).includes(c) || c === cellOf(11, 4) ? 'water' as const : open.has(c) ? 'open' as const : 'ridge' as const)) }
    return lies(lies(park, there, [...row(8, 7, 11), ...[1, 2, 3, 4, 5, 6, 7].map((y) => cellOf(9, y))]), there === 'lane' ? 'path' : 'lane', [from])
  }
  it('goes round a staff path that lies along its way, and a staff path so round a walk, and crosses it on a bridge', () => {
    for (const [mode, there] of [['path', 'lane'], ['lane', 'path']] as const) {
      const park = laid(pass(there), mode, cellOf(12, 8)), over = both(park)
      expect(over, mode).toEqual([cellOf(9, 4)])
      expect([...bridgesOf(park).keys()], mode).toEqual(over)
    }
  })
  it('lies along it where there is no other way, for who had a way has one', () => {
    const narrow = pass('lane'), park = { ...narrow, terrain: narrow.terrain.map((t, c) => (c === cellOf(5, 6) ? 'ridge' as const : t)) }
    expect(both(laid(park, 'path', cellOf(12, 8)))).toEqual(row(8, 7, 11))
  })
  it('is found the same by the field of all of them and by the search for one, square beside square, at the price of its squares', () => {
    const park = lies(lies(flat(), 'lane', [...row(8, 3, 25), ...row(9, 3, 25)]), 'path', row(5, 3, 25)), field = fieldOf(park, 'path')
    for (const to of [cellOf(6, 12), cellOf(20, 9), cellOf(14, 10), cellOf(27, 8)]) {
      const way = routeTo(field, to)!, all = [...way.cells, way.root]
      expect(wayTo(park, 'path', to)).toEqual(way)
      expect(all.slice(1).every((c, i) => [1, W].includes(Math.abs(c - all[i]!)))).toBe(true)
      expect(way.priceM).toBeCloseTo(way.cells.reduce((m, c) => m + (park.kind[c] === KIND.lane ? 1 : 0.2), 0), 9)
    }
  })
})

it('the walk all round a pen ends before a staff path that runs along its fence, and brings what it brought', () => {
  // Another's staff path comes from the west and goes by the whole of its back.
  const pen: Action = { type: 'pen', species: 'triceratops', corner: cellOf(10, 9), turn: 'south', fence: 'wire', way: 'tunnel' }
  const out = act(lies(flat(), 'lane', row(8, 3, 25)), pen)
  if (!out.ok) throw new Error(out.refusal.code)
  const its = out.park.pens.at(-1)!, round = act({ ...out.park, sightlines: true }, { type: 'round', id: its.id })
  if (!round.ok) throw new Error(round.refusal.code)
  expect(both(round.park)).toEqual([])
  expect(reading(round.park).pens.find((p) => p.pen.id === its.id)!.allRound).toBe(true)
  expect(round.laid.roundM).toBeCloseTo(ringOf(its.corner, sideOf(its)).filter((c) => isPath(round.park.kind[c]!) && !isPath(out.park.kind[c]!)).length * 0.2, 9)
})
// Seen on a picture (island 1, Ruby): the staff path lay along her north, rock at her south, and her whole east side had no walk any more.
it('and is joined to the walks again behind it, where it can be come to another way', () => {
  const park = lies(flat(), 'lane', row(8, 3, 25)), rock: FbPark = { ...park, terrain: park.terrain.map((t, c) => (c === cellOf(13, 13) ? 'ridge' as const : t)), sightlines: true }
  const out = act(rock, { type: 'pen', species: 'triceratops', corner: cellOf(10, 9), turn: 'south', fence: 'wire', way: 'tunnel', round: true })
  if (!out.ok) throw new Error(out.refusal.code)
  expect(both(out.park)).toEqual([])
  expect([9, 10, 11, 12].map((y) => isPath(out.park.kind[cellOf(14, y)]!))).toEqual([true, true, true, true])
  expect(reading(out.park).pens.at(-1)!.allRound).toBe(true)
  // The way that joins it goes with the pen, as the rest does.
  const sold = act(out.park, { type: 'sell', id: out.park.pens.at(-1)!.id })
  if (!sold.ok) throw new Error(sold.refusal.code)
  expect([...sold.park.kind.keys()].filter((c) => isPath(sold.park.kind[c]!))).toEqual([...rock.kind.keys()].filter((c) => isPath(rock.kind[c]!)))
})
it('and goes over one that comes to its fence', () => {
  const out = act(lies(flat(), 'lane', [...[1, 2, 3, 4, 5, 6, 7, 8].map((y) => cellOf(12, y))]), { type: 'pen', species: 'triceratops', corner: cellOf(10, 9), turn: 'south', fence: 'wire', way: 'tunnel', round: true })
  if (!out.ok) throw new Error(out.refusal.code)
  expect(both(out.park)).toEqual([cellOf(12, 8)])
})
