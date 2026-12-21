import { define, Cut, instance, paper, tile } from '../kit.ts'

/**
 * At night the lawn is laid in GROUND_TILES squares a side, not one quad. Laid as two triangles 480 m across, the eye
 * stood over one whose far corners lay beyond the night's far plane and whose near corner lay behind the eye; at some
 * places (sprawling, 4.5 m behind sensor 0's sign, at 383.16, 383.16, looking along the quad's diagonal) the ground was
 * drawn over everything standing on it, a flat dark plane from the horizon down that hid the raised map's lower half
 * too (the cold check's frame 509; 0.16 m away it did not happen). [the coordinating session's, R218, 2026-12-21]
 */
export const GROUND_TILES = 32

export default define('ground.park', (press) => {
  const m = new Cut(press)
  m.surface = tile.lawn
  const n = press.night ? GROUND_TILES : 1
  const step = 640 / n
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const [x0, x1, z0, z1] = [-320 + i * step, -320 + (i + 1) * step, -320 + j * step, -320 + (j + 1) * step]
      m.quad(paper, [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0])
    }
  return instance(m.finish(false))
})
