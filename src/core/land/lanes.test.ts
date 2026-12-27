/** R386 (playtest far-7, 2067 to 2108, the keepers' lane north of a pen: "so dark that I walked my face into crates and walls again and again ... Felt clumsy, not frightening. Worst stretch of part 8"). */
import { expect, it } from 'vitest'
import type { LandLevel } from '../../contract/land.ts'
import { gapTo } from '../geom/shapes.ts'
import { LAND } from '../data/land.ts'
import { distance } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { groundAt, topAt } from '../ground/world.ts'
import { goesUp, groundOf, intoTheCut, openBrink, upLampOf } from './ground.ts'
import { metresOf, pointAlong } from '../journey/roadLine.ts'
import { oneNight } from '../testing/oneNight.ts'
import { clearLanes, landColliders } from './lay.ts'

/** 599 (playtest far-11: fell into the keepers' lanes three times in a night, "40 s not knowing how to cross"). A drain's mouth is left out: it is the hidden way, in a hollow one walks out of. */
it('from wherever he stands at the open edge of a keepers’ lane he has a lit stair in sight within forty metres, or a footbridge within eighteen', () => {
  let [places, without] = [0, [] as string[]]
  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    const { level } = oneNight(park), land = level.land!, g = groundOf(land)
    const stairs = land.ways.filter(goesUp).map((w) => { const { post, glass } = upLampOf(w); return { ...glass, y: groundAt(level, post) + LAND.up.lamp.high } }), bridges = land.crossings.filter((c) => c.kind === 'deck').flatMap((c) => [c.a, c.b]), mouths = land.crossings.filter((c) => c.kind === 'pipe').flatMap((c) => [c.a, c.b])
    g.edges.forEach((e, i) => {
      const mid = { x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 }
      if (i % 3 !== 0 || e.pen !== undefined || e.high - e.low <= LAND.brink.from || !openBrink(land, mid, e.pen) || mouths.some((m) => distance(m, mid) < 6)) return
      const into = intoTheCut(g, e), you = { x: mid.x - into.x * 0.8, z: mid.z - into.z * 0.8 }, eye = { ...you, y: groundAt(level, you) + 1.62 }
      if (Math.abs(eye.y - 1.62 - e.high) > 0.8) return
      places++
      if (!stairs.some((s) => distance(s, you) < 40 && clear(level, eye, s)) && !bridges.some((b) => distance(b, you) < 18 && clear(level, eye, { ...b, y: topAt(level, b) + 0.9 }))) without.push(`${park} ${mid.x.toFixed(0)},${mid.z.toFixed(0)}`)
    })
  }
  expect(places).toBeGreaterThan(200)
  expect(without.length / places, without.slice(0, 6).join(' | ')).toBeLessThan(0.01)
}, 120_000)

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
