import * as T from 'three'
import { expect, it } from 'vitest'
import { createStrikes } from './strikes.ts'

// Playtest far-6, 2026-12-25: he fired from among ferns, and the leaves a round shook off beside his face stood before him like fir trees, a third of the picture high.
it('what a round shakes out of the leaves beside his face is small in his picture', () => {
  const strikes = createStrikes(new T.ShaderMaterial())
  const eye = new T.Vector3(0, 1, 0)
  strikes.flown({ from: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 1, z: 12 }, in: null, leaves: { x: 0, y: 1, z: 0.8 } } as never, 0.3, 1, false, 1)
  const [m, at, size] = [new T.Matrix4(), new T.Vector3(), new T.Vector3()]
  let seen = 0
  for (const later of [1.05, 1.15, 1.3, 1.6]) {
    strikes.frame(later)
    strikes.object.traverse((o) => {
      const mesh = o as T.InstancedMesh
      if (!mesh.isInstancedMesh || !mesh.visible) return
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        m.decompose(at, new T.Quaternion(), size)
        // Its height is nine tenths of its size; he sees 52 degrees from top to bottom.
        expect(0.9 * size.y / Math.max(at.distanceTo(eye), 0.2)).toBeLessThan(0.1)
        seen++
      }
    })
  }
  expect(seen).toBeGreaterThan(20)
})
