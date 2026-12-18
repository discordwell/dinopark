import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { walkCheck } from '../park/facts.ts'
import { nightOf, parkStateOf } from './night.ts'
import type { FbPark } from './park.ts'
import { playGame } from './play.ts'
import { PLAYERS } from './players.ts'

/** Each scripted player's park when Series B opens, and at the end. */
function parks(seed: number): { label: string; park: FbPark }[] {
  return PLAYERS.flatMap((player) => {
    let afterA: FbPark | null = null
    const g = playGame(seed, player, (_p, _a, after) => { if (after.round >= 2 && !afterA) afterA = after })
    return [{ label: `${player} after Series A`, park: afterA ?? g.park }, { label: `${player} at the end`, park: g.park }]
  })
}

describe('the new park at night (the generator as it is today)', () => {
  it('writes a park as a walk the old rules accept, every seen pen a stop', () => {
    for (const { label, park } of parks(4)) {
      const state = parkStateOf(park)
      expect(walkCheck(state).ok, label).toBe(true)
      expect(state.stops.length, label).toBe(state.views.length)
    }
  })

  it('cuts to a night with relays to throw, after two rounds as after six', () => {
    for (const seed of [2, 7]) {
      for (const { label, park } of parks(seed)) {
        const cut = nightOf(park, seed as Seed)
        expect(cut.act.act, label).toBe('breach')
        // Found by converting: shared spots and lanes across the river once left a night with no relay.
        // Rule 141 (the band) decides how many of the park's stops hold a relay; a night always has the lead and an errand.
        expect(cut.act.level.relays.length, label).toBeGreaterThanOrEqual(Math.min(2, cut.act.park.views.length))
      }
    }
  })
})
