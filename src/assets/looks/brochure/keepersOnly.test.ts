/** The words on the door to the keepers' room are the owner's (2026-12-31) and stay as they are. */
import { expect, it } from 'vitest'
import { KEEPERS_ONLY } from './keeper.ts'
import { poolShape } from './lights.ts'

it('the board of the door to the keepers’ room has the owner’s words, and no others', () => {
  expect(KEEPERS_ONLY.join(' ')).toBe('Keepers only beyond this point')
})

it('and the small lamp over it is an ordinary one: no stronger than one of the tunnel’s', () => {
  const of = (pool: 'door' | 'sodium' | 'tunnel'): readonly number[] => poolShape([0, 2, 0, 3.4, undefined, pool])
  // `sodium` is the one over a hut's board.
  for (const pool of ['door', 'sodium'] as const) for (const k of [0, 1] as const) expect(of(pool)[k], pool).toBeLessThanOrEqual(of('tunnel')[k]!)
})
