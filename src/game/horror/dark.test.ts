/** R416: what the dark between the lamps goes by: where something burns, whether he is down in a lane, what lies near a way or water. */
import { describe, expect, it } from 'vitest'
import type { LandLevel } from '../../contract/land.ts'
import { oneNight } from '../../core/testing/oneNight.ts'
import { BEARINGS, glowsAt } from './dark.ts'

const land: LandLevel = oneNight('compact').level.land!
const lamp = (x: number, z: number, on = true): Parameters<typeof glowsAt>[2]['lamps'][number] => ({ key: `lamp:${x},${z}`, at: { x, y: 0, z }, colour: 0, on })
const glows = (lamps: Parameters<typeof glowsAt>[2]['lamps'], scene: Parameters<typeof glowsAt>[3] = {}, eye = { x: 0, z: 0 }): Float32Array => { const g = new Float32Array(BEARINGS); glowsAt(g, eye, { lamps }, scene); return g }

describe('the light over what burns far off', () => {
  it('is nowhere where nothing burns', () => {
    expect(Math.max(...glows([]))).toBe(0)
    expect(Math.max(...glows([lamp(0, 80, false)]))).toBe(0)
  })
  it('stands on the bearing of what burns, and not behind him', () => {
    // Bearing 0 is +Z; a quarter turn on is +X.
    const g = glows([lamp(80, 0), lamp(85, 4)]), east = BEARINGS / 4
    expect(g.indexOf(Math.max(...g))).toBe(east)
    expect(g[(east + BEARINGS / 2) % BEARINGS]).toBe(0)
  })
  it('is stronger over lamps that stand together than over one, and over a worse fire', () => {
    const top = (g: Float32Array): number => Math.max(...g)
    expect(top(glows([lamp(0, 80), lamp(4, 82), lamp(-4, 78)]))).toBeGreaterThan(1.8 * top(glows([lamp(0, 80)])))
    expect(top(glows([], { smoke: [{ at: { x: 0, y: 0, z: 300 }, strength: 3 }] }))).toBeGreaterThan(top(glows([], { smoke: [{ at: { x: 0, y: 0, z: 300 }, strength: 1 }] })))
  })
  it('comes and goes without a jump as he walks up to a lamp, and is gone by the time it lights the ground about him', () => {
    let was = Math.max(...glows([lamp(0, 80)]))
    for (let z = 0; z <= 72; z += 0.1) {
      const now = Math.max(...glows([lamp(0, 80)], {}, { x: 0, z }))
      expect(Math.abs(now - was)).toBeLessThan(0.01)
      was = now
    }
    expect(was).toBe(0)
  })
})
