/** R416: what the dark between the lamps goes by: where something burns, whether he is down in a lane, what lies near a way or water. */
import { DataUtils, Vector2 } from 'three'
import { describe, expect, it } from 'vitest'
import type { LandLevel } from '../../contract/land.ts'
import { groundOf, surfaceAt, walled } from '../../core/land/ground.ts'
import { oneNight } from '../../core/testing/oneNight.ts'
import { BEARINGS, glowsAt, laneAt, layOf } from './dark.ts'
import { earth } from './earth.ts'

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

describe('a keepers’ lane', () => {
  const g = groundOf(land), lanes = land.ways.filter((w) => w.kind === 'road' && w.at.length > 1)
  it('is known from its floor, with how high its rim lies, and not from the ground beside it', () => {
    const deep = lanes.flatMap((w) => w.at.map(([x, z]) => ({ x, z }))).filter(({ x, z }) => surfaceAt(g, x, z) < -1.8)
    expect(deep.length).toBeGreaterThan(0)
    for (const { x, z } of deep) {
      const into = new Vector2()
      laneAt(into, { land }, x, z, Infinity)
      expect(into.x).toBe(1)
      expect(into.y).toBeGreaterThan(surfaceAt(g, x, z) + 1.2)
    }
    const above = land.ways.filter((w) => w.kind === 'walk').flatMap((w) => w.at.map(([x, z]) => ({ x, z }))).filter(({ x, z }) => surfaceAt(g, x, z) > -0.3 && !land.ways.some((w) => walled(w) && w.at.some(([a, b]) => Math.hypot(a - x, b - z) < 8)))
    for (const { x, z } of above) { const into = new Vector2(); laneAt(into, { land }, x, z, Infinity); expect(into.x).toBe(0) }
  })
  it('comes over a moment, not at a step', () => {
    const [x, z] = lanes.flatMap((w) => w.at).find(([a, b]) => surfaceAt(g, a, b) < -1.8)!, into = new Vector2()
    laneAt(into, { land }, x, z, 1 / 60)
    expect(into.x).toBeGreaterThan(0)
    expect(into.x).toBeLessThan(0.1)
  })
})

it('tells the metres to a way and to water, below 0 inside them', () => {
  const ground = earth({ land }), { data, width } = layOf({ land }, ground.heights).image as { data: Uint16Array; width: number }, { min } = land.bounds
  const at = (x: number, z: number): number[] => [0, 1, 2].map((c) => DataUtils.fromHalfFloat(data[(Math.round(z - min.z) * width + Math.round(x - min.x)) * 4 + c]!))
  const walk = land.ways.find((w) => w.kind === 'walk' && w.half > 1)!, [a, b] = [walk.at[0]!, walk.at[1]!]
  expect(at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)[0]).toBeLessThan(0)
  for (const w of land.ways) if (w.kind === 'stream') expect(at(...(w.at[0]!.slice(0, 2) as [number, number]))[1]).toBeLessThan(0.8)
})
