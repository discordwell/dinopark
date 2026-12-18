/**
 * R85, R78: a join laid between the tips of two spurs is walked. The walk visits the stops the
 * shortest way, and two spurs joined at their tips are walked one after the other, so the stops'
 * order follows the path. With the order kept as it was, the join was left off the walk and refused
 * as "not joined" (the sprawling first-timer on seed 1, round four: its only join, 398 to 400,
 * between the decks at the tyrannosaurus and the diplodocus, was refused).
 */
import { describe, expect, it } from 'vitest'
import type { GameInput, GameState } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { applyCommand, checkCommand } from './commands.ts'
import { walkCheck } from './facts.ts'
import { deadEnds } from './loop.ts'

const cmd = (act: 'seed' | 'build', command: unknown): GameInput => ({ act, input: { kind: 'command', command } }) as GameInput

/** The sprawling first-timer's seed act and Series A on seed 1 up to its join, as it played them. */
const PLAYED: readonly GameInput[] = [
  cmd('seed', { kind: 'placePen', species: 'gallimimus', corner: 428 }),
  cmd('seed', { kind: 'placeView', view: 'platform', pen: 0, cell: 520 }),
  cmd('seed', { kind: 'presentDemo' }),
  { act: 'demoDay', input: { kind: 'continue' } } as GameInput,
  cmd('build', { kind: 'placePen', species: 'velociraptor', corner: 432 }),
  cmd('build', { kind: 'placePen', species: 'diplodocus', corner: 392 }),
  cmd('build', { kind: 'placeBuilding', building: 'bunker', corner: 332 }),
  cmd('build', { kind: 'placeView', view: 'platform', pen: 1, cell: 491 }),
  cmd('build', { kind: 'placeView', view: 'platform', pen: 2, cell: 517 }),
  cmd('build', { kind: 'placeBuilding', building: 'strongpoint', corner: 578 }),
  cmd('build', { kind: 'placeStation', cell: 522 }),
  cmd('build', { kind: 'placePen', species: 'tyrannosaurus', corner: 247 }),
  cmd('build', { kind: 'placeView', view: 'platform', pen: 3, cell: 401 }),
  cmd('build', { kind: 'placeView', view: 'platform', pen: 0, cell: 519 }),
  cmd('build', { kind: 'placeView', view: 'platform', pen: 2, cell: 543 }),
  cmd('build', { kind: 'placeView', view: 'platform', pen: 1, cell: 461 }),
  cmd('build', { kind: 'placeView', view: 'deck', pen: 2, cell: 547 }),
  cmd('build', { kind: 'placeView', view: 'deck', pen: 3, cell: 397 }),
]
const JOIN = [398, 399, 400] as SiteCell[]

describe('R85: a join between two spurs', () => {
  it('is walked: the stops follow the path, every cell of the old walk and the join is on the new one', () => {
    let state: GameState = newGame(seedOf(1))
    for (const input of PLAYED) {
      const next = advanceGame(state, input)
      if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
      state = next.state
    }
    if (state.act !== 'build') throw new Error(`in ${state.act}`)
    const { park, risk } = state
    const tips = deadEnds(park.walk).map((i) => park.walk[i])
    expect(tips).toContain(397)
    expect(tips).toContain(401)

    expect(checkCommand(park, risk, { kind: 'extendWalk', cells: JOIN }, 'seriesA').ok).toBe(true)
    const joined = applyCommand(park, risk, { kind: 'extendWalk', cells: JOIN }, 'seriesA')
    if (!('park' in joined)) throw new Error('refused')
    const after = joined.park
    expect(walkCheck(after).ok).toBe(true)
    for (const c of [...park.walk, ...JOIN]) expect(after.walk).toContain(c)
    expect([...after.stops].sort()).toEqual([...park.stops].sort())
    expect(after.stops).not.toEqual(park.stops)
  })
})
