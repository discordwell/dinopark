/** The kerb along the service road (R57, src/game/scene/kerb.ts): it runs along both sides of a road and breaks where another strip joins; a walk carries its own edge. */
import { describe, expect, test } from 'vitest'
import { REFLECTORS } from '../../core/data/look.ts'
import { kerbRuns, reflectorPoints, type Paved } from './kerb.ts'

const length = ([x0, z0, x1, z1]: readonly number[]) => Math.hypot(x1! - x0!, z1! - z0!)

describe('kerb', () => {
  test('a lone strip has a kerb on all four sides', () => {
    const runs = kerbRuns([{ x: 0, z: 0, halfX: 4, halfZ: 20, facing: 0, kerbed: true }])
    expect(runs).toHaveLength(4)
    expect(runs.map(length).sort((a, b) => a - b)).toEqual([8, 8, 40, 40])
  })

  test('where a second strip joins from the side, the first one\'s kerb opens for it and the second has none across its mouth', () => {
    const along: Paved = { x: 0, z: 0, halfX: 4, halfZ: 40, facing: 0, kerbed: true }
    // Running east from the first strip's centre line, across its +x edge.
    const branch: Paved = { x: 20, z: 0, halfX: 4, halfZ: 20, facing: Math.PI / 2, kerbed: true }
    const runs = kerbRuns([along, branch])
    // On the first strip's +x side the kerb is split by the 8 m mouth.
    const plusX = runs.filter(([x0, , x1]) => Math.abs(x0! - 4) < 1e-6 && Math.abs(x1! - 4) < 1e-6)
    expect(plusX).toHaveLength(2)
    expect(plusX.reduce((n, r) => n + length(r), 0)).toBeCloseTo(80 - 8, 0)
    // No kerb lies inside the first strip.
    expect(runs.every(([x0, z0, x1, z1]) => !(Math.abs((x0! + x1!) / 2) < 3.9 && Math.abs((z0! + z1!) / 2) < 39))).toBe(true)
  })

  test('a walk has no kerb of its own (its tile parts from the lawn), but a road\'s kerb still opens where the walk meets it', () => {
    const road: Paved = { x: 0, z: 0, halfX: 4, halfZ: 40, facing: 0, kerbed: true }
    const walk: Paved = { x: 20, z: 0, halfX: 4, halfZ: 20, facing: Math.PI / 2, kerbed: false }
    expect(kerbRuns([walk])).toEqual([])
    const runs = kerbRuns([road, walk])
    expect(runs.every(([x0, , x1]) => Math.abs(x0!) <= 4 + 1e-6 && Math.abs(x1!) <= 4 + 1e-6)).toBe(true)
    expect(runs.filter(([x0, , x1]) => Math.abs(x0! - 4) < 1e-6 && Math.abs(x1! - 4) < 1e-6)).toHaveLength(2)
  })
})

describe("R57: cat's eyes along the paving's edges", () => {
  test('two rows along a straight walk, one every REFLECTORS.every metres, none across where two pavings meet', () => {
    const strip = (x: number) => ({ key: `walk:${x}`, asset: 'ground.path' as const, at: { x, y: 0, z: 0 }, facing: 0, clip: null, clipTime: 0, scale: 1, length: 24, tint: 'none' as const })
    const eyes = reflectorPoints([strip(0), strip(24)])
    const sides = new Set(eyes.filter((e) => Math.abs(e.x - 12) < 20).map((e) => Math.sign(Math.round(e.z * 10))))
    expect(sides).toEqual(new Set([-1, 1]))
    // Two strips end to end: no row of eyes across the joint at x = 12.
    expect(eyes.filter((e) => Math.abs(e.x - 12) < 0.01 && Math.abs(e.z) < 1).length).toBe(0)
    const left = eyes.filter((e) => e.z < 0).map((e) => e.x).sort((a, b) => a - b)
    expect(left.at(-1)! - left[0]!).toBeGreaterThan(40)
    expect(left.length).toBeGreaterThanOrEqual(Math.floor(48 / REFLECTORS.every))
  })
})
