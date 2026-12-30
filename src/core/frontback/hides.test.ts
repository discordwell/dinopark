import { expect, test } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { eyesAt, hides, lookedAt, treesOf, worksSeen, type Point3 } from './hides.ts'
import { lookoutOf, worksInView } from './inView.ts'
import { KIND, N, cellOf, newFbPark, squareCells, yOf, type FbPark } from './park.ts'

const meadow = (put: Readonly<Record<number, Terrain>> = {}): FbPark => newFbPark(1, Array.from({ length: N }, (_, c): Terrain => put[c] ?? 'open'))
/** A keepers' yard standing at (x, y), and a lane along the row under it. */
function withYard(park: FbPark, x: number, y: number): FbPark {
  const kind = park.kind.slice(), owner = park.owner.slice()
  for (const c of squareCells(cellOf(x, y), 2)!) { kind[c] = KIND.building; owner[c] = 7 }
  return { ...park, kind, owner, buildings: [...park.buildings, { id: 7, kind: 'yard', corner: cellOf(x, y), turn: 'north', armoury: false, weapons: 0 }] }
}
const over = (x: number, y: number, up: number): Point3 => ({ x: (x + 0.5) * M, y: up, z: (y + 0.5) * M })

test('over open ground everybody sees everybody', () => {
  expect(hides(meadow(), over(3, 3, 2), over(11, 9, 2))).toBeNull()
})

test('a yard stands before what is behind it, not before itself, and a cabin looks over it', () => {
  const park = withYard(meadow(), 10, 5)
  expect(hides(park, over(8, 5, 2), over(14, 5, 2))).toEqual({ what: 'building', id: 7 })
  expect(hides(park, over(8, 5, 2), over(11, 5, 4))).toBeNull()
  expect(hides(park, over(8, 5, 30), over(14, 5, 2))).toBeNull()
  // From either end alike.
  expect(hides(park, over(14, 5, 2), over(8, 5, 2))).toEqual({ what: 'building', id: 7 })
})

test('a ridge stops a look along the ground and not one from above it', () => {
  const park = meadow({ [cellOf(6, 6)]: 'ridge' })
  expect(hides(park, over(5, 6, 2), over(7, 6, 2))).toEqual({ what: 'ridge', cell: cellOf(6, 6) })
  expect(hides(park, over(5, 6, 20), over(7, 6, 2))).toBeNull()
})

test('a wood hides by its own trees: a line through a crown stops, one between two goes on', () => {
  const cell = cellOf(6, 6), park = meadow({ [cell]: 'forest' })
  const tree = treesOf(park.mapSeed, cell)[0]!
  expect(hides(park, { x: tree.x - 20, y: 2, z: tree.z }, { x: tree.x + 20, y: 2, z: tree.z })).toEqual({ what: 'trees', cell })
  const rows = Array.from({ length: 24 }, (_, i) => 6 * M + i + 0.5).filter((z) => treesOf(park.mapSeed, cell).every((t) => Math.abs(t.z - z) > 3.5))
  for (const z of rows) expect(hides(park, { x: 5 * M, y: 2, z }, { x: 8 * M, y: 2, z })).toBeNull()
})

test('the works two cells off are seen from a platform over open ground, and not through two cells of wood', () => {
  const lane = cellOf(8, 6)
  const laid = (park: FbPark): FbPark => { const kind = park.kind.slice(); kind[lane] = KIND.lane; return { ...park, kind } }
  const eyes = eyesAt(cellOf(5, 6), 'south')
  expect(worksSeen(laid(meadow()), eyes, lane)).toBe(1)
  expect(worksSeen(laid(meadow({ [cellOf(6, 6)]: 'ridge', [cellOf(7, 6)]: 'ridge' })), eyes, lane)).toBe(0)
})

// jobs-4, 2026-12-30: "Walk all round" took a pen its third star, for the walk went along a staff path and each bridge was seen "coming out" under the next one.
test('a staff path is seen where it comes out from under a walk, and not under a walk that goes along it', () => {
  const eyes = eyesAt(cellOf(5, 6), 'south'), row = [4, 5, 6, 7, 8].map((y) => cellOf(7, y))
  const laid = (bridges: readonly number[]): FbPark => { const park = meadow(), kind = park.kind.slice(); for (const c of row) kind[c] = bridges.includes(c) ? KIND.under : KIND.lane; return { ...park, kind } }
  const middle = row[2]!
  expect(worksSeen(laid([middle]), eyes, middle)).toBe(1)
  expect(worksSeen(laid(row), eyes, middle)).toBe(0)
  // At the end of the bridges it comes out on one side.
  expect(worksSeen(laid(row.slice(0, 3)), eyes, middle)).toBe(1)
  expect(lookedAt(laid(row.slice(0, 3)), middle).every((p) => p.z > (yOf(middle) + 0.5) * M)).toBe(true)
  // And what is remembered of the one is not taken for the other.
  for (const bridges of [[middle], row, row.slice(0, 3)]) expect(worksInView(lookoutOf({ ...laid(bridges), sightlines: true }), cellOf(5, 6), 'south').includes(middle), `${bridges.length}`).toBe(bridges !== row)
})
