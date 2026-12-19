/** Look round twenty-three (stranger Q's finding 10, "hits land low-left of the dot"): the sight drawn at the print's middle is the round's line. */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import type { CameraView } from '../../contract/view.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { forward } from '../../core/geom/vec2.ts'
import { createNightEye } from './eye.ts'

describe("the night's eye", () => {
  it("draws the rules' ray through the print's middle at every distance, mid-stride, stopped and just bitten", () => {
    const [cols, rows] = [Math.round((NIGHT_PRINT.rows * 1280) / 800), NIGHT_PRINT.rows]
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 1280 / 800, NIGHT_PRINT.near, NIGHT_PRINT.far)
    const eyeOn = createNightEye(camera)
    let worst = 0
    for (const walked of [0, 0.19, 0.375, 0.56, 1.3, 956.86]) {
      for (const [yaw, pitch] of [[0, 0], [2.4, -0.17], [-1.1, 0.3]] as const) {
        for (const hitSecondsAgo of [null, 0.05, 0.1]) {
          const at = { x: 12, z: -40 }
          const eye: CameraView = { at: { x: at.x, y: PLAYER.eyeHeight, z: at.z }, yaw, pitch, fovDegrees: NIGHT_PRINT.fovDegrees, walked, hitSecondsAgo }
          eyeOn(eye)
          for (const d of [1.5, 5, 15, 40]) {
            const f = forward(yaw)
            // The round's line as the rules fly it (src/core/breach/shot.ts): from the eye along yaw and pitch.
            const p = new T.Vector3(at.x + f.x * d, PLAYER.eyeHeight + Math.tan(pitch) * d, at.z + f.z * d).project(camera)
            worst = Math.max(worst, Math.abs((p.x * cols) / 2), Math.abs((p.y * rows) / 2))
          }
        }
      }
    }
    // Before: 4.31 print pixels under the sight at 1.5 m mid-stride, 3.5 off 0.1 s after a bite (tools/look/aim-line.ts).
    expect(worst).toBeLessThan(0.01)
  })
})
