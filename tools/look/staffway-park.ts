/**
 * A zoo with three pens in a row, for tools/look/staffway.ts and staffway-page.ts: two of large animals, whose keepers come from below and round which a guests' walk goes all the way,
 * and one of a small one with the ordinary back area, a road and a gate on the ground. Laid by the rules' own acts but for the walk round, which they have no act for.
 */
import type { SpeciesId } from '../../src/contract/park.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { KIND, cellOf, isLane, isPath, newFbPark, penEnds, sideOf, squareCells, xOf, yOf, type FbPark, type FbPiece, type Turn } from '../../src/core/frontback/park.ts'
import { spotAt, sxOf, syOf } from '../../src/core/frontback/pieces.ts'
import { keeperSteps } from '../../src/core/frontback/rules.ts'
import { nextCell } from '../../src/core/frontback/ways.ts'

export interface RowOfPens { readonly park: FbPark; /** Served from below, a walk all round them. */ readonly round: readonly number[]; /** With its back area on the ground. */ readonly plain: number; /** The middle of them all, in squares. */ readonly at: { readonly x: number; readonly y: number } }

export function rowOfPens(): RowOfPens {
  const bare = newFbPark(7)
  let park: FbPark = { ...bare, round: 5, cashM: 900, terrain: bare.terrain.map(() => 'open' as const) }
  const does = (a: Action): void => { const out = act(park, a); if (!out.ok) throw new Error(`${JSON.stringify(a)}: ${JSON.stringify(out.refusal)}`); park = out.park }
  // The yards first, so that each pen is fed from its own. All backs to the south, where the day looks from.
  const turn: Turn = 'north', pen = (species: SpeciesId, x: number, y: number): void => does({ type: 'pen', species, corner: cellOf(x, y), turn, fence: 'wire' })
  for (const corner of [cellOf(8, 12), cellOf(15, 11)]) does({ type: 'building', kind: 'yard', corner, turn })
  pen('triceratops', 4, 5)
  pen('stegosaurus', 9, 5)
  pen('gallimimus', 15, 6)
  const [plain, ...round] = park.pens.slice(-3).map((p) => p.id).reverse() as [number, number, number]
  const { kind, pathParent, laneParent } = walkedRound(park, round)
  return { park: { ...park, kind, pathParent, laneParent }, round, plain, at: { x: 10.5, y: 8 } }
}

type Ground = Pick<FbPark, 'kind' | 'pathParent' | 'laneParent'>
/** The ground of a park with a guests' walk all round some of its pens, and of its staff paths only each pen's own way to the nearest yard. */
function walkedRound(park: FbPark, round: readonly number[]): Ground {
  const kind = Uint8Array.from(park.kind), pathParent = Int16Array.from(park.pathParent), laneParent = Int16Array.from(park.laneParent), steps = keeperSteps(park), used = new Set<number>()
  for (const p of park.pens) for (let c = penEnds(p).back; c >= 0; c = nextCell(steps, c, 0)) { used.add(c); laneParent[c] = nextCell(steps, c, 0) }
  kind.forEach((k, c) => { if (isLane(k) && !used.has(c)) { kind[c] = k === KIND.under ? KIND.path : KIND.free; laneParent[c] = -2 } })
  // The walk round: whatever is free becomes one, and where the keepers' way lies it goes over.
  for (const id of round) {
    const its = park.pens.find((p) => p.id === id)!, x0 = xOf(its.corner) - 1, y0 = yOf(its.corner) - 1, s = sideOf(its) + 1, ring: number[] = []
    for (let i = 0; i < s; i++) ring.push(cellOf(x0 + i, y0))
    for (let i = 0; i < s; i++) ring.push(cellOf(x0 + s, y0 + i))
    for (let i = 0; i < s; i++) ring.push(cellOf(x0 + s - i, y0 + s))
    for (let i = 0; i < s; i++) ring.push(cellOf(x0, y0 + s - i))
    const from = ring.indexOf(penEnds(its).front)
    ring.forEach((_, i) => {
      const c = ring[(from + i) % ring.length]!, before = ring[(from + i - 1 + ring.length) % ring.length]!
      if (isPath(kind[c]!)) return
      if (kind[c] !== KIND.free && kind[c] !== KIND.lane) throw new Error(`the walk round pen ${id} meets something at ${xOf(c)}, ${yOf(c)}`)
      kind[c] = kind[c] === KIND.lane ? KIND.under : KIND.path
      pathParent[c] = before
    })
  }
  return { kind, pathParent, laneParent }
}

export interface TestPlace {
  /** `below`: the squares of the tunnel that a house stands on, as `laneParent` has the others (src/game/builder/staffway.ts). */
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
  does({ type: 'building', kind: 'yard', corner: cellOf(1, row - 1), turn: 'east' })
  const yard = park.buildings.at(-1)!.id
  does({ type: 'pen', species: 'triceratops', corner: cellOf(13, row - 2), turn: 'east', fence: 'wire' })
  const pen = park.pens.at(-1)!.id, { kind, pathParent, laneParent } = walkedRound(park, [pen]), owner = Int16Array.from(park.owner), hotel = { id: 900, corner: cellOf(7, row - 1), side: 3, turn: 'south' } as const
  // A walk across the tunnel, and on before the hotel's door to the one round the pen.
  const walk = [...Array.from({ length: row }, (_, i) => cellOf(5, i + 2)), ...Array.from({ length: 7 }, (_, i) => cellOf(5 + i, row + 2))]
  walk.forEach((c, i) => { kind[c] = isLane(kind[c]!) ? KIND.under : KIND.path; pathParent[c] = i ? walk[i - 1]! : -1 })
  const below = new Int16Array(kind.length).fill(-2)
  for (const c of squareCells(hotel.corner, hotel.side)!) { if (isLane(kind[c]!)) below[c] = laneParent[c]!; kind[c] = KIND.building; owner[c] = hotel.id }
  // The bed lies right over it, two spots by two, and a tree stands on either side of that.
  const piece = (id: number, what: 'flowers' | 'trees', x: number, y: number, look = 0): FbPiece => ({ id, kind: what, spot: spotAt(10 * 4 + x, row * 4 + y), turn: 'south', look, ink: 0, day: 0 })
  const decor = [piece(901, 'flowers', 1, 1), piece(902, 'flowers', 2, 1), piece(903, 'flowers', 1, 2), piece(904, 'flowers', 2, 2), piece(905, 'trees', 0, 0, 1), piece(906, 'trees', 3, 0, 2)]
  return { park: { ...park, kind, pathParent, laneParent, owner, decor, below }, pen, yard, hotel, at: { x: 9, y: row } }
}

/** What of a zone's site the test place takes, laid from the corner of two squares of his that lie side by side (`left`, `top`: that corner's cell); the rest of the zone stays as it is. */
export function ontoZone(site: FbPark, { park, hotel }: TestPlace, left: number, top: number): Pick<FbPark, 'kind' | 'owner' | 'pathParent' | 'laneParent' | 'terrain' | 'pens' | 'buildings' | 'decor'> & { readonly below: Int16Array; readonly hotel: TestPlace['hotel'] } {
  const move = (c: number): number => (c < 0 ? c : cellOf(xOf(c) + left, yOf(c) + top)), spot = (s: number): number => spotAt(sxOf(s) + left * 4, syOf(s) + top * 4)
  const below = new Int16Array(site.kind.length).fill(-2)
  park.below.forEach((from, c) => { if (from !== -2) below[move(c)] = move(from) })
  const [kind, owner, pathParent, laneParent, terrain] = [site.kind.slice(), site.owner.slice(), site.pathParent.slice(), site.laneParent.slice(), [...site.terrain]]
  for (let y = 0; y < 10; y++) for (let x = 0; x < 20; x++) { const c = cellOf(x, y), to = move(c); kind[to] = park.kind[c]!; owner[to] = park.owner[c]!; pathParent[to] = move(park.pathParent[c]!); laneParent[to] = move(park.laneParent[c]!); terrain[to] = 'open' }
  const here = (corner: number): boolean => xOf(corner) >= left && xOf(corner) < left + 20 && yOf(corner) >= top && yOf(corner) < top + 10, its = (b: { readonly corner: number }): boolean => yOf(b.corner) < 10
  return {
    kind, owner, pathParent, laneParent, terrain, below, hotel: { ...hotel, corner: move(hotel.corner) },
    pens: [...site.pens.filter((p) => !here(p.corner)), ...park.pens.filter(its).map((p) => ({ ...p, corner: move(p.corner) }))],
    // The houses that came with the zone go to a corner that is not his, where nothing is drawn: the rules ask for them.
    buildings: [...site.buildings.map((b) => (here(b.corner) ? { ...b, corner: NOWHERE } : b)), ...park.buildings.filter((b) => b.kind === 'yard').map((b) => ({ ...b, id: 800 + b.id, corner: move(b.corner) }))],
    decor: (park.decor ?? []).map((d) => ({ ...d, spot: spot(d.spot) })),
  }
}
const NOWHERE = cellOf(28, 18)
