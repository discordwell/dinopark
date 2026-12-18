import { describe, expect, it } from 'vitest'
import { CABLE } from '../../core/data/look.ts'
import { collarPoints, createCables } from './cable.ts'

// Round eleven, from actors (stranger C's "rifle beside three dead raptors that E cannot take", breach-c n1-091):
// a straight black rod on the ground read as a long gun.
describe('a relay lead lies slack, not as a rod', () => {
  const run = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 12 }]
  it('wanders either side of its line, joined to both ends', () => {
    const lead = createCables([run])!.children[0] as unknown as { geometry: { attributes: { position: { count: number; getX(i: number): number; getZ(i: number): number } } } }
    const p = lead.geometry.attributes.position
    const xs = Array.from({ length: p.count }, (_, i) => p.getX(i))
    expect(Math.max(...xs)).toBeGreaterThan(CABLE.slack.amplitude * 0.6)
    expect(Math.min(...xs)).toBeLessThan(-CABLE.slack.amplitude * 0.6)
    expect(Math.max(...xs.map(Math.abs))).toBeLessThanOrEqual(CABLE.slack.amplitude + CABLE.width)
    const zs = Array.from({ length: p.count }, (_, i) => p.getZ(i))
    expect(Math.min(...zs)).toBeLessThan(0.1)
    expect(Math.max(...zs)).toBeGreaterThan(11.9)
  })
  it('its collars lie on it', () => {
    const collars = collarPoints([run])
    expect(collars[0]).toMatchObject({ x: 0, z: 0 })
    expect(collars.some((c) => Math.abs(c.x) > 0.05)).toBe(true)
  })
})
