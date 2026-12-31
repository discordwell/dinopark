/** The ground says before the click where a piece may stand, and is right about it. A lamp was "too close to the path" on bare grass behind a pen that a tunnel feeds, whose keepers have no gate there (player d, 2026-12-30). */
import { expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { KIND, N, penEnds, xOf, yOf } from '../frontback/park.ts'
import { SW, cellOfSpot, refusedAt } from '../frontback/pieces.ts'
import { playRunning } from '../running/play.ts'
import { startRun } from '../running/step.ts'
import { gardenGround } from './gardenGround.ts'
import { goodSpot } from './goodSpot.ts'
import { nearWay, noSays, NO_PURSE } from './noWords.ts'

const { park } = playRunning(3, 'careful', { days: 7 }).run

it('lights just the spots that take it', () => {
  for (const kind of ['hedge', 'lamp', 'bench', 'flowers'] as const) {
    const { cells, spots } = gardenGround(park, kind), lit = new Set([...spots, ...cells.flatMap((c) => Array.from({ length: 16 }, (_, i) => (yOf(c) * 4 + (i >> 2)) * SW + xOf(c) * 4 + (i & 3)))])
    expect(lit.size, kind).toBeGreaterThan(50)
    for (const spot of lit) expect(refusedAt(park, { kind, spot, turn: 'south' }), `${kind} at ${spot}`).toBeNull()
  }
  // Of a hedge the rest takes none; of a lamp it may, out of reach of any path.
  const { cells, spots } = gardenGround(park, 'hedge'), lit = new Set([...cells, ...spots.map(cellOfSpot)])
  for (let c = 0; c < N; c++) if (!lit.has(c)) expect(refusedAt(park, { kind: 'hedge', spot: (yOf(c) * 4 + 1) * SW + xOf(c) * 4 + 1, turn: 'south' }), `cell ${c}`).not.toBeNull()
})

it('keeps no ground free behind a pen that is fed from below, and names the gate where there is one', () => {
  let below = 0
  for (const p of park.pens) {
    const { back } = penEnds(p), dug = act({ ...park, cashM: 1e6 }, { type: 'tunnel', id: p.id }), site = dug.ok ? dug.park : p.tunnel ? park : null
    if (back < 0) continue
    if (site && site.kind[back] === KIND.free) { below++; expect(refusedAt(site, { kind: 'lamp', spot: (yOf(back) * 4 + 1) * SW + xOf(back) * 4 + 1, turn: 'south' })?.code).not.toBe('way') }
  }
  expect(below).toBeGreaterThan(0)
  // Before there are keepers no staff path lies at a gate, and it is the gate that is named.
  const run = startRun({ seed: 3, endsAt: null }), at = goodSpot(run.park, 'gallimimus')!, first = act(run.park, { type: 'pen', species: 'gallimimus', corner: at.corner, turn: at.turn, fence: 'wire' })
  if (!first.ok) throw new Error('no pen')
  const [pen] = first.park.pens, { back } = penEnds(pen!)
  expect(refusedAt(first.park, { kind: 'lamp', spot: (yOf(back) * 4 + 1) * SW + xOf(back) * 4 + 1, turn: 'south' })?.code).toBe('way')
  expect(nearWay(first.park, back)).toBe(`Too close to ${pen!.name}’s gate.`)
  expect(noSays(park, null, { code: 'occupied', cell: park.pens[0]!.corner }, NO_PURSE)).toBe(`${park.pens[0]!.name}’s pen is in the way.`)
})
