import * as T from 'three'
import { expect, it } from 'vitest'
import type { Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { lampReachesFrame } from './night.ts'

// Look r27 step 7 (LAMP_CULL): a lamp is left out of the frame's slots only when no light of it can reach what the
// frame sees; above the frame it is kept, as it lights the ground in it.
it('keeps every lamp that can light the frame and leaves out one behind, beside or far beyond it', () => {
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 16 / 10, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.position.set(0, 1.6, 0)
  camera.lookAt(0, 1.6, -1)
  camera.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  const walk = (x: number, z: number): Light => [x, NIGHT_PRINT.lampHeight, z, NIGHT_PRINT.power.walkLamp, 'walk']
  const reaches = (l: Light) => lampReachesFrame(l, frustum)
  // In front, just behind (its pool spills ahead of the eye), over the frame's top edge, at the side within its pool.
  expect([walk(0, -20), walk(0, 6), [0, 40, -8, 11, 'walk'] as Light, walk(-24, -10)].map(reaches)).toEqual([true, true, true, true])
  // Well behind, far to the side behind the frame's edge, and beyond the fog by more than its shine on water.
  expect([walk(0, 30), walk(60, 10), walk(0, -90)].map(reaches)).toEqual([false, false, false])
})
