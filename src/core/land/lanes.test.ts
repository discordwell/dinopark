/** R386 (playtest far-7, 2067 to 2108, the keepers' lane north of a pen: "so dark that I walked my face into crates and walls again and again ... Felt clumsy, not frightening. Worst stretch of part 8"). */
import { expect, it } from 'vitest'
import type { LandLevel } from '../../contract/land.ts'
import { gapTo } from '../geom/shapes.ts'
import { groundAt } from '../ground/world.ts'
import { metresOf, pointAlong } from '../journey/roadLine.ts'
import { oneNight } from '../testing/oneNight.ts'
import { clearLanes, landColliders } from './lay.ts'

it('whoever keeps to the middle of a keepers’ lane in the dark, give or take half a metre, walks into nothing that stands in it', () => {
  const parks = ['compact', 'sprawling', 'exposed'] as const
  let [walked, was, now, posts] = [0, 0, 0, 0]
  for (const park of parks) {
    const { level } = oneNight(park), land = level.land!, clear = clearLanes(land)
    posts += (clear.stakes ?? []).length
    const met = (of: LandLevel): number => {
      const bodies = landColliders(level, of).filter((c) => /^land:(crates|stack|rock|log):road:/.test(c.id))
      let n = 0
      for (const w of of.ways.filter((q) => q.kind === 'road' && q.id.startsWith('road:') && q.half >= 2.5)) {
        const line = w.at.map(([x, z]) => ({ x, z }))
        for (let m = 1; m < metresOf(line) - 1; m++) {
          const { at, along } = pointAlong(line, m), y = groundAt(level, at)
          if (of === land) walked++
          if ([-0.5, 0, 0.5].some((o) => bodies.some((c) => (c.band === undefined || (c.band.to > y + 0.45 && c.band.from < y + 1.2)) && gapTo(c.shape, at.x - along.z * o, at.z + along.x * o) < 0.35))) n++
        }
      }
      return n
    }
    was += met(land); now += met(clear)
  }
  expect(walked).toBeGreaterThan(100)
  // As they were laid till 2026-12-26, for it to be a test of anything.
  expect(was / walked).toBeGreaterThan(0.1)
  expect(now / walked).toBeLessThan(0.01)
  // And the walls' foot gives him back his light.
  expect(posts).toBeGreaterThan(walked / 12)
}, 120_000)
