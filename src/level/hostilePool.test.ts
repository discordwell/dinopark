/**
 * Round nineteen (stranger U, notes/play/first-half-u: "Most of the night's attackers were dilophosaurs, but my park had
 * none (one raptor, one T. rex)"; the owner, 2026-12-19: "the hostile dinosaur pool to draw from the pool of dinosaurs
 * in your park"). On the nights of parks the scripted players build, every hunter that starts the night is of a
 * species the park owns (a pen's, the headline's), or one of Addendum 15's added velociraptors (temporary: band.ts
 * `addedRaptors05`, until the first half gives every park its night's animals); the lab's compsognathus are the lab's.
 * What the plain address adds today: velociraptors only, and only where the park owns no hunters' ground.
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../contract/ids.ts'
import { spawnActors } from '../core/breach/animals/spawn.ts'
import { nightOf } from '../core/frontback/night.ts'
import { playGame } from '../core/frontback/play.ts'
import type { PlayerName } from '../core/frontback/players.ts'

const PARKS: readonly { player: PlayerName; seed: number; round: number }[] = (['follower', 'careful'] as const).flatMap((player) =>
  Array.from({ length: 10 }, (_, i) => ({ player, seed: i + 1, round: 2 + (i % 4) })),
)

describe('round nineteen (stranger U): the night\'s hunters are the park\'s own, or Addendum 15\'s raptors', () => {
  it.each(PARKS)('$player seed $seed cut at round $round', ({ player, seed, round }) => {
    let at = null as ReturnType<typeof playGame>['park'] | null
    const game = playGame(seed, player, (_p, _a, after) => {
      if (after.round >= round && at === null) at = after
    })
    const park = at ?? game.park
    const level = nightOf(park, seed as Seed).act.level
    const owned = new Set<string>([...park.pens.map((p) => p.species), 'velociraptor', 'compy'])
    const strangers = [...level.packs.map((p) => p.species), ...spawnActors(level).map((a) => a.kind)].filter((k) => !owned.has(k))
    expect(strangers).toEqual([])
    expect(owned.has(level.headline.species)).toBe(true)
  }, 120_000)
})
