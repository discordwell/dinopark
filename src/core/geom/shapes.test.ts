import { expect, it } from 'vitest'
import { createRng } from '../rng.ts'
import { gapTo, signedDistance, type Shape } from './shapes.ts'

it('gives the distance alone to the last bit of the whole answer', () => {
  const rng = createRng(7), at = (): { x: number; z: number } => ({ x: rng.next() * 12 - 2, z: rng.next() * 12 - 2 })
  for (let i = 0; i < 4000; i++) {
    const a = at(), b = at(), p = i % 9 === 0 ? a : at()
    const shapes: Shape[] = [
      { kind: 'circle', center: a, radius: 0.1 + rng.next() * 3 }, { kind: 'wall', a, b: i % 7 === 0 ? a : b, thickness: 0.05 + rng.next() },
      { kind: 'box', min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } },
    ]
    for (const s of shapes) expect(gapTo(s, p.x, p.z)).toBe(signedDistance(s, p).distance)
  }
})
