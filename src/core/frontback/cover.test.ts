/**
 * R146: the licence can always be met. Stranger N filled his park, and no place would take the station
 * one patch of path needed; the park stood shut for the rest of the first half.
 */
import { describe, expect, it } from 'vitest'
import { packed } from '../testing/packedPark.ts'
import { act } from './actions.ts'
import { coverOf } from './cover.ts'
import type { FbPark } from './park.ts'
import { parkAtRound } from './play.ts'
import { advice, type PlayerName } from './players.ts'
import { uncoveredPath } from './rules.ts'

/** The advisor's clicks followed while s.7 is unmet (his sale and the click after it included), money aside. */
function follow(start: FbPark): FbPark {
  let park: FbPark = { ...start, cashM: Infinity }
  for (let i = 0; i < 20 && uncoveredPath(park).length; i++) {
    const a = advice(park)
    expect(a.need.kind, `click ${i}`).toBe('section')
    expect(a.click, `click ${i}`).not.toBeNull()
    for (const click of [a.click!, ...(a.then ? [a.then] : [])]) {
      const out = act(park, click)
      if (!out.ok) throw new Error(`refused ${JSON.stringify(out.refusal)}`)
      park = out.park
    }
  }
  return park
}

describe('R146: the licence can always be met', () => {
  // The class: parks where no place takes a station that reaches every guest path (the search, tools/core-cover.ts,
  // found these among the scripted players' parks as the Ministry's round opens and among parks packed full).
  it('where no station place reaches a guest path, the advisor names the sale that makes room, and following him meets s.7', () => {
    const parks: [string, FbPark][] = [
      ...([['optimiser', 8], ['careful', 13], ['follower', 59]] as [PlayerName, number][]).map(([p, s]): [string, FbPark] => [`${p}-${s}`, parkAtRound(s, p, 3)]),
      ...[3, 12, 23].map((s): [string, FbPark] => [`packed-${s}`, packed(s)]),
    ]
    for (const [name, park] of parks) {
      expect(coverOf(park), name).toBeNull()
      expect(uncoveredPath(follow(park)), name).toEqual([])
    }
  })
})
