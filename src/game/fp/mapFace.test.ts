import { describe, expect, it } from 'vitest'
import type { MapView } from '../../contract/view.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { SITE } from '../../core/data/scale.ts'
import { fitted, type Picture } from './mapFace.ts'

// A picture that frames the whole site straight down, a pixel a metre, as a stand-in for the builder's iso camera.
const M = 24
const picture: Picture = { canvas: { width: SITE.width * M, height: SITE.height * M } as HTMLCanvasElement, toPicture: (x, z) => ({ u: x / (SITE.width * M), v: z / (SITE.height * M) }) }
const map = (built: readonly [number, number][]): MapView => ({
  ground: Array.from({ length: SITE.width * SITE.height }, (_, i) => (built.some(([x, y]) => x + y * SITE.width === i) ? 'walk' : 'meadow')),
  pens: [], markers: [], facing: 0, raisedSeconds: 0, circle: null, notes: [], route: [],
})

describe('the map in your hands (R42)', () => {
  // Found by the coordinator in docs/proof/opening/07-map.png: the park sat small in a wide green field.
  it('shows the park as built filling the paper, a margin round it, at the face\'s shape', () => {
    const aspect = 1.6
    const crop = fitted(picture, map([[6, 8], [17, 8], [6, 9], [17, 9]]), M, aspect)
    const pad = MAP_FACE.fitCells
    // Twelve cells across plus the margin each side; the face's shape decides the height.
    expect(crop.w * SITE.width).toBeCloseTo(12 + 2 * pad)
    expect((crop.w * SITE.width * M) / (crop.h * SITE.height * M)).toBeCloseTo(aspect)
    expect(crop.x * SITE.width).toBeCloseTo(6 - pad)
    expect(crop.x + crop.w / 2).toBeCloseTo(12 / SITE.width)
  })

  it('keeps inside the picture, and shows all of it when nothing is built', () => {
    const crop = fitted(picture, map([[0, 0], [1, 0]]), M, 1.6)
    expect(crop.x).toBe(0)
    expect(crop.y).toBe(0)
    expect(fitted(picture, map([]), M, 1.6)).toEqual({ x: 0, y: 0, w: 1, h: 1 })
  })
})
