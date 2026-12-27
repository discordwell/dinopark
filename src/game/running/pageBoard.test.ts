/** R411: the first page hangs by the gate, on open ground, where nothing stands before it. */
import { expect, it } from 'vitest'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, cellOf, xOf, yOf } from '../../core/frontback/park.ts'
import { playRunning } from '../../core/running/play.ts'
import { gateOf } from '../../core/running/sights.ts'
import { PAGE_MAX } from '../../core/running/firstPage.ts'
import { PRINT, boardAt, lineSet } from './pageBoard.ts'
import { hiddenAt, thingsOf } from './yardMorning.ts'

// D313: nothing he writes is cut off, on the board as in the field.
it('has every word of the longest line there is, in as many rows as fit under the picture', () => {
  const wide = (text: string, px: number): number => text.length * px * 0.56, room = PRINT.w - 40
  for (const line of ['Basil, at home', 'She wanted to see the other side. Then she walked home.', `${'walked home and '.repeat(9)}`.slice(0, PAGE_MAX).trim()]) {
    const { size, rows } = lineSet(line, wide, room)
    expect(rows.join(' ')).toBe(line)
    expect(size).toBeGreaterThan(24)
    for (const row of rows) expect(wide(row, size)).toBeLessThanOrEqual(room)
    expect(392 + size + (rows.length - 1) * size * 1.15).toBeLessThan(PRINT.h)
  }
})

it('has its place within sight of the gate in one zoo and another', () => {
  for (const [seed, who] of [[2, 'careful'], [4, 'optimiser'], [15, 'follower']] as const) {
    const { park } = playRunning(seed, who, { days: 7 }).run, at = boardAt(park), gate = gateOf(park)
    expect(at, `seed ${seed}`).not.toBeNull()
    expect(Math.hypot(at!.x - (xOf(gate) + 0.5) * M, at!.z - (yOf(gate) + 0.5) * M), `seed ${seed}`).toBeLessThan(45)
    expect(park.kind[cellOf(Math.floor(at!.x / M), Math.floor(at!.z / M))]).toBe(KIND.free)
    expect(hiddenAt(park, thingsOf(park), at!)).toBe(false)
  }
}, 60_000)
