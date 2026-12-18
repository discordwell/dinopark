// Round eleven, step 2 (04 section 7 (2), DANGER): a big park's night lets out about the band's hunters.
// Six-round parks of the follower let out up to ten hunter packs through their fences; the night's
// first-timer roamed them for the hour (10 of 60 nights never ended, core-nights at the cut of round six).
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../contract/game.ts'
import { seedOf } from '../core/ids.ts'
import { DANGER } from '../core/data/level.ts'
import { nightOf } from '../core/frontback/night.ts'
import { parkAtRound } from '../core/frontback/play.ts'

describe('the band\'s danger (04 section 7 (2))', () => {
  it('six-round parks let out no more hunter packs through their fences than a raptor pen past the band', () => {
    const [, hi] = DANGER.loosePacks
    for (const seed of [1, 3, 6, 11, 30, 60]) {
      const level = (nightOf(parkAtRound(seed, 'follower', 6), seedOf(seed)).act as BreachAct).level
      const out = level.packs.filter((p) => p.species !== 'compy' && p.cause.kind === 'fence')
      expect(out.length, `follower seed ${seed}`).toBeLessThanOrEqual(hi + 1)
      // A held fence lets nothing out: every pack out by a fence is a loose animal's.
      const loosePens = new Set(level.animals.filter((a) => a.state === 'loose').map((a) => a.pen))
      for (const p of out) if (p.cause.kind === 'fence') expect(loosePens.has(p.cause.pen)).toBe(true)
    }
  }, 120_000)
})
