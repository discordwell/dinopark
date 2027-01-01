/** What his own pen writes on the printed map (ink.ts). */
import { describe, expect, it } from 'vitest'
import type { MapView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { distance } from '../../core/geom/vec2.ts'
import { AREA_SHAPE } from './areaSheet.ts'
import { guessOf } from './ink.ts'
import { offSheet } from './sheet.ts'

describe('the ring where he thinks he is', () => {
  // Fresh player two-4, 2026-12-23 (817): by the park's edge the ring's middle, which is never quite where he stands, lay off the printed sheet.
  it('has its middle on what is printed, and still holds the place he stands on', () => {
    const at = (x: number, y: number) => guessOf(AREA_SHAPE, { circle: { x, y, radius: 2 }, way: { fan: { x, y, yaw: 0, halfAngle: 0.3 } } } as unknown as MapView)!, ground = offSheet(AREA_SHAPE)
    for (const [x, y, you] of [[-1.4, 8, [0.2, 8.4]], [31, 21, [29.6, 19.7]], [12, 9, [12.5, 9.5]]] as const) {
      const g = at(x, y), middle = ground([g.x, g.y])
      expect(middle.x).toBeGreaterThanOrEqual(-1e-6)
      expect(middle.x).toBeLessThanOrEqual(30 * M + 1e-6)
      expect(middle.z).toBeGreaterThanOrEqual(-1e-6)
      expect(middle.z).toBeLessThanOrEqual(20 * M + 1e-6)
      expect(distance({ x: you[0] * M, z: you[1] * M }, middle)).toBeLessThanOrEqual(g.r / AREA_SHAPE.k)
    }
  })
})
