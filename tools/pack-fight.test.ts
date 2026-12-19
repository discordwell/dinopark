import { describe, expect, it } from 'vitest'
import { packNight } from './pack-fight.ts'

describe('tools/pack-fight.ts', () => {
  // R167, found in R164's table: the finisher on compact 3 stood empty at a station's door with no rack left, a follower
  // rising each time it stepped out, until the 60-minute cap. A night that does not end fails the check.
  it('a stranded night at a station door ends under the second fight, and passes the check', () => {
    const row = packNight('compact', 3, 'finisher', 'wound')
    expect(row.ended).not.toBe('none')
    expect(row.bad).toEqual([])
  }, 180_000)

  // Found in round four's table at givesUpSeconds 60 and 90: the finisher on compact 9, dry with a rack left, turned each
  // tick between the rack (while it saw a follower coming) and its job (while it did not), until the cap.
  it('a dry player with a rack left and followers goes for the rack and does not turn on the spot', () => {
    const row = packNight('compact', 9, 'finisher', 'wound')
    expect(row.ended).not.toBe('none')
    expect(row.bad).toEqual([])
  }, 180_000)
})
