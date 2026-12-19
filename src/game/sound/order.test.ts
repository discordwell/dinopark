/**
 * Sound thirteen, the night's order (NIGHT_ORDER): one meaning at a time. Sound twelve's recorded nights found a follower's
 * chuckle in the same frame as a rise (sprawling seed 1, 66.07 s) and two inside a mate's cry (seed 2, 382.4 and 383.4 s
 * against the cry at 382.7 s): "watching" on top of "coming" and of "you killed its mate".
 */
import { describe, expect, it } from 'vitest'
import { PACK_FOLLOW } from '../../core/data/sound.ts'
import { createFollow } from './follow.ts'
import { holdOf } from './order.ts'
import type { HeardAnimal } from './scene.ts'

const FRAME = 1 / 60
const AHEAD = 0.35

/** Followers round you, a night's worth of frames, and the holds the cues start at their frames: every chuckle due after. */
function night(holders: readonly { readonly sound: 'pack.cry' | 'pack.rise'; readonly t: number }[], followers: number, seconds: number, still: boolean) {
  const follow = createFollow()
  const animals: HeardAnimal[] = Array.from({ length: followers }, (_, i) => ({ at: { x: 16 * Math.cos(i), z: 16 * Math.sin(i) }, kind: 'velociraptor', hunts: true, key: `actor:${i + 1}`, following: true }))
  const holds = holders.map((h) => ({ ...h, hold: holdOf(h.sound, h.t)! }))
  const due: { readonly t: number; readonly feet?: number; readonly framed: number }[] = []
  for (let now = 0; now < seconds; now += FRAME) {
    // A cue is heard on the frame it is sent: its hold reaches the followers then, not before.
    for (const h of holds) if (h.t >= now && h.t < now + FRAME) follow.hold(h.hold.from, h.hold.to)
    for (const c of follow.update(animals, now, now + AHEAD, still ? { x: 0, z: 0 } : { x: now, z: 0 }, () => true)) due.push({ t: c.t, ...(c.feet !== undefined ? { feet: c.feet } : {}), framed: now })
  }
  return { holds, due }
}

describe('sound thirteen: one meaning at a time', () => {
  it('names the followers as giving way to the cry and the rise, and to every warning', () => {
    for (const sound of ['pack.cry', 'pack.rise', 'animal.hurt', 'animal.hiss', 'animal.call', 'animal.tell', 'animal.coming', 'big.call'] as const) expect(holdOf(sound, 0)?.gives, sound).toContain('followers')
    // Your own steps hold nothing; any other night cue lets your hurt breath and heart step aside.
    expect(holdOf('step.walk', 0)).toBeNull()
    expect(holdOf('rack.take', 0)?.gives).toEqual(['hurt'])
  })

  it('never lets a chuckle or a follower\'s feet share the air with a mate\'s cry or a rise heard after it was planned', () => {
    // Six followers is also the regression for a hang: chuckles pushed one apart in turn came to the same place again
    // by a last bit of floating point, and the followers' clock never returned (follow.ts EPSILON).
    for (const followers of [1, 2, 4, 6]) {
      const holders = [
        { sound: 'pack.rise' as const, t: 7.3 },
        { sound: 'pack.cry' as const, t: 19.1 },
        { sound: 'pack.rise' as const, t: 20.2 },
        { sound: 'pack.cry' as const, t: 33.05 },
      ]
      for (const still of [true, false]) {
        const { holds, due } = night(holders, followers, 45, still)
        expect(due.length, `${followers} followers`).toBeGreaterThan(4)
        for (const h of holds) {
          // A chuckle planned after the hold was heard lands wholly outside it (PACK_FOLLOW.apartSeconds long).
          for (const c of due.filter((c) => c.framed >= h.t)) {
            expect(c.t + PACK_FOLLOW.apartSeconds <= h.hold.from || c.t >= h.hold.to, `${followers}: chuckle at ${c.t.toFixed(2)} in ${h.sound} ${h.hold.from.toFixed(2)}-${h.hold.to.toFixed(2)}`).toBe(true)
            if (c.feet !== undefined) for (const step of PACK_FOLLOW.feet.steps) expect(c.feet + step <= h.hold.from || c.feet + step >= h.hold.to).toBe(true)
          }
        }
      }
    }
  })

  it('makes a chuckle due inside a hold wait until it is over, not drop it', () => {
    const { holds, due } = night([{ sound: 'pack.cry', t: 1 }], 1, 12, false)
    const after = due.filter((c) => c.t >= holds[0]!.hold.to)
    expect(after.length).toBeGreaterThan(0)
    expect(after[0]!.t - holds[0]!.hold.to).toBeLessThan(PACK_FOLLOW.everySeconds[1])
  })

})
