import { describe, expect, it } from 'vitest'
import type { PenPlan } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { roam } from './roam.ts'

describe('an animal ambling round its pen', () => {
  it('walks at the life-size pace the data gives, now that it is drawn life size', () => {
    const pen = { pen: 0, x: 0, z: 0, span: 72 } as PenPlan
    // Over many walks and rests (the eight is quicker on its straights than round its ends), the ground covered.
    let metres = 0
    let walking = 0
    for (let t = 0; t < 2000; t += 0.05) {
      const a = roam(pen, t)
      const b = roam(pen, t + 0.05)
      metres += Math.hypot(b.x - a.x, b.z - a.z)
      if (a.clip === 'walk') walking += 0.05
    }
    const pace = metres / walking
    expect(pace).toBeGreaterThan(PLAN_LOOK.roamSpeed * 0.9)
    expect(pace).toBeLessThan(PLAN_LOOK.roamSpeed * 1.1)
  })

  // Seen in play: the animals walked through the pool the look prints across the north of every paddock.
  it('keeps out of its pond and inside its fence', () => {
    for (const span of [72, 96, 120]) {
      const pen = { pen: 3, x: 240, z: 480, span } as PenPlan
      for (let t = 0; t < 600; t += 0.25) {
        const { x, z } = roam(pen, t)
        expect((z - pen.z) / span).toBeGreaterThan(PLAN_LOOK.pondReach)
        expect((z - pen.z) / span).toBeLessThan(0.95)
        expect((x - pen.x) / span).toBeGreaterThan(0.05)
        expect((x - pen.x) / span).toBeLessThan(0.95)
      }
    }
  })
})
