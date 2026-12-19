import { describe, expect, it } from 'vitest'
import { ISLAND_PLAYERS } from '../data/islandPlayers.ts'
import { TWENTY_ISLANDS } from './islands.ts'
import { playToTheCut } from './islandPlayed.ts'

describe("07 step 10's check: each named player to the cut through islandClick alone (core sixteen, step 3)", () => {
  it('replays every click on the screen, the money read each month the game\'s, and ends at the game\'s cut', () => {
    for (const player of ISLAND_PLAYERS) {
      const { seed } = TWENTY_ISLANDS.find((t) => t.player === player)!
      const p = playToTheCut(player, seed)
      expect(p.months.length, `${player} ${seed}`).toBe(p.game.clicks.length)
      expect(p.months.map((m) => m.clicks)).toEqual(p.game.clicks)
      const last = p.months[p.months.length - 1]!
      const end = last.afterEnd ?? last.afterClicks
      expect(end.cashM, `${player} ${seed}`).toBeCloseTo(p.game.island.cashM, 6)
      expect(end.month).toBe(p.game.island.month)
      // The cut is on the screen, by the Ice Age's last part or the last letter's bell.
      expect(end.cut, `${player} ${seed}`).toEqual(p.game.island.cut)
      for (const m of p.months) {
        // The top bar turns to the night only once the day is cut.
        expect(m.afterClicks.bar.kind === 'night', `${player} ${seed} month ${m.afterClicks.month}`).toBe(m.afterClicks.cut !== null)
        // A month's end moves the clock on, but the bell's: the day ends in the month it rang.
        if (m.afterEnd) expect(m.afterEnd.month).toBe(m.afterClicks.month + (m.afterEnd.cut ? 0 : 1))
      }
      expect(end.zones.length, `${player} ${seed}`).toBeGreaterThan(0)
    }
  }, 120_000)
})
