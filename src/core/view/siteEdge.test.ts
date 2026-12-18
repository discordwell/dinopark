import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import { cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { breachScenery } from './firstPersonView.ts'
import { cellAt } from '../ids.ts'
import { SITE_EDGE } from '../data/look.ts'

// Round eleven's blocks check (tools/look/blocks.ts), R126 (c): 1544, 1524 and 1564 points along the site's edge on
// the three reference parks where the walk stopped and nothing was drawn. The edge is the night's guest rail now,
// wherever the cell inside it is land, its inner face a hand's breadth inside the wall's.
describe('the site\'s edge is drawn where it stops you', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`the ${name} night`, () => {
      const act = cutAt(buildReferencePark(name)).act
      const m = act.level.cellWorldMetres
      const rails = breachScenery(act.level, act.park, act.risk).entities.filter((e) => e.key.startsWith('site:') && e.asset === SITE_EDGE.asset)
      const [, , deep] = assetSpec(SITE_EDGE.asset).size
      let land = 0
      const bare: string[] = []
      for (const c of act.level.geometry.colliders) {
        if (!c.id.startsWith('site:') || c.shape.kind !== 'wall') continue
        const { a, b, thickness } = c.shape
        const length = Math.hypot(b.x - a.x, b.z - a.z)
        for (let d = 0.5; d < length; d += 1) {
          const p = { x: a.x + ((b.x - a.x) * d) / length, z: a.z + ((b.z - a.z) * d) / length }
          // The cell just inside the wall.
          const inX = p.x <= 0 ? 0.5 : p.x >= act.level.geometry.bounds.max.x ? -0.5 : 0
          const inZ = p.z <= 0 ? 0.5 : p.z >= act.level.geometry.bounds.max.z ? -0.5 : 0
          const cell = cellAt(Math.floor(p.x / m + inX), Math.floor(p.z / m + inZ))
          if (cell === null || act.park.terrain[cell] === 'water') continue
          land++
          const met = rails.some((r) => {
            const along = Math.abs(r.facing) < 0.1 ? Math.abs(r.at.x - p.x) : Math.abs(r.at.z - p.z)
            const across = Math.abs(r.facing) < 0.1 ? Math.abs(r.at.z - p.z) : Math.abs(r.at.x - p.x)
            return along <= (r.length ?? 0) / 2 && across - deep / 2 <= thickness / 2 + SITE_EDGE.gap + 1e-6
          })
          if (!met) bare.push(`${c.id}@${d.toFixed(1)}`)
        }
      }
      expect(land).toBeGreaterThan(100)
      expect(bare).toEqual([])
    })
  }
})
