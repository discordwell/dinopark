import { describe, expect, it } from 'vitest'
import type { GameState } from '../src/contract/game.ts'
import { nightReader, playNight, undominated, type Tick } from './night-measure.ts'
import { nightOn, parkOf } from './night-parks.ts'

/** What a tick leaves that the next one is played from: the player, the rifle, the relays and every animal. */
const digest = (s: GameState): string =>
  s.act === 'breach'
    ? JSON.stringify([s.breach.tick, s.breach.player.at, s.breach.rounds, s.breach.relaysOn, s.breach.reloads, s.breach.actors.map((a) => [a.at.x, a.at.z, a.mode]), s.breach.attention.map((a) => a.state)])
    : s.act

describe('the oracle', () => {
  it('a night measured is the night played bare, tick for tick, and the same night twice', () => {
    const start = nightOn('sprawling', 1)
    const measured: string[] = []
    const reader = nightReader(start)
    const a = playNight(start, 'skilled', (t: Tick) => {
      reader.read(t)
      measured.push(digest(t.after))
    })
    const bare: string[] = []
    const b = playNight(start, 'skilled', (t: Tick) => bare.push(digest(t.after)))
    expect(measured.length).toBe(bare.length)
    expect(measured.findIndex((d, i) => d !== bare[i])).toBe(-1)
    expect(a.final).toEqual(b.final)
    expect(a.final.act).toBe('ending')
    expect(reader.row('sprawling', 1, 'skilled', a.final, a.ticks).kills).toBeGreaterThan(0)
  }, 120_000)

  it('twenty nights of the compact park differ in what the dice decide, on one park built once', () => {
    const park = parkOf('compact')
    const nights = Array.from({ length: 20 }, (_, i) => nightOn('compact', i + 1))
    expect(parkOf('compact')).toBe(park)
    expect(new Set(nights.map((n) => JSON.stringify(n.level.memberRolls))).size).toBe(20)
    // Edited by the gameplay lane, 2026-12-19 (05 step 7, told oracle in asks/oracle.md): the strike by cells walked
    // and its drawn distances are gone; the member rolls above are what the dice decide.
    // The park is the builder's: every night stands on the same pens.
    expect(new Set(nights.map((n) => JSON.stringify(n.park.pens.map((p) => p.corner)))).size).toBe(1)
  })

  it('a decision is two options or more that no other beats in every cost', () => {
    expect(undominated([{ s: 0, r: 2, m: 0 }, { s: 10, r: 0, m: 0 }, { s: 0, r: 0, m: 0 }])).toEqual([{ s: 0, r: 0, m: 0 }])
    expect(undominated([{ s: 0, r: 2, m: 0 }, { s: 10, r: 0, m: 0 }, { s: 0, r: 0, m: 1 }])).toHaveLength(3)
    expect(undominated([{ s: 5, r: 0, m: 0 }, { s: 5, r: 0, m: 0 }])).toHaveLength(2)
  })
})
