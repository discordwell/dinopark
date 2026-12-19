/**
 * Regression (look round twenty-nine, step 3, the blind pass on the held map, .audit/r29/guesses-after.json): a loose fan
 * drawn after the places hid the airstrip's ring whole when it lay across it (compact 04 and 05, exposed 12 at the
 * first frame up: the reader took the town for the nearest ring, 63 to 77 degrees off). The places go over the bearing.
 */
import { describe, expect, it, vi } from 'vitest'
import type { MapNightView } from '../../contract/way.ts'
import type { MapView } from '../../contract/view.ts'

const drawn: string[] = []
vi.mock('../../assets/looks/brochure/index.ts', async (load) => {
  const kit = await load<typeof import('../../assets/looks/brochure/index.ts')>()
  return {
    ...kit,
    pencilBearing: () => void drawn.push('bearing'),
    pencilPlace: (_c: unknown, _x: number, _y: number, kind: string) => void drawn.push(kind),
  }
})

const { drawPencil } = await import('./mapFace.ts')

describe('the pencil on the held map', () => {
  it('draws the places over the bearing, so a fan across a ring never hides it', () => {
    const map = { circle: { radius: 2 } } as unknown as MapView
    const night = {
      fan: { x: 10, y: 10, yaw: 0, halfAngle: 1 },
      rings: [{ kind: 'airfield', x: 10, y: 6, crossed: false, since: 0 }, { kind: 'town', x: 30, y: 30, crossed: true, since: 0 }],
      points: [{ kind: 'rack', x: 12, y: 8, emptied: false }],
      lesson: false,
    } as unknown as MapNightView
    drawPencil({} as CanvasRenderingContext2D, (x, z) => [x, z], map, night, 24)
    expect(drawn).toEqual(['bearing', 'go', 'done', 'ammo'])
  })
})
