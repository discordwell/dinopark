/** The bridge a path goes over a staff path by, as the day draws it: "Bridge over a staff path: $1.0M" was said, and a flat walk lay across the road, with a "STAFF ONLY" gate as if it were cut (player c, 2026-12-30). */
import { expect, it } from 'vitest'
import { BRIDGE } from '../../assets/looks/brochure/index.ts'
import { act } from '../../core/frontback/actions.ts'
import { KIND, W, cellOf, newFbPark, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { fbEntities } from './fbScene.ts'
import { headroom, onBoards } from './walkBridge.ts'

const at = cellOf(12, 8), mid = { x: (xOf(at) + 0.5) * 24, z: (yOf(at) + 0.5) * 24 }
/** A staff path from the west to the east, a walk that comes down to it from the north, and one laid over it at `at`. */
function crossed(terrain: 'open' | 'water' = 'open'): FbPark {
  const bare = newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), kind = bare.kind.slice(), laneParent = bare.laneParent.slice(), pathParent = bare.pathParent.slice()
  if (terrain === 'open') for (let x = 8; x < 17; x++) { kind[cellOf(x, 8)] = KIND.lane; laneParent[cellOf(x, 8)] = -1 }
  for (let y = 4; y < 8; y++) { kind[cellOf(12, y)] = KIND.path; pathParent[cellOf(12, y)] = -1 }
  const out = act({ ...bare, round: 5, cashM: 100, kind, laneParent, pathParent, terrain: bare.terrain.map((t, c) => (terrain === 'water' && yOf(c) === 8 ? 'water' : t)) }, { type: 'walk', put: [at, at + W, at + 2 * W], take: [] })
  if (!out.ok) throw new Error(out.refusal.code)
  return out.park
}

it('stands over a road that goes on under it as it is, with no gate and no rail across it', () => {
  const drawn = fbEntities(crossed()), here = drawn.filter((e) => Math.abs(e.at.x - mid.x) < 12 && Math.abs(e.at.z - mid.z) < 12)
  const road = (x: number): number | undefined => drawn.find((e) => e.asset === 'ground.service-road' && e.at.x === mid.x + x && e.at.z === mid.z)?.variant
  expect(here.map((e) => e.asset).filter((a) => /^(walk|ground\.(path|service)|fence)/.test(a)).sort()).toEqual(['ground.service-road', 'walk.bridge'])
  expect(road(0)).toBe(road(24))
})
it('takes guests up and over between its rails, and leaves the keepers room under it however large people are drawn', () => {
  const park = crossed(), over = (x: number, z: number) => onBoards(park, { x: mid.x + x, y: 0, z: mid.z + z })
  expect([-12, -6, 0, 6, 12].map((z) => over(2, z).y)).toEqual([0, expect.closeTo(2.7, 0), BRIDGE.high, expect.closeTo(2.7, 0), 0])
  expect(Math.abs(over(8, 5).x - mid.x)).toBeLessThan(BRIDGE.half)
  expect(over(0, -20)).toEqual({ x: mid.x, y: 0, z: mid.z - 20 })
  expect(headroom(park, mid.x, mid.z, 4).size! * 4 * 1.9).toBeLessThanOrEqual(BRIDGE.high - BRIDGE.thick)
  expect(headroom(park, mid.x + 24, mid.z, 4)).toEqual({})
})
it('lies on boards over water, where the walk goes through a lake', () => {
  const here = fbEntities(crossed('water')).filter((e) => Math.abs(e.at.x - mid.x) < 12 && Math.abs(e.at.z - mid.z) < 12)
  expect(here.map((e) => e.asset).sort()).toEqual(['ground.water', 'walk.bridge'])
})
