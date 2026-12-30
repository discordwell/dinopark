/** A place for the tests of the keepers' tunnels (src/game/builder/staffway.test.ts), laid by the rules' own acts. */
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { KIND, cellOf, newFbPark, squareCells, yOf, type FbPark, type FbPiece, type Turn } from '../../src/core/frontback/park.ts'
import { spotAt } from '../../src/core/frontback/pieces.ts'

export interface TestPlace {
  readonly park: FbPark & { readonly below: Int16Array }
  readonly pen: number
  readonly yard: number
  /** The hotel over it, as the island keeps one. */
  readonly hotel: { readonly id: number; readonly corner: number; readonly side: 3; readonly turn: Turn }
  /** The middle of the tunnel, in squares; and where it goes in under the hotel, the walk and the bed. */
  readonly at: { readonly x: number; readonly y: number }
}
/** The one place that is the test for all of it: a tunnel from a yard, under a guests' walk, under a hotel and under a bed of flowers, to a pen that is looked at from all four sides. It lies along one row, on ten rows by twenty columns. */
export function testPlace(): TestPlace {
  const bare = newFbPark(7), row = 5
  let park: FbPark = { ...bare, round: 5, cashM: 900, terrain: bare.terrain.map(() => 'open' as const) }
  const does = (a: Action): void => { const out = act(park, a); if (!out.ok) throw new Error(`${JSON.stringify(a)}: ${JSON.stringify(out.refusal)}`); park = out.park }
  does({ type: 'building', kind: 'yard', corner: cellOf(1, row - 1), turn: 'east', way: 'tunnel' })
  const yard = park.buildings.at(-1)!.id
  does({ type: 'pen', species: 'triceratops', corner: cellOf(13, row - 2), turn: 'east', fence: 'wire', way: 'tunnel', round: true })
  const pen = park.pens.at(-1)!.id, kind = Uint8Array.from(park.kind), pathParent = Int16Array.from(park.pathParent), owner = Int16Array.from(park.owner), hotel = { id: 900, corner: cellOf(7, row - 1), side: 3, turn: 'south' } as const
  // A walk across the tunnel, and on before the hotel's door to the one round the pen.
  const walk = [...Array.from({ length: row }, (_, i) => cellOf(5, i + 2)), ...Array.from({ length: 7 }, (_, i) => cellOf(5 + i, row + 2))]
  walk.forEach((c, i) => { kind[c] = KIND.path; pathParent[c] = i ? walk[i - 1]! : -1 })
  for (const c of squareCells(hotel.corner, hotel.side)!) { kind[c] = KIND.building; owner[c] = hotel.id }
  // Of the tunnels only this one: that from the yard to the laboratory is no part of the picture.
  const mouth = cellOf(3, row), below = park.below!.map((p, c) => (yOf(c) !== row ? -2 : c === mouth ? -1 : p))
  // The bed lies right over it, two spots by two, and a tree stands on either side of that.
  const piece = (id: number, what: 'flowers' | 'trees', x: number, y: number, look = 0): FbPiece => ({ id, kind: what, spot: spotAt(10 * 4 + x, row * 4 + y), turn: 'south', look, ink: 0, day: 0 })
  const decor = [piece(901, 'flowers', 1, 1), piece(902, 'flowers', 2, 1), piece(903, 'flowers', 1, 2), piece(904, 'flowers', 2, 2), piece(905, 'trees', 0, 0, 1), piece(906, 'trees', 3, 0, 2)]
  return { park: { ...park, kind, pathParent, owner, decor, below }, pen, yard, hotel, at: { x: 9, y: row } }
}
