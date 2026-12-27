/** R411: the first page hangs by the gate, on open ground, where nothing stands before it. */
import { expect, it } from 'vitest'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, cellOf, xOf, yOf } from '../../core/frontback/park.ts'
import { playRunning } from '../../core/running/play.ts'
import { gateOf } from '../../core/running/sights.ts'
import { boardAt } from './pageBoard.ts'
import { hiddenAt, thingsOf } from './yardMorning.ts'

it('has its place within sight of the gate in one zoo and another', () => {
  for (const [seed, who] of [[2, 'careful'], [4, 'optimiser'], [15, 'follower']] as const) {
    const { park } = playRunning(seed, who, { days: 7 }).run, at = boardAt(park), gate = gateOf(park)
    expect(at, `seed ${seed}`).not.toBeNull()
    expect(Math.hypot(at!.x - (xOf(gate) + 0.5) * M, at!.z - (yOf(gate) + 0.5) * M), `seed ${seed}`).toBeLessThan(45)
    expect(park.kind[cellOf(Math.floor(at!.x / M), Math.floor(at!.z / M))]).toBe(KIND.free)
    expect(hiddenAt(park, thingsOf(park), at!)).toBe(false)
  }
}, 60_000)
