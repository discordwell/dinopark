import { describe, expect, it } from 'vitest'
import type { PenPlan } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { roam } from './roam.ts'

describe('an animal ambling round its pen', () => {
  it('walks at the life-size pace the data gives, now that it is drawn life size', () => {
    const pen = { pen: 0, x: 0, z: 0, span: 72 } as PenPlan
    // Sample one whole walk between rests, finely, and measure the ground it covers.
    let start = 0
    while (roam(pen, start).clip === 'idle' || roam(pen, start - 0.05).clip === 'walk') start += 0.05
    let metres = 0
    let walking = 0
    for (let t = start; roam(pen, t).clip === 'walk'; t += 0.05) {
      const a = roam(pen, t)
      const b = roam(pen, t + 0.05)
      metres += Math.hypot(b.x - a.x, b.z - a.z)
      walking += 0.05
    }
    const pace = metres / walking
    expect(pace).toBeGreaterThan(PLAN_LOOK.roamSpeed * 0.9)
    expect(pace).toBeLessThan(PLAN_LOOK.roamSpeed * 1.1)
  })
})
