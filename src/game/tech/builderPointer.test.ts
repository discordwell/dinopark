import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { applyTopDown } from '../../gfx/rigs/topDown.ts'
import { pickGround, type CanvasRect } from './builderPointer.ts'

/** Where a ground point shows up on a canvas at `rect`, in CSS pixels, by projecting it forward. */
function screenOf(camera: PerspectiveCamera, rect: CanvasRect, x: number, z: number) {
  const ndc = new Vector3(x, 0, z).project(camera)
  return { x: rect.left + ((ndc.x + 1) / 2) * rect.width, y: rect.top + ((1 - ndc.y) / 2) * rect.height }
}

describe('pickGround', () => {
  it('finds the ground point drawn under the pointer, at any canvas size and position', () => {
    const rects: CanvasRect[] = [
      { left: 0, top: 0, width: 960, height: 540 },
      { left: 37, top: 12, width: 411, height: 733 },
      { left: 0, top: 0, width: 2560, height: 1440 },
    ]
    for (const rect of rects) {
      const camera = new PerspectiveCamera(50, rect.width / rect.height, 0.1, 500)
      for (let turns = 0; turns < 4; turns++) {
        applyTopDown(camera, { target: { x: 3, z: -2 }, distance: 25, turns })
        for (const [x, z] of [[3, -2], [-4.5, 6.25], [10, 1]] as const) {
          const at = screenOf(camera, rect, x, z)
          const picked = pickGround(camera, rect, at.x, at.y)
          expect(picked?.x).toBeCloseTo(x, 6)
          expect(picked?.z).toBeCloseTo(z, 6)
        }
      }
    }
  })

  it('finds nothing above the horizon', () => {
    const camera = new PerspectiveCamera(50, 1)
    camera.position.set(0, 5, 0)
    camera.updateMatrixWorld()
    expect(pickGround(camera, { left: 0, top: 0, width: 100, height: 100 }, 50, 10)).toBeNull()
  })
})
