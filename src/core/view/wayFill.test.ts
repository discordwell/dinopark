import { describe, expect, it } from 'vitest'
import { WAY_LAMPS } from '../data/look.ts'
import { fillAlong } from './firstPersonView.ts'

// Look round twenty-eight, step 1 (tools/look/way-gaps.ts: a walker going by the frame alone had nothing of the way in its frame
// for 21 s on exposed's walk to the shelter, where the lit path ran past cells whose lamps stood 58 m apart).
describe('the way lit where it runs dark', () => {
  // A straight way north, a point a metre, lit for its first 10 m and its last 10 m.
  const points = Array.from({ length: 141 }, (_, i) => ({ x: 0, z: -i }))
  const lit = (p: { z: number }) => p.z > -10 || p.z < -130

  it('stands a lamp every fill metres back from where the dark ends, none crowding the lamp it leaves', () => {
    const fills = fillAlong(points, lit)
    const zs = fills.map((p) => -p.z).sort((a, b) => a - b)
    expect(zs.length).toBeGreaterThan(0)
    for (let i = 1; i < zs.length; i++) expect(zs[i]! - zs[i - 1]!).toBeCloseTo(WAY_LAMPS.fill, 0)
    // No dark stretch longer than fill between lit ground and lamps.
    expect(zs[0]! - 9).toBeLessThanOrEqual(WAY_LAMPS.fill + 1)
    expect(zs[0]! - 9).toBeGreaterThanOrEqual(WAY_LAMPS.fill / 2)
    expect(131 - zs[zs.length - 1]!).toBeLessThanOrEqual(WAY_LAMPS.fill + 1)
    // To the way's right (walking -z, facing yaw 0, +x is to the right).
    for (const p of fills) expect(p.x).toBeCloseTo(WAY_LAMPS.aside)
  })

  it('keeps each lamp where it stood as you walk the dark toward it', () => {
    const ahead = (from: number) => fillAlong(points.slice(from), lit).map((p) => Math.round(p.z))
    const all = ahead(0)
    // From 40 m on, the lamps still ahead are the same lamps.
    expect(ahead(40)).toEqual(all.filter((z) => z <= -40))
  })
})
