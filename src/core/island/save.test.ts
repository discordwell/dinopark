/**
 * The island in a save (core round fourteen, step 4), as the day's save is tested (src/core/save.test.ts): a decoded
 * save is the island that was saved, at any month and in the middle of one, and plays on to the same cut; anything
 * else is refused, never thrown.
 */
import { describe, expect, it } from 'vitest'
import type { IslandPlayer } from '../data/islandPlayers.ts'
import { islandAct } from './acts.ts'
import { endMonth } from './month.ts'
import { playIsland, type IslandGame } from './play.ts'
import { decodeIsland, encodeIsland, ISLAND_SAVE_FORMAT } from './save.ts'
import type { Island } from './state.ts'
import { zooSourceLive } from './zoo.ts'

const act = (island: Island, a: Parameters<typeof islandAct>[1]): Island => {
  const r = islandAct(island, a)
  if (!r.ok) throw new Error(`replay refused ${JSON.stringify(a)}: ${r.refusal.code}`)
  return r.island
}

/** The game's islands, each month's start and the middle of its clicks, from the landing to the cut. */
function* islandsOf(g: IslandGame): Generator<{ readonly island: Island; readonly month: number; readonly at: number }> {
  let island = g.landed
  for (const [month, clicks] of g.clicks.entries()) {
    yield { island, month, at: 0 }
    for (const [i, a] of clicks.entries()) {
      island = act(island, a)
      if (i === (clicks.length >> 1)) yield { island, month, at: i + 1 }
    }
    if (island.cut) break
    island = endMonth(island).island
  }
}

/** Plays a game on from the island at (month, at) by its own clicks, to the cut. */
function playOn(g: IslandGame, from: Island, month: number, at: number): Island {
  let island = from
  for (let m = month; m < g.clicks.length; m++) {
    for (const a of g.clicks[m]!.slice(m === month ? at : 0)) island = act(island, a)
    if (island.cut) break
    island = endMonth(island).island
  }
  return island.cut ? island : { ...island, cut: { month: island.month, by: 'bell' } }
}

describe('the island in a save', () => {
  it.each<[IslandPlayer, number]>([['follower', 1], ['firstTimer', 2], ['noSafari', 3]])(
    "opens the %s's island on seed %i again at every month, and in the middle of one, to the same island, which plays on to the same cut",
    (player, seed) => {
      const g = playIsland(player, seed, zooSourceLive(player, seed))
      let n = 0
      for (const { island, month, at } of islandsOf(g)) {
        const opened = decodeIsland(encodeIsland(island, 1000 + month))
        if (!opened.ok) throw new Error(opened.refusal)
        expect(opened.savedAt).toBe(1000 + month)
        expect(opened.island).toEqual(island)
        if (month % 4 === 0 && at === 0) expect(playOn(g, opened.island, month, at)).toEqual(g.island)
        n++
      }
      expect(n).toBeGreaterThan(2 * 10)
    },
    120_000,
  )

  it('refuses what is not a save, another format, other rules and a broken island, and never throws', () => {
    const g = playIsland('follower', 1, zooSourceLive('follower', 1))
    const file = JSON.parse(encodeIsland(g.landed, 5)) as Record<string, unknown>
    expect(decodeIsland('{')).toEqual({ ok: false, refusal: 'unreadable' })
    expect(decodeIsland('[]')).toEqual({ ok: false, refusal: 'unreadable' })
    expect(decodeIsland(JSON.stringify({ ...file, format: ISLAND_SAVE_FORMAT + 1 }))).toEqual({ ok: false, refusal: 'otherFormat' })
    expect(decodeIsland(JSON.stringify({ ...file, rules: 'older' }))).toEqual({ ok: false, refusal: 'otherRules' })
    expect(decodeIsland(JSON.stringify({ ...file, island: { ...g.landed, zones: [] } }))).toEqual({ ok: false, refusal: 'broken' })
    expect(decodeIsland(JSON.stringify({ ...file, island: null }))).toEqual({ ok: false, refusal: 'broken' })
  })
})
