/** A yard's stone arch and a pen's striped back gate never stand on one square (found 2026-12-29, as the arch grew twice as large): the gate goes aside with its road, or is not there. */
import { describe, expect, it } from 'vitest'
import { runOf } from '../../assets/looks/brochure/staffway/index.ts'
import { act, type Action } from '../../core/frontback/actions.ts'
import { KIND, cellOf, doorOf, newFbPark, penEnds, xOf, yOf, type FbPark, type FbPen, type Turn } from '../../core/frontback/park.ts'
import { isBelow } from '../../core/frontback/ways.ts'
import { backGate, gateCell, movedGates } from './backGate.ts'
import { fbEntities } from './fbScene.ts'
import { staffwayOf } from './staffway.ts'

const M = 24
/** A yard, a pen with a back area whose back is on the yard's own door square, and one that a tunnel goes to from there. */
function meets(turn: Turn, tunnel = true): { readonly park: FbPark; readonly pen: FbPen; readonly door: number } {
  // The first place that has room for all of it: a new zoo has houses of its own.
  for (let y = 6; y < 14; y++) for (let x = 6; x < 20; x++) { try { return laid(turn, tunnel, cellOf(x, y)) } catch { /* taken there */ } }
  throw new Error(`no room for a pen that looks ${turn}`)
}
function laid(turn: Turn, tunnel: boolean, yard: number): { readonly park: FbPark; readonly pen: FbPen; readonly door: number } {
  const bare = newFbPark(7)
  let park: FbPark = { ...bare, round: 5, cashM: 900, terrain: bare.terrain.map(() => 'open' as const) }
  const does = (a: Action): void => { const out = act(park, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); park = out.park }
  does({ type: 'building', kind: 'yard', corner: yard, turn })
  const door = doorOf(park.buildings.at(-1)!), species = 'gallimimus' as const, corner = [...park.kind.keys()].find((c) => penEnds({ species, corner: c, turn } as FbPen).back === door)!
  does({ type: 'pen', species, corner, turn, fence: 'wire', way: 'back' })
  const pen = park.pens.at(-1)!
  if (tunnel) {
    // One that is fed from this yard, and from below.
    const dug = [...park.kind.keys()].map((at) => act(park, { type: 'pen', species, corner: at, turn: 'north', fence: 'wire', way: 'tunnel' })).find((out) => out.ok && isBelow(out.park, door))
    if (!dug?.ok) throw new Error('nothing is fed from it')
    park = dug.park
  }
  return { park, pen, door }
}
const only = (park: FbPark, asset: string, key: string) => fbEntities(park).filter((e) => e.asset === asset && e.key.startsWith(key))
const beside = (door: number, turn: Turn): readonly number[] => (turn === 'north' || turn === 'south' ? [door + 1, door - 1] : [door + cellOf(0, 1), door - cellOf(0, 1)])
const set = (park: FbPark, cells: readonly number[], kind: number): FbPark => { const out = park.kind.slice(); for (const c of cells) out[c] = kind; return { ...park, kind: out } }

describe('a pen’s back gate where a yard’s arch has its square', () => {
  it('stands where the rules have it while there is no arch', () => {
    const { park, pen, door } = meets('north', false)
    expect(movedGates(park).size).toBe(0)
    expect(backGate(park, pen)).toEqual({ cell: door, by: 0, laid: false })
  })

  it.each(['north', 'south', 'east', 'west'] as const)('goes one square along the pen’s back with its road, a pen that looks %s', (turn) => {
    const { park, pen, door } = meets(turn), arch = staffwayOf(park)!.pieces.find((e) => e.asset === 'staff.mouth' && Math.floor(e.at.x / M) === xOf(door) && Math.floor(e.at.z / M) === yOf(door))!
    expect(arch).toBeDefined()
    const gate = backGate(park, pen)!, plain = { ...park, below: undefined } as unknown as FbPark
    expect(beside(door, turn)).toContain(gate.cell)
    expect(gateCell(park, pen)).toBe(gate.cell)
    const [was] = only(plain, 'gate.keeper', `pen:${pen.id}:`), [now] = only(park, 'gate.keeper', `pen:${pen.id}:`)
    // One square to the side on the same line of fence, and a road under it that comes from the arch's ground.
    expect([(now!.at.x - was!.at.x) / M, (now!.at.z - was!.at.z) / M]).toEqual([xOf(gate.cell) - xOf(door), yOf(gate.cell) - yOf(door)])
    const roads = fbEntities(park).filter((e) => e.asset === 'ground.service-road' && Math.floor(e.at.x / M) === xOf(gate.cell) && Math.floor(e.at.z / M) === yOf(gate.cell))
    expect(roads).toHaveLength(1)
    // Its fence is whole but for the one bay the gate has.
    const run = (p: FbPark): number => only(p, 'fence.wire', `pen:${pen.id}:fence:`).reduce((n, e) => n + (e.length ?? 0), 0)
    expect(run(park)).toBeCloseTo(run(plain), 6)
  })

  it('goes where the road goes on, before it takes ground of its own', () => {
    const { park, pen, door } = meets('north')
    for (const c of beside(door, 'north')) {
      const other = beside(door, 'north').find((o) => o !== c)!
      expect(backGate(set(set(park, [c], KIND.lane), [other], KIND.free), pen)).toMatchObject({ cell: c, laid: false })
    }
  })

  it('is not there where neither side has room, and the pen’s back is a whole fence', () => {
    const { park, pen, door } = meets('north'), tight = set(park, beside(door, 'north'), KIND.path)
    expect(backGate(tight, pen)).toBeNull()
    expect(only(tight, 'gate.keeper', `pen:${pen.id}:`)).toEqual([])
    expect(only(tight, 'fence.wire', `pen:${pen.id}:fence:south`)).toHaveLength(1)
    expect(gateCell(tight, pen)).toBe(door)
  })
})

it('no glass roof comes up through a staff road that lies over a tunnel', () => {
  const { park } = meets('north'), run = staffwayOf(park)!.pieces.find((e) => e.asset === 'staff.tunnel' && runOf(e.variant!).over === 'grass' && runOf(e.variant!).sky.some((o) => o !== null) && park.kind[cellOf(Math.floor(e.at.x / M), Math.floor(e.at.z / M))] === KIND.free)!
  const c = cellOf(Math.floor(run.at.x / M), Math.floor(run.at.z / M)), over = staffwayOf(set(park, [c], KIND.lane))!.pieces.find((e) => e.asset === 'staff.tunnel' && e.at.x === run.at.x && e.at.z === run.at.z)!, { joins, sky } = runOf(over.variant!)
  expect(sky.filter((o, i) => joins & (1 << i) && o !== null)).toEqual([])
})
