/**
 * The coordinating session's ruling R218 (2026-12-21): the night's lawn never draws over what stands on it. Laid as one
 * quad, two triangles 480 m across, the eye stood over a triangle whose near corner lay behind it and whose far corners lay
 * past the night's far plane; at sprawling, 4.5 m behind sensor 0's sign (383.16, 383.16, looking along the quad's
 * diagonal), the ground was drawn over everything standing on it and over the raised map's lower half, a flat dark plane
 * from the horizon down (the cold check's frame 509), and 0.16 m away it was not. Now no triangle of the lawn reaches
 * farther than the night's far plane, as the site stretches it.
 */
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { NIGHT_PRINT } from '../../../core/data/look.ts'
import { CELL_WORLD_METRES, SITE } from '../../../core/data/scale.ts'
import { getAsset } from '../../registry.ts'

it("lays the night's lawn in triangles shorter than the night's far plane, as the site stretches it", () => {
  const [w, , d] = assetSpec('ground.park').size
  // As firstPersonView.ts siteGround stands it: its length the site's width, its scale the site's height.
  const [sx, sz] = [(SITE.width * CELL_WORLD_METRES) / w, (SITE.height * CELL_WORLD_METRES) / d]
  const a = getAsset('ground.park', assetSpec('ground.park').size, 0, 'breach')
  let longest = 0
  a.root.traverse((o) => {
    const g = (o as { geometry?: { getAttribute(n: string): { count: number; getX(i: number): number; getZ(i: number): number } } }).geometry
    if (!g) return
    const p = g.getAttribute('position')
    for (let i = 0; i + 2 < p.count; i += 3)
      for (const [j, k] of [[i, i + 1], [i + 1, i + 2], [i + 2, i]] as const)
        longest = Math.max(longest, Math.hypot((p.getX(j) - p.getX(k)) * sx, (p.getZ(j) - p.getZ(k)) * sz))
  })
  a.dispose()
  expect(longest).toBeGreaterThan(0)
  expect(longest).toBeLessThan(NIGHT_PRINT.far)
})
