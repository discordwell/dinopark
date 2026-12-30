/** jobs-4, 2026-12-30 (e 93): after "Move to another zone" the pen hung in the old one, and the others were lit only once he had turned the wheel all the way out. */
import { expect, it } from 'vitest'
import { framed } from './framed.ts'

it('has every place in the window, clear of its edges, and is no nearer than asked', () => {
  const places = [{ x: 0, z: 0 }, { x: 2160, z: 480 }, { x: 720, z: 1440 }], aspect = 1.6
  for (const least of [100, 5000]) {
    const v = framed(places, aspect, least)
    expect(v.half).toBeGreaterThanOrEqual(least)
    for (const p of places) {
      const dx = p.x - v.x, dz = p.z - v.z
      expect(Math.abs(dx - dz) * Math.SQRT1_2).toBeLessThan(v.half * aspect * 0.9)
      expect(Math.abs(dx + dz) * Math.SQRT1_2 * 0.5).toBeLessThan(v.half * 0.9)
    }
  }
})
