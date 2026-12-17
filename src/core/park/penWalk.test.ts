/** Unit `park`: the pen walks of the first half (r5, r6, r42, r43, r44). */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { PenWalk } from '../../contract/game.ts'
import { PLAYER } from '../data/breach.ts'
import { DEMO_WALK_WARNING, RISK } from '../data/risk.ts'
import { TICK_HZ } from '../data/scale.ts'
import { memberId, penId, seedOf, viewId } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { buildPark, PLANS } from '../../testing/parks.ts'
import { penWalkAutopilot, penWalkWarning, riskWarning, startPenWalk, startTestRide, stepPenWalk } from './penWalk.ts'

const park = buildPark(PLANS.THRILL_SEEKER)

describe('pen walks', () => {
  it('r5, r42: a walk starts at the gate facing in, and the same seed draws the same sweet spot', () => {
    const walk = startPenWalk(park, { acts: [] }, penId(2), 'inspect', seedOf(3))
    expect(walk.player.at).toEqual(walk.gate)
    expect(startPenWalk(park, { acts: [] }, penId(2), 'inspect', seedOf(3))).toEqual(walk)
    expect(startPenWalk(park, { acts: [] }, penId(2), 'inspect', seedOf(4)).sweetSpot.at).not.toEqual(walk.sweetSpot.at)
    expect(JSON.parse(JSON.stringify(walk))).toEqual(walk)
  })

  it('r80: walking forward covers 3 m a second at 30 Hz', () => {
    let walk = startPenWalk(park, { acts: [] }, penId(2), 'demo', seedOf(3))
    const from = walk.player.at
    for (let t = 0; t < TICK_HZ; t++) walk = stepPenWalk(walk, park, { ...IDLE_INPUT, moveZ: 1 }).walk
    expect(distance(from, walk.player.at)).toBeCloseTo(PLAYER.walk, 5)
    expect(walk.tick).toBe(TICK_HZ)
  })

  it('r6: nothing in a pen walk can hurt the player, even standing on the animal for a minute', () => {
    let walk: PenWalk = startPenWalk(park, { acts: [] }, penId(2), 'inspect', seedOf(3))
    const kinds = new Set<string>()
    for (let t = 0; t < TICK_HZ * 60; t++) {
      const d = { x: walk.animal.at.x - walk.player.at.x, z: walk.animal.at.z - walk.player.at.z }
      const step = stepPenWalk(walk, park, { ...IDLE_INPUT, yawDelta: Math.atan2(-d.x, -d.z) - walk.player.yaw, moveZ: Math.hypot(d.x, d.z) > 0.2 ? 1 : 0 })
      for (const e of step.events) kinds.add(e.kind)
      expect(step.done).toBe(false)
      walk = step.walk
    }
    expect([...kinds].every((k) => k === 'walkFound')).toBe(true)
    expect(Object.keys(walk.player).sort()).toEqual(Object.keys(startPenWalk(park, { acts: [] }, penId(2), 'inspect', seedOf(3)).player).sort())
  })

  it('r42: holding use at the gate ends the walk only after the sweet spot', () => {
    const walk = startPenWalk(park, { acts: [] }, penId(1), 'inspect', seedOf(3))
    expect(stepPenWalk(walk, park, { ...IDLE_INPUT, use: true }).done).toBe(false)
    let w = walk
    let done = false
    for (let t = 0; t < TICK_HZ * 120 && !done; t++) {
      const step = stepPenWalk(w, park, penWalkAutopilot(w))
      w = step.walk
      done = step.done
    }
    expect(done).toBe(true)
    expect(w.sweetSpot.found).toBe(true)
  })

  it('r43: the test ride stands the player on the deck facing its pen, and they cannot walk off it', () => {
    const ride = startTestRide(park, viewId(5), seedOf(3))
    expect(ride.purpose).toBe('testRide')
    expect(ride.pen).toBe(penId(2))
    const step = stepPenWalk(ride, park, { ...IDLE_INPUT, moveZ: 1, use: true })
    expect(step.walk.player.at).toEqual(ride.player.at)
    expect(step.done).toBe(false)
  })

  it('r5, r44, R2: every first-half warning says the act is dangerous, and the errand names its escort', () => {
    expect(penWalkWarning({ purpose: 'demo' })).toBe(DEMO_WALK_WARNING)
    expect(penWalkWarning({ purpose: 'inspect' })).toBe(RISK.inspect.warning)
    expect(penWalkWarning({ purpose: 'testRide' })).toBe(RISK.testRide.warning)
    expect(riskWarning(park, 'errand', memberId(2))).toBe('Escort duty takes Dana off the rota. Moving a live animal is dangerous.')
    for (const text of [DEMO_WALK_WARNING, ...Object.values(RISK).map((r) => r.warning)]) {
      expect(text).toMatch(/dangerous/)
      expect(text).not.toMatch(/\bsafe\b|cannot hurt|can't hurt/i)
    }
  })
})
