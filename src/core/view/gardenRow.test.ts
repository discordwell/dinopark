import { expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { act } from '../frontback/actions.ts'
import { N, cellOf, isPath, newFbPark, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { refusedAt, spotAt } from '../frontback/pieces.ts'
import { besideTheWay } from './gardenRow.ts'

// Played by hand, 2026-12-23: a row of lamps drawn along the walk laid one lamp, and said nothing of the rest.
it('a row drawn along the middle of a walk stands beside it, every piece of it', () => {
  const start: FbPark = { ...newFbPark(1, Array.from({ length: N }, (): Terrain => 'open')), round: 5, cashM: 100 }
  const out = act(start, { type: 'pen', species: 'triceratops', corner: cellOf(12, 10), turn: 'south', fence: 'wire' })
  if (!out.ok) throw new Error('no pen')
  const { park } = out
  // Three squares of walk in a line, from west to east or from north to south.
  const run = [...park.kind.keys()].flatMap((c) => [[c, c + 1, c + 2, false], [c, c + 30, c + 60, true]] as const)
    .find(([a, b, c, down]) => [a, b, c].every((x) => isPath(park.kind[x] ?? 0)) && (down ? xOf(a) === xOf(c) : yOf(a) === yOf(c)))!
  const [a, b, c, down] = run
  for (const cell of [a, b, c]) {
    const middle = spotAt(xOf(cell) * 4 + 2, yOf(cell) * 4 + 2)
    expect(refusedAt(park, { kind: 'lamp', spot: middle, turn: 'south' })?.code).toBe('way')
    const beside = besideTheWay(park, 'lamp', middle, 'south', down, false)
    expect(refusedAt(park, { kind: 'lamp', ...beside })).toBeNull()
  }
})
