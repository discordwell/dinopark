/** His keepers' lanes by night (place/lanes.ts): sunk where he laid them and nowhere else, up at every door they begin at, and down to the floor of the pens whose keepers' gate opens on one. */
import { expect, it } from 'vitest'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { kindOf } from '../data/areas.ts'
import { CELL_WORLD_METRES as M, SITE } from '../data/scale.ts'
import { isleWith } from '../testing/isleWith.ts'
import { isLift } from '../breach/chair.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { alongWay, groundOf, surfaceAt } from './ground.ts'
import { landOf } from './lay.ts'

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

it('are not sunk where a cable’s stair comes down', () => {
  const isle = isleWith((i) => startJourney(i).areas.some((id) => kindOf(id) === 'high')), j = startJourney(isle), n = j.areas.findIndex((id) => kindOf(id) === 'high')
  const { level, park } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: j.areas[n]! } })
  const line = level.own!.lines!.find(isLift)!, { stair: { foot }, turn } = line.stations[line.lift.station]!, under = Math.floor(foot.z / M) * SITE.width + Math.floor(foot.x / M)
  // A lane of his that goes on under the stair's foot to the station itself, from the side the stair comes down to; and the cable as the night has it (breach/liftLine.ts).
  const away = { west: -1, east: 1, north: -SITE.width, south: SITE.width }[turn], lane = [3, 2, 1, 0, -1].map((k) => (under + k * away) as SiteCell), grid = level.grid.map((k, c) => (lane.includes(c as SiteCell) ? ('path' as const) : k))
  const own = { ...park.own!, lines: [...(park.own?.lines ?? []).filter((l) => l.id !== line.line.id), line.line] }, land = landOf({ ...level, grid }, { ...park, own, laid: { ...park.laid!, lane: [...park.laid!.lane, ...lane], walk: park.laid!.walk.filter((c) => !lane.includes(c)) } })!
  expect(Math.abs(surfaceAt(groundOf(land), foot.x, foot.z))).toBeLessThan(0.3)
  // The rest of it lies sunk.
  expect(Math.min(...lane.slice(0, 3).map((c) => surfaceAt(groundOf(land), (c % SITE.width + 0.5) * M, (Math.floor(c / SITE.width) + 0.5) * M)))).toBeLessThan(-2)
}, 180_000)
