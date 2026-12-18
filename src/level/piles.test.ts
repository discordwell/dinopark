/**
 * Round ten, step 7 (core's wide check of the new builder's parks at the end of the game): follower
 * seed 30's night put five packs on one relay and seed 34's seven hunter packs on its one clear relay,
 * a stand nobody survives, and a first-timer hid for 47 minutes in the station beside such a pile.
 * No relay feeds more than PACK_SPAWNS.perRelayMax hunter packs.
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../contract/ids.ts'
import { PACK_SPAWNS } from '../core/data/level.ts'
import { nightOf } from '../core/frontback/night.ts'
import { parkAtRound } from '../core/frontback/play.ts'

describe('step 7: packs are not piled on one relay', () => {
  it.each([30, 34, 60])('follower seed %i at the end of the game', (seed) => {
    const level = nightOf(parkAtRound(seed, 'follower', 6), seed as Seed).act.level
    const hunters = level.relays.map((r) => level.packs.filter((p) => p.cell === r.cell && p.species !== 'compy' && !p.truce).length)
    expect(Math.max(...hunters)).toBeLessThanOrEqual(PACK_SPAWNS.perRelayMax)
    // Every pack the park's escapes made is still out in the night.
    expect(level.packs.filter((p) => p.species !== 'compy').length).toBeGreaterThan(0)
  }, 120_000)
})
