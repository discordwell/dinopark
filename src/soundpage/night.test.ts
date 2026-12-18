import { describe, expect, it } from 'vitest'
import { NIGHT_SOUNDS } from './night.ts'

describe("the night's sounds, one row each (round four)", () => {
  it('names each row once, and each makes a timeline to render', () => {
    expect(new Set(NIGHT_SOUNDS.map((r) => r.id)).size).toBe(NIGHT_SOUNDS.length)
    for (const r of NIGHT_SOUNDS) expect(r.make().seconds).toBeGreaterThan(0)
  })
})
