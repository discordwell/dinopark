/** What he made for its own sake in the zoo's garden is there on the island (R420): set out where he likes for nothing, as he had it, and never lost by what he does with it. */
import { expect, it } from 'vitest'
import type { HeartId } from '../data/areas.ts'
import { SCENERY, type SceneryKind } from '../data/scenery.ts'
import { firstWith, withKind } from '../testing/isleWith.ts'
import { act, type Put } from '../frontback/actions.ts'
import { packingOf } from '../frontback/packing.ts'
import { N, type FbPark } from '../frontback/park.ts'
import { SH, SW, cornerSpot, spotAt } from '../frontback/pieces.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { playRunning } from '../running/play.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { broughtLeft } from './brought.ts'
import { startIsle } from './run.ts'
import { areaOf, type Isle } from './state.ts'
import { zooLeft } from './zoo.ts'

const spots = Array.from({ length: SW * SH }, (_, s) => s)
type Piece = Pick<Put, 'kind'> & Partial<Put>
const put = (p: Piece, spot: number): Put => ({ turn: 'south', look: 0, ink: 0, ...p, spot })
/** Set down one by one, each on the first ground that takes it; null where one of them finds none. */
function planted(park: FbPark, all: readonly Piece[]): FbPark | null {
  let now = park
  for (const p of all) {
    const out = spots.map((spot) => act(now, { type: 'decor', put: [put(p, spot)], take: [] })).find((o) => o.ok)
    if (!out?.ok) return null
    now = out.park
  }
  return now
}
const many = (n: number, p: Piece): Piece[] => Array.from({ length: n }, () => p)

const zoo = firstWith(3, (n) => { const base = playRunning(n, 'follower').run.park; return planted({ ...base, cashM: 60, decor: [] }, [
  ...many(5, { kind: 'trees', look: 2 }), ...many(2, { kind: 'flowers', ink: 3 }), { kind: 'fountain', look: 1, ink: 5 }, { kind: 'topiary', look: 1, turn: 'east' }, { kind: 'bench', ink: 4, plate: 'Sit here' }, { kind: 'statue', of: base.pens[0]!.id },
]) })
const landed = (): Isle => ({ ...openIsle(encodeIsle({ run: startIsle(landIsle(2, zooLeft(zoo, 60))) }, 1))!.run.isle, cashM: 500 })
const left = (isle: Isle, kind: SceneryKind): number => broughtLeft(isle).filter((b) => b.kind === kind).reduce((n, b) => n + b.n, 0)
const does = (isle: Isle, a: AreaAct): { readonly isle: Isle; readonly priceM: number } => { const out = areaAct(isle, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out }
/** Set down on the first ground of an area that takes it. */
const lay = (isle: Isle, p: Piece, area: HeartId = 'landing'): { readonly isle: Isle; readonly priceM: number } => does(isle, spots.map((spot): AreaAct => ({ do: 'site', area, action: { type: 'decor', put: [put(p, spot)], take: [] } })).find((a) => tryAct(isle, a).ok)!)
const last = (isle: Isle, area: HeartId = 'landing') => areaOf(isle, area)!.site.decor!.at(-1)!

it('comes in the save as he had it, what grows by the square and the rest as it stood', () => {
  expect(landed().brought!.map(({ key: _, ...b }) => b)).toEqual([
    { kind: 'trees', look: 2, ink: 0, turn: 'south', n: 5 }, { kind: 'flowers', look: 0, ink: 3, turn: 'south', n: 2 }, { kind: 'fountain', look: 1, ink: 5, turn: 'south', n: 1 }, { kind: 'topiary', look: 1, ink: 0, turn: 'east', n: 1 },
  ])
  // The statue is in its animal's crate and the bench with his words in one of its own, each once.
  expect(packingOf(zoo).kept.map((p) => p.kind)).toEqual(['bench'])
})

it('is free to plant in any area, and only as much as he had', () => {
  const there = withKind(landed(), 'stables', 0)
  let { isle } = there
  const blossom = { kind: 'trees', look: 2 } as const, cash = isle.cashM
  for (const area of ['landing', there.id, 'landing', there.id, 'landing'] as const) isle = lay(isle, blossom, area).isle
  expect(isle.cashM).toBeCloseTo(cash, 9)
  expect(left(isle, 'trees')).toBe(0)
  expect(lay(isle, blossom).priceM).toBeCloseTo(SCENERY.trees.priceM, 9)
  // Copper is none of his.
  expect(lay(landed(), { kind: 'trees', look: 3 }).priceM).toBeCloseTo(SCENERY.trees.priceM, 9)
})

it('brings no money back, and lies there again when it is taken up or built over', () => {
  const set = lay(landed(), { kind: 'fountain', look: 1, ink: 5 }), piece = last(set.isle)
  expect(left(set.isle, 'fountain')).toBe(0)
  const up = does(set.isle, { do: 'site', area: 'landing', action: { type: 'decor', put: [], take: [piece.id] } })
  expect(up.priceM).toBeCloseTo(0, 9)
  expect(left(up.isle, 'fountain')).toBe(1)

  // A pen over it: the ground is the pen's, and the fountain is his.
  const pen = Array.from({ length: N }, (_, corner): AreaAct => ({ do: 'site', area: 'landing', action: { type: 'pen', species: 'gallimimus', corner, turn: 'south', fence: 'wire' } })).find((a) => tryAct(up.isle, a).ok)! as AreaAct & { action: { corner: number } }
  const there = does(up.isle, { do: 'site', area: 'landing', action: { type: 'decor', take: [], put: [put({ kind: 'fountain', look: 1, ink: 5 }, cornerSpot(pen.action.corner) + SW + 1)] } }).isle
  expect(left(there, 'fountain')).toBe(0)
  const over = does(there, pen).isle
  expect(areaOf(over, 'landing')!.site.decor!.some((p) => p.kind === 'fountain')).toBe(false)
  expect(left(over, 'fountain')).toBe(1)
})

it('turned, coloured or moved it stays his, for nothing', () => {
  const set = lay(landed(), { kind: 'topiary', look: 1 }).isle, piece = last(set)
  const next = does(set, { do: 'site', area: 'landing', action: { type: 'decor', take: [piece.id], put: [put({ kind: 'topiary', look: 3, turn: 'west' }, piece.spot)] } })
  expect(next.priceM).toBeCloseTo(0, 9)
  expect(last(next.isle)).toMatchObject({ look: 3, turn: 'west' })
  expect(left(next.isle, 'topiary')).toBe(0)
  // And with his words on it, it goes into a crate and is not there twice.
  const said = does(next.isle, { do: 'site', area: 'landing', action: { type: 'plate', id: last(next.isle).id, text: 'Ours' } }).isle
  const boxed = does(said, { do: 'site', area: 'landing', action: { type: 'decor', put: [], take: [last(said).id], crate: 'dear' } }).isle
  expect(areaOf(boxed, 'landing')!.site.crated!.at(-1)).toMatchObject({ kind: 'topiary', plate: 'Ours' })
  expect(left(boxed, 'topiary')).toBe(0)
})

it('an island from before it was brought has none of it, and says nothing', () => {
  const { brought: _, ...old } = landed()
  expect(broughtLeft(old)).toEqual([])
  expect(lay(old, { kind: 'trees', look: 2 }).priceM).toBeCloseTo(SCENERY.trees.priceM, 9)
})

it('a field drawn at once costs what it has more than he brought', () => {
  const isle = landed(), free = spots.filter((spot) => tryAct(isle, { do: 'site', area: 'landing', action: { type: 'decor', put: [put({ kind: 'flowers', ink: 3 }, spot)], take: [] } }).ok).filter((s, _, all) => all.includes(s + 1) && all.includes(s + 2))[0]!
  const field = does(isle, { do: 'site', area: 'landing', action: { type: 'decor', take: [], put: [0, 1, 2].map((i) => put({ kind: 'flowers', ink: 3 }, spotAt((free % SW) + i, Math.floor(free / SW)))) } })
  expect(field.priceM).toBeCloseTo(SCENERY.flowers.priceM, 9)
})
