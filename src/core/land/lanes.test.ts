/** His back areas by night (place/paths.ts `layBackAreas`), and what of the land hangs on his ways. */
import { expect, it } from 'vitest'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { CELL_WORLD_METRES as M, SITE } from '../data/scale.ts'
import { isleWith, withKind } from '../testing/isleWith.ts'
import type { BreachAct } from '../../contract/game.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { groundOf, liesBy, surfaceAt } from './ground.ts'
import { landOf } from './lay.ts'
import { bends } from './place/paths.ts'
import { fromSegment } from './place/route.ts'
import { LAND } from '../data/land.ts'
import { landIsle } from '../areas/acts.ts'
import { layVisit } from '../visit/lay.ts'

// Till 2026-12-30 they were sunk 2.4 m deep and open, with stairs up out of them. "I don't think it makes sense for staff paths to be open trenches!" (the owner, 2026-12-29)
it('lie on the level, gravel on every square he laid, and nothing is dug under them', () => {
  const lanes = (a: { readonly site: { readonly laneParent: ArrayLike<number> } }): number => Array.from(a.site.laneParent).filter((p) => p >= 0).length
  const isle = isleWith((i) => i.areas.some((a) => a.id === startJourney(i).areas[0] && lanes(a) > 12)), j = startJourney(isle), id = j.areas[0]!
  const { level, park } = layLeg(isle, { ...j, seen: [id], leg: { kind: 'area', area: id } }), land = level.land!, g = groundOf(land), walked = new Set<number>(park.laid!.walk)
  expect(land.ways.filter((w) => w.kind === 'road' || w.kind === 'steps')).toEqual([])
  expect(land.pits.filter((p) => p.pen === undefined && !p.id.startsWith('mouth:')).map((p) => p.id)).toEqual([])
  for (const c of park.laid!.lane) {
    const at = { x: ((c % SITE.width) + 0.5) * M, z: (Math.floor(c / SITE.width) + 0.5) * M }
    if (!walked.has(c)) expect(liesBy(land, 'drive', at), `gravel on ${c}`).toBe(true)
    expect(surfaceAt(g, at.x, at.z), `the ground of ${c}`).toBeGreaterThan(-0.3)
  }
  expect(park.laid!.lane.length).toBeGreaterThan(12)
}, 180_000)

/** A bare stables of his on the calm night, and the middles of open ground there with nothing for two squares about them, no two of them within five squares. */
function bareGround(): { readonly level: BreachAct['level']; readonly park: BreachAct['park']; readonly open: readonly number[] } {
  const { isle, id } = withKind({ ...landIsle(3, { cashM: 900, crates: [] }), cashM: 900 }, 'stables', 0), { level, park } = layVisit(isle, id, 'calm'), taken = new Set<number>([...park.laid!.walk, ...park.laid!.lane, ...park.laid!.growth.map((g) => g.cell)])
  const free = (x: number, y: number): boolean => { const c = y * SITE.width + x; return x > 0 && y > 0 && x < SITE.width - 1 && y < SITE.height - 1 && level.grid[c] === 'open' && !taken.has(c) && level.houses?.area.some((b) => (x + 1) * M > b.min.x && x * M < b.max.x && (y + 1) * M > b.min.z && y * M < b.max.z) !== true }
  const open: number[] = []
  for (let y = 2; y < SITE.height - 2; y++) for (let x = 2; x < SITE.width - 2; x++) if ([-2, -1, 0, 1, 2].every((i) => [-2, -1, 0, 1, 2].every((k) => free(x + i, y + k))) && open.every((c) => Math.max(Math.abs((c % SITE.width) - x), Math.abs(Math.floor(c / SITE.width) - y)) >= 5)) open.push(y * SITE.width + x)
  return { level, park, open }
}
const middleOf = (c: number): { readonly x: number; readonly z: number } => ({ x: ((c % SITE.width) + 0.5) * M, z: (Math.floor(c / SITE.width) + 0.5) * M })

// 687 again: three of 1332 zones had a deck on a square of walk over the river, its foot on the bed.
it('and the river passes under a guests’ deck in a pipe: the deck stands level', () => {
  const { level, park, open } = bareGround(), across = open[0]!, water = [-2, -1, 1, 2].map((d) => across + d), walk = [across - SITE.width, across, across + SITE.width]
  const terrain = park.terrain.map((t, c) => (water.includes(c) ? ('water' as const) : t)), grid = level.grid.map((k, c) => (walk.includes(c) ? ('path' as const) : k)), laid = { ...park.laid!, walk: [...park.laid!.walk, ...walk] as SiteCell[] }
  const deck = { id: 1 as never, pen: 1 as never, kind: 'deck' as const, cells: [across as SiteCell], dve: 0 }
  const height = (views: typeof park.views): number => surfaceAt(groundOf(landOf({ ...level, grid }, { ...park, terrain, views, laid }, [], true)!), middleOf(across).x, middleOf(across).z)
  expect(height([])).toBeLessThan(-1.5)
  expect(height([deck])).toBeGreaterThan(-0.3)
}, 60_000)

// 672 (2026-12-28, island 47 of the search): a kiosk of the day's walk stood eight metres before the gate to the road, in the middle, and he went out by its side.
it('leaves nothing of the day’s walk in the middle of the way in from the gate to the road', () => {
  const { isle, id } = withKind({ ...landIsle(3, { cashM: 900, crates: [] }), cashM: 900 }, 'stables', 0), { level, park } = layVisit(isle, id, 'calm')
  const kiosk = (key: string, across: number, out: number) => ({ key, asset: 'prop.ices' as const, at: fromGateFrame(level.way!, across, out), facing: 0, variant: 0 })
  const land = landOf({ ...level, stations: [] }, { ...park, laid: { ...park.laid!, beside: [kiosk('in the way', 0, 8), kiosk('farther in', 0, 24), kiosk('at its side', 9, 8)] } }, [], true)!
  expect(land.things.some((t) => t.id === 'in the way')).toBe(false)
  expect(land.things.some((t) => t.id === 'farther in' || t.id === 'at its side'), 'the others where there is room for them').toBe(true)
}, 60_000)

it('has footbridges that go on another way where the way they carry does, and straight ones left whole', () => {
  const at = (n: number, x: (i: number) => number, z: (i: number) => number) => Array.from({ length: n + 1 }, (_, i) => ({ x: x(i), z: z(i) }))
  // East for twenty metres, and south for twenty.
  const corner = [...at(40, (i) => i / 2, () => 0), ...at(39, () => 20, (i) => (i + 1) / 2)], ends = [0, ...bends(corner, 0, corner.length - 1)]
  expect(ends.slice(1)).toEqual([40, corner.length - 1])
  expect(bends(at(80, (i) => i / 2, (i) => (i * (80 - i)) / 800), 0, 80)).toEqual([80])
  for (let k = 1; k < ends.length; k++) for (const p of corner.slice(ends[k - 1], ends[k]! + 1)) { const [a, b] = [corner[ends[k - 1]!]!, corner[ends[k]!]!]; expect(fromSegment([a.x, a.z], [b.x, b.z], p)).toBeLessThanOrEqual(LAND.bridgeStrays) }
})
