/**
 * The dressed level (src/core/view/dressing.ts): the walk drawn as a path inside its cells, rails
 * only where it faces a pen, nothing growing on the paving, and the same dressing every time.
 */
import { describe, expect, test } from 'vitest'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, CellKind } from '../../contract/level.ts'
import type { EntityView } from '../../contract/view.ts'
import { PLAYER } from '../data/breach.ts'
import { DRESSING, SITE_EDGE } from '../data/look.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { SITE } from '../data/scale.ts'
import { cellX, cellY } from '../ids.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { buildPark, cell, PLANS } from '../../testing/parks.ts'
import { bannerPosts, dressLevel, lampSpot, pavedLayout } from './dressing.ts'

const base = corridorLevel()
const walk = [6, 7, 8, 9, 11, 12, 13, 14].map((x) => cell(x, 10))
const park = { ...buildPark(PLANS.THRILL_SEEKER), walk, views: [] }
// The corridor's pen reaches down to row 9 here, so cells 8 to 12 of the walk face it.
const grid: CellKind[] = base.grid.map((k, i) => (Math.floor(i / SITE.width) === 9 && i % SITE.width >= 8 && i % SITE.width <= 12 ? 'emptyPen' : k))
const level: BreachLevel = { ...base, grid }
const m = level.cellWorldMetres

const centre = (c: SiteCell) => ({ x: (cellX(c) + 0.5) * m, z: (cellY(c) + 0.5) * m })
/** Whether (x, z) is inside a paving strip's rectangle. */
function onStrip(e: EntityView, x: number, z: number): boolean {
  const across = (e.length ?? 0) / 2
  const along = (e.scale * 24) / 2
  const turned = Math.abs(Math.sin(e.facing)) > 0.5
  const dx = Math.abs(x - e.at.x)
  const dz = Math.abs(z - e.at.z)
  return turned ? dx <= along && dz <= across : dx <= across && dz <= along
}

describe('the dressed level', () => {
  const dressed = dressLevel(level, park)
  const strips = dressed.filter((e) => e.key.startsWith('pave:'))

  test('the same level is dressed the same way, every key once', () => {
    expect(dressLevel(level, park)).toEqual(dressed)
    const keys = dressed.map((e) => e.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  test('the walk is a path narrower than its cells: paving at each walk cell centre, none a cell edge away from it', () => {
    for (const c of walk) {
      const { x, z } = centre(c)
      expect(strips.some((s) => onStrip(s, x, z))).toBe(true)
      expect(strips.some((s) => onStrip(s, x, z - m / 2 + 1))).toBe(false)
    }
    for (const s of strips.filter((e) => e.asset === 'ground.path' && !e.key.startsWith('pave:square'))) expect(s.length).toBe(DRESSING.walkWidth)
  })

  test('nothing grows on the paving, and lamps stand beside it', () => {
    const layout = pavedLayout(level, park)
    for (const p of dressed.filter((e) => e.asset.startsWith('plant.'))) {
      expect(strips.some((s) => onStrip(s, p.at.x, p.at.z)), p.key).toBe(false)
    }
    for (const c of walk) {
      const lamp = lampSpot(layout, c, m)
      expect(strips.some((s) => onStrip(s, lamp.x, lamp.z))).toBe(false)
      expect(Math.hypot(lamp.x - centre(c).x, lamp.z - centre(c).z)).toBeLessThan(DRESSING.walkWidth)
    }
  })

  test('guest rails stand only where the walk faces a pen', () => {
    const rails = dressed.filter((e) => e.key.startsWith('rail:'))
    expect(rails.length).toBeGreaterThan(0)
    for (const r of rails) {
      // North of the walk, beside the cells that face the pen.
      expect(r.at.z).toBeLessThan(10.5 * m)
      expect(r.at.x).toBeGreaterThanOrEqual(8 * m)
      expect(r.at.x).toBeLessThanOrEqual(13 * m)
    }
  })

  // Round nineteen: after a pull the player stood inside a guest rail (drawing only, no collider) between the walk
  // and the lever, its top lit red by the lever's lantern as a ribbed slab across the bottom of the frame.
  test('a lever stands in an opening of the guest rail: no rail runs within its reach', () => {
    const railRun = (e: EntityView) => {
      const [ux, uz] = [Math.abs(Math.cos(e.facing)), Math.abs(Math.sin(e.facing))]
      const half = (e.length ?? 0) / 2
      return Array.from({ length: 41 }, (_, k) => -half + (2 * half * k) / 40).map((d) => ({ x: e.at.x + ux * d, z: e.at.z + uz * d }))
    }
    // A lever in the north-west corner of walk cell 9, toward the pen, where the rails run.
    const box = { x: 9 * m + 4.5, z: 10 * m + 4.5 }
    const lever = { ...level.relays[0]!, cell: cell(9, 10), box, facing: Math.PI }
    const inReach = (e: EntityView) => railRun(e).some((p) => relayBoxGap(lever, p) <= PLAYER.relayReachMetres)
    const without = dressLevel({ ...level, relays: [] }, park).filter((e) => e.asset === 'fence.light')
    expect(without.filter(inReach).length).toBeGreaterThan(0)
    const rails = dressLevel({ ...level, relays: [lever] }, park).filter((e) => e.asset === 'fence.light')
    expect(rails.filter(inReach)).toEqual([])
    // The rest of the rail stands.
    expect(rails.length).toBeGreaterThan(without.length - without.filter(inReach).length - 1)
  })
})

// Round nineteen (stranger M, exposed p2-365: ran in place into the lake 30 s with no sign of being blocked): water
// blocks its whole cell, so a rail stands on the bank at the cell's edge wherever open ground meets it.
describe('the water\'s bank', () => {
  test('a rail stands on open ground along each edge it shares with water, where the water stops you', () => {
    const lake = cell(3, 3)
    const terrain = park.terrain.map((t, i) => (i === lake ? 'water' : t))
    const ground = level.grid.map((k, i) => (i === lake ? 'blocked' : i === cell(4, 3) ? 'open' : k))
    const rails = dressLevel({ ...level, grid: ground }, { ...park, terrain }).filter((e) => e.key.startsWith(`bankRail:${lake}:`))
    const east = rails.find((e) => e.key === `bankRail:${lake}:east`)
    expect(east?.asset).toBe(SITE_EDGE.asset)
    // On the land side of the water's edge, a hand's breadth off it, along the edge.
    expect(east!.at.x - 4 * m).toBeGreaterThan(0)
    expect(east!.at.x - 4 * m).toBeLessThan(0.5)
    expect(east!.at.z).toBeCloseTo(3.5 * m)
    expect(east!.length).toBe(m)
  })
})

describe('battery-lit banners (R102)', () => {
  const B = DRESSING.banner
  // A walk with a turn and a station's square off its far end: row 10 from x 6 to 14, then down x 14 to row 13.
  const bent = [...[6, 7, 8, 9, 10, 11, 12, 13, 14].map((x) => cell(x, 10)), ...[11, 12, 13].map((y) => cell(14, y))]
  const bentPark = { ...park, walk: bent }
  const bentGrid: CellKind[] = base.grid.map((k, i) => (bent.includes(i as SiteCell) ? 'path' : i === cell(14, 14) ? 'station' : k === 'path' ? 'open' : k))
  const bentLevel: BreachLevel = { ...base, grid: bentGrid }
  const layout = pavedLayout(bentLevel, bentPark)
  /** Every 2 m of the walk's centreline, with the way it runs there. */
  const points = bent.flatMap((c) => {
    const o = centre(c)
    return ([['north', 0, -1], ['south', 0, 1], ['east', 1, 0], ['west', -1, 0]] as const)
      .filter(([side]) => layout.joins.get(c)!.has(side))
      .flatMap(([, dx, dz]) => Array.from({ length: m / 4 }, (_, k) => ({ x: o.x + dx * 2 * k, z: o.z + dz * 2 * k, dx, dz })))
  })
  const covered = (pools: readonly { x: number; z: number }[]) => (p: (typeof points)[number]) =>
    pools.some((q) => Math.abs((q.x - p.x) * p.dx + (q.z - p.z) * p.dz) <= B.gap / 2 && Math.abs((q.x - p.x) * p.dz - (q.z - p.z) * p.dx) <= B.lateral)

  test('with no light at all, no point of the walk is more than half the gap from a banner, and none stands on the paving', () => {
    const { posts, blocked } = bannerPosts(bentLevel, bentPark, [])
    expect(blocked).toBe(0)
    expect(points.filter((p) => !covered(posts.map((e) => e.at))(p))).toEqual([])
    for (const e of posts) {
      expect([e.asset, e.clip]).toEqual(['prop.lamp', 'dead'])
      const c = (Math.floor(e.at.z / m) * SITE.width + Math.floor(e.at.x / m)) as SiteCell
      expect(layout.kind.get(c) === 'walk' && Math.abs(e.at.x - centre(c).x) < DRESSING.walkWidth / 2 && Math.abs(e.at.z - centre(c).z) < DRESSING.walkWidth / 2).toBe(false)
    }
    // No more than the gap asks for: one per gap along the walk's length, and one for the turn.
    expect(posts.length).toBeLessThanOrEqual(Math.ceil((bent.length * m) / B.gap) + 1)
  })

  test('a pool already there takes the place of a banner', () => {
    const lamp = centre(cell(8, 10))
    const alone = bannerPosts(bentLevel, bentPark, []).posts
    const beside = bannerPosts(bentLevel, bentPark, [lamp]).posts
    expect(beside.some((e) => Math.hypot(e.at.x - lamp.x, e.at.z - lamp.z) < B.gap / 2)).toBe(false)
    expect(beside.length).toBeLessThan(alone.length)
  })

  // Round nine (look, 2026-12-18): compact's first 30 s and exposed's whole first leg from the door ran on the
  // bunker's service road, which the survey skipped, so the first minute outside had nothing lit to walk to.
  test('the service road from the bunker door to the walk is surveyed as the walk is; another road is not', () => {
    // A road from the door at (6, 13) north to the walk at (6, 10), and a second road (12, 11..13) off the walk.
    const fromDoor = [11, 12, 13].map((y) => cell(6, y))
    const other = [11, 12, 13].map((y) => cell(12, y))
    const roads = [...fromDoor, ...other]
    const roadGrid: CellKind[] = bentGrid.map((k, i) => (roads.includes(i as SiteCell) ? 'path' : k))
    const roadLevel: BreachLevel = { ...bentLevel, grid: roadGrid, door: cell(6, 13) }
    const roadLayout = pavedLayout(roadLevel, bentPark)
    expect(roads.map((c) => roadLayout.kind.get(c))).toEqual(roads.map(() => 'road'))
    const { posts } = bannerPosts(roadLevel, bentPark, [])
    const near = (c: SiteCell) => posts.some((e) => Math.abs(e.at.x - centre(c).x) <= B.lateral && Math.abs(e.at.z - centre(c).z) <= B.gap / 2)
    expect(fromDoor.map(near)).toEqual(fromDoor.map(() => true))
    // The other road's far cells stand more than half a gap from the walk, and nothing is put up beside them.
    expect([cell(12, 12), cell(12, 13)].map(near)).toEqual([false, false])
  })
})
