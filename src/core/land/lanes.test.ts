/** His keepers' lanes by night (place/lanes.ts): sunk where he laid them and nowhere else, up at every door they begin at, and down to the floor of the pens whose keepers' gate opens on one. */
import { expect, it } from 'vitest'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { CELL_WORLD_METRES as M, SITE } from '../data/scale.ts'
import { isleWith } from '../testing/isleWith.ts'
import { alongWay } from './ground.ts'

it('are sunk along his own squares, and level at the doors they begin at', () => {
  const lanes = (a: { readonly site: { readonly laneParent: ArrayLike<number> } }): number => Array.from(a.site.laneParent).filter((p) => p >= 0).length
  const isle = isleWith((i) => i.areas.some((a) => a.id === startJourney(i).areas[0] && lanes(a) > 12)), j = startJourney(isle), id = j.areas[0]!
  const { level, park } = layLeg(isle, { ...j, seen: [id], leg: { kind: 'area', area: id } }), land = level.land!, his = new Set<number>(park.laid!.lane), roads = land.ways.filter((w) => w.kind === 'road')
  const cell = (x: number, z: number): number => Math.floor(z / M) * SITE.width + Math.floor(x / M)
  expect(roads.length).toBeGreaterThan(0)
  // A gate's own bit begins in its fence; the rest lies on his squares.
  for (const w of roads) for (const [x, z] of w.at.slice(w.id.startsWith('road:gate:') ? 2 : 0)) expect(his.has(cell(x, z)), `${w.id} at ${Math.round(x)},${Math.round(z)}`).toBe(true)
  expect(Math.min(...roads.flatMap((w) => w.at.map((p) => p[2])))).toBeLessThan(-2)
  for (const c of park.laid!.doors) {
    const at = { x: ((c % SITE.width) + 0.5) * M, z: (Math.floor(c / SITE.width) + 0.5) * M }, near = roads.map((w) => alongWay(w, at.x, at.z)).filter(({ d }) => d < 1)
    for (const { y } of near) expect(y, `the lane before the door at ${at.x},${at.z}`).toBeGreaterThan(-0.4)
  }
}, 180_000)
