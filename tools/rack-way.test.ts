/**
 * Round twenty-two (R172 (3): on an island the first-timer walked 3668 m to the skilled player's 1959 m, going to racks
 * off its way). On the thin island at seed 2 the scripted first-timer, with 2 rounds in hand after its second job, went
 * to every rack in turn for 2 rounds each, the far ones too, and pulled its third job 867 s in, walking 3416 m. A person
 * who reads the racks' marks takes a rack on the way (BOT.rackDetourMetres) and goes to the nearest only when dry.
 */
import { describe, expect, it } from 'vitest'
import { playNight } from './night-measure.ts'
import { doorNight } from './night-lead.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'

describe('a scripted player with rounds in hand takes only the racks on its way', () => {
  it('the thin island at seed 2: the first-timer pulls its third job inside five minutes and walks under 2 km', () => {
    const jobs: number[] = []
    let walked = 0
    playNight(doorNight('thin' as Parameters<typeof doorNight>[0], 2), 'firstTimer', (t) => {
      if (t.before.act === 'breach' && t.after.act === 'breach') walked += Math.hypot(t.after.breach.player.at.x - t.before.breach.player.at.x, t.after.breach.player.at.z - t.before.breach.player.at.z)
      for (const e of t.events) if (e.kind === 'jobPulled') jobs.push(t.tick / TICK_HZ)
    })
    expect(jobs.length).toBeGreaterThanOrEqual(3)
    expect(jobs[2]!).toBeLessThan(300)
    expect(walked).toBeLessThan(2000)
  }, 120_000)
})
