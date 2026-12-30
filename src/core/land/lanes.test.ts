/** His keepers' lanes by night (place/lanes.ts): sunk where he laid them and nowhere else, up at every door they begin at, and down to the floor of the pens whose keepers' gate opens on one. */
import { expect, it } from 'vitest'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { CELL_WORLD_METRES as M, SITE } from '../data/scale.ts'
import { isleWith, legInto, withKind } from '../testing/isleWith.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { BreachAct } from '../../contract/game.ts'
import { isLift } from '../breach/chair.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { alongWay, groundOf, liesBy, surfaceAt } from './ground.ts'
import { landOf } from './lay.ts'
import { bends } from './place/paths.ts'
import { fromSegment } from './place/route.ts'
import { LAND } from '../data/land.ts'
import { landIsle } from '../areas/acts.ts'
import { layVisit } from '../visit/lay.ts'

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
  // A zoo on high ground, whose own way to its hall is a cable (9 of 10 islands have it, 2026-12-28).
  const { level, park } = [5, 6, 7, 8].reduce<BreachAct | null>((found, n) => { if (found) return found; const { act } = legInto(playIsle(n, landingZoo(n), 'sensible', 14).isle, 'high'); return act.level.own?.lines?.some(isLift) === true ? act : null }, null)!
  const line = level.own!.lines!.find(isLift)!, { stair: { foot }, turn } = line.stations[line.lift.station]!, under = Math.floor(foot.z / M) * SITE.width + Math.floor(foot.x / M)
  // A lane of his that goes on under the stair's foot to the station itself, from the side the stair comes down to; and the cable as the night has it (breach/liftLine.ts).
  const away = { west: -1, east: 1, north: -SITE.width, south: SITE.width }[turn], lane = [3, 2, 1, 0, -1].map((k) => (under + k * away) as SiteCell), grid = level.grid.map((k, c) => (lane.includes(c as SiteCell) ? ('path' as const) : k))
  const own = { ...park.own!, lines: [...(park.own?.lines ?? []).filter((l) => l.id !== line.line.id), line.line] }, land = landOf({ ...level, grid }, { ...park, own, laid: { ...park.laid!, lane: [...park.laid!.lane, ...lane], walk: park.laid!.walk.filter((c) => !lane.includes(c)) } })!
  expect(Math.abs(surfaceAt(groundOf(land), foot.x, foot.z))).toBeLessThan(0.3)
  // The rest of it lies sunk: deep enough to hide a man who crouches.
  expect(Math.min(...lane.slice(0, 3).map((c) => surfaceAt(groundOf(land), (c % SITE.width + 0.5) * M, (Math.floor(c / SITE.width) + 0.5) * M)))).toBeLessThan(-1.5)
}, 180_000)

// Island 42 of the scripted ones, 2026-12-28: his riding trail went along a lane behind his barns, and round the corner. The lane lay sunk, and the trail went over all of it on one footbridge, straight through both barns.
it('are level where his riders’ trail goes along one, and no footbridge goes through a house of his', () => {
  const { isle, id } = withKind({ ...landIsle(3, { cashM: 900, crates: [] }), cashM: 900 }, 'stables', 0)
  const { level, park } = layVisit(isle, id, 'calm'), barns = park.stands!.filter((s) => s.what === 'barn'), [x0, x1, y0, y1] = [Math.min(...barns.map((b) => b.x)) - 1, Math.max(...barns.map((b) => b.x + b.w)), Math.min(...barns.map((b) => b.y)) - 1, Math.max(...barns.map((b) => b.y + b.d)) - 1]
  // Up one side of them, along behind and down the other: a lane, and the trail on it.
  const round = [...Array.from({ length: y1 - y0 + 1 }, (_, i) => [x0, y1 - i]), ...Array.from({ length: x1 - x0 - 1 }, (_, i) => [x0 + 1 + i, y0]), ...Array.from({ length: y1 - y0 + 1 }, (_, i) => [x1, y0 + i])] as [number, number][], lane = round.map(([x, y]) => (y * SITE.width + x) as SiteCell)
  expect(x0 >= 0 && y0 >= 0 && x1 < SITE.width).toBe(true)
  const grid = level.grid.map((k, c) => (lane.includes(c as SiteCell) ? ('path' as const) : k)), ride = [[x0, y1 + 1] as const, ...round, [x1, y1 + 1] as const].map(([x, y]) => ({ x: (x + 0.5) * M, z: (y + 0.5) * M }))
  const land = landOf({ ...level, grid }, { ...park, laid: { ...park.laid!, lane, doors: [], ride, walk: park.laid!.walk.filter((c) => !lane.includes(c)) } })!, ground = groundOf(land)
  for (const c of land.crossings) for (let t = 0; t <= 1; t += 0.02) {
    const p = { x: c.a.x + (c.b.x - c.a.x) * t, z: c.a.z + (c.b.z - c.a.z) * t }
    expect(level.houses!.area.some((b) => p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z), `${c.id} at ${p.x.toFixed(0)},${p.z.toFixed(0)}`).toBe(false)
  }
  for (const [x, y] of round) expect(surfaceAt(ground, (x + 0.5) * M, (y + 0.5) * M), `${x},${y}`).toBeGreaterThan(-0.3)
  expect(land.ways.some((w) => w.id === 'ride:0')).toBe(true)
}, 60_000)

// The landing of island 18, 2026-12-28: four squares of his guests' walk were a lane's too. By night the walk was a footbridge of 71 m along the sunk lane, and lay over the end where it comes up: whoever fell in stayed in.
it('are level where his guests’ walk goes along one, and sunk with a bridge over them where it only crosses', () => {
  const { isle, id } = withKind({ ...landIsle(3, { cashM: 900, crates: [] }), cashM: 900 }, 'stables', 0)
  const { level, park } = layVisit(isle, id, 'calm'), barns = park.stands!.filter((s) => s.what === 'barn'), [x0, x1, y0, y1] = [Math.min(...barns.map((b) => b.x)) - 1, Math.max(...barns.map((b) => b.x + b.w)), Math.min(...barns.map((b) => b.y)) - 1, Math.max(...barns.map((b) => b.y + b.d)) - 1]
  // A lane up one side of them and along behind; the walk crosses it on the one side, and goes along it on the other.
  const square = (x: number, y: number): SiteCell => (y * SITE.width + x) as SiteCell, low = Math.max(...park.stands!.map((s) => s.y + s.d)), cross = low + 1, up = Array.from({ length: low + 4 - y0 }, (_, i) => square(x0, low + 3 - i)), behind = Array.from({ length: x1 - x0 }, (_, i) => square(x0 + 1 + i, y0)), lane = [...up, ...behind]
  const along = behind.slice(1), walk = [square(x0 - 1, cross), square(x0, cross), square(x0 + 1, cross), ...along, square(x1, y0 - 1)], grid = level.grid.map((k, c) => (lane.includes(c as SiteCell) || walk.includes(c as SiteCell) ? ('path' as const) : k))
  const land = landOf({ ...level, grid }, { ...park, laid: { ...park.laid!, lane, doors: [], ride: [], walk: [...park.laid!.walk.filter((c) => !lane.includes(c)), ...walk] } }, [], true)!, ground = groundOf(land)
  const high = (c: number): number => surfaceAt(ground, ((c % SITE.width) + 0.5) * M, (Math.floor(c / SITE.width) + 0.5) * M)
  expect(along.length).toBeGreaterThan(2)
  for (const c of along) expect(high(c), `${c % SITE.width},${Math.floor(c / SITE.width)}`).toBeGreaterThan(-0.3)
  expect(high(square(x0, cross))).toBeLessThan(-1.5)
  expect(land.crossings.some((c) => c.id.startsWith('walk:') && fromSegment([c.a.x, c.a.z], [c.b.x, c.b.z], { x: (x0 + 0.5) * M, z: (cross + 0.5) * M }) < 2)).toBe(true)
}, 60_000)

// 687 (2026-12-28): of 373 zones with lanes twelve had a guests' deck with its foot on the floor of a sunk one, two metres and more under where it stands by day.
it('are level where a guests’ deck stands on one, and sunk on either side of it', () => {
  const { isle, id } = withKind({ ...landIsle(3, { cashM: 900, crates: [] }), cashM: 900 }, 'stables', 0), { level, park } = layVisit(isle, id, 'calm')
  const barns = park.stands!.filter((s) => s.what === 'barn'), x = Math.min(...barns.map((b) => b.x)) - 1, y = Math.min(...barns.map((b) => b.y)) - 1, low = Math.max(...park.stands!.map((s) => s.y + s.d)) + 4
  const lane = Array.from({ length: low - y }, (_, i) => ((low - i) * SITE.width + x) as SiteCell), under = lane[Math.floor(lane.length / 2)]!, grid = level.grid.map((k, c) => (lane.includes(c as SiteCell) ? ('path' as const) : k))
  const laid = { ...park.laid!, lane, doors: [], ride: [], walk: park.laid!.walk.filter((c) => !lane.includes(c)) }, deck = { id: 1 as never, pen: 1 as never, kind: 'deck' as const, cells: [under], dve: 0 }
  const height = (views: typeof park.views): number => surfaceAt(groundOf(landOf({ ...level, grid }, { ...park, views, laid }, [], true)!), ((under % SITE.width) + 0.5) * M, (Math.floor(under / SITE.width) + 0.5) * M)
  expect(height([])).toBeLessThan(-1.5)
  expect(height([deck])).toBeGreaterThan(-0.3)
}, 60_000)

/** A bare stables of his on the calm night, and the middles of open ground there with nothing for two squares about them, no two of them within five squares. */
function bareGround(): { readonly level: BreachAct['level']; readonly park: BreachAct['park']; readonly open: readonly number[] } {
  const { isle, id } = withKind({ ...landIsle(3, { cashM: 900, crates: [] }), cashM: 900 }, 'stables', 0), { level, park } = layVisit(isle, id, 'calm'), taken = new Set<number>([...park.laid!.walk, ...park.laid!.lane, ...park.laid!.growth.map((g) => g.cell)])
  const free = (x: number, y: number): boolean => { const c = y * SITE.width + x; return x > 0 && y > 0 && x < SITE.width - 1 && y < SITE.height - 1 && level.grid[c] === 'open' && !taken.has(c) && level.houses?.area.some((b) => (x + 1) * M > b.min.x && x * M < b.max.x && (y + 1) * M > b.min.z && y * M < b.max.z) !== true }
  const open: number[] = []
  for (let y = 2; y < SITE.height - 2; y++) for (let x = 2; x < SITE.width - 2; x++) if ([-2, -1, 0, 1, 2].every((i) => [-2, -1, 0, 1, 2].every((k) => free(x + i, y + k))) && open.every((c) => Math.max(Math.abs((c % SITE.width) - x), Math.abs(Math.floor(c / SITE.width) - y)) >= 5)) open.push(y * SITE.width + x)
  return { level, park, open }
}
const middleOf = (c: number): { readonly x: number; readonly z: number } => ({ x: ((c % SITE.width) + 0.5) * M, z: (Math.floor(c / SITE.width) + 0.5) * M })

// 2026-12-29: of 1332 zones 72 lacked a square of his lanes by night and 28 squares of his guests' walk. "Your players are correct; the map *must* match the park" (the owner, 2026-12-27).
it('and his ways lie on every square he laid: a yard’s doorstep by itself, one the night’s own walk does not come to, a ring of walk; on the level, and for a leg of the writing before this no more of the land is another for it', () => {
  const { level, park, open } = bareGround(), [step, apart, middle] = open as [number, number, number]
  expect(open.length).toBeGreaterThan(2)
  const ring = [-SITE.width - 1, -SITE.width, -SITE.width + 1, 1, SITE.width + 1, SITE.width, SITE.width - 1, -1].map((d) => middle + d), grid = level.grid.map((k, c) => (c === step || ring.includes(c) ? ('path' as const) : k))
  const walk = [...park.laid!.walk, ...ring] as SiteCell[], joins = walk.map((c) => ([[-SITE.width, 1], [1, 2], [SITE.width, 4], [-1, 8]] as const).reduce((m, [d, bit]) => (walk.includes((c + d) as SiteCell) ? m | bit : m), 0))
  const laid = { ...park.laid!, lane: [...park.laid!.lane, step, apart] as SiteCell[], doors: [step, apart] as SiteCell[], walk, joins }
  const land = (laidBy?: 2 | 3) => landOf({ ...level, grid }, { ...park, laid }, [], true, new Set(), laidBy)!, now = land(), third = land(3), was = land(2)
  for (const c of [step, apart]) { expect(liesBy(now, 'drive', middleOf(c)), `lane ${c}`).toBe(true); expect(surfaceAt(groundOf(now), middleOf(c).x, middleOf(c).z), 'not sunk').toBeGreaterThan(-0.3) }
  // The walk goes straight through the middle of each of its squares, and nothing of it was left for the end.
  for (const c of ring) expect(now.ways.some((w) => w.kind === 'walk' && w.rest !== true && alongWay(w, middleOf(c).x, middleOf(c).z).d < 1e-6), `walk ${c}`).toBe(true)
  // A leg begun before is laid as it was, and all the rest has its place as there.
  expect([step, apart].some((c) => liesBy(was, 'drive', middleOf(c)) || liesBy(was, 'road', middleOf(c)))).toBe(false)
  const { ways, crossings, ...rest } = third, { ways: before, crossings: bridges, ...others } = was
  expect(rest).toEqual(others)
  expect([ways.slice(0, before.length), crossings.slice(0, bridges.length)]).toEqual([before, bridges])
  expect(ways.slice(before.length).every((w) => w.rest === true)).toBe(true)
}, 60_000)

// 687 again: three of 1332 zones had a deck on a square of walk over the river, its foot on the bed.
it('and the river passes under a guests’ deck in a pipe: the deck stands level', () => {
  const { level, park, open } = bareGround(), across = open[0]!, water = [-2, -1, 1, 2].map((d) => across + d), walk = [across - SITE.width, across, across + SITE.width]
  const terrain = park.terrain.map((t, c) => (water.includes(c) ? ('water' as const) : t)), grid = level.grid.map((k, c) => (walk.includes(c) ? ('path' as const) : k)), laid = { ...park.laid!, walk: [...park.laid!.walk, ...walk] as SiteCell[] }
  const deck = { id: 1 as never, pen: 1 as never, kind: 'deck' as const, cells: [across as SiteCell], dve: 0 }
  const height = (views: typeof park.views): number => surfaceAt(groundOf(landOf({ ...level, grid }, { ...park, terrain, views, laid }, [], true)!), middleOf(across).x, middleOf(across).z)
  expect(height([])).toBeLessThan(-1.5)
  expect(height([deck])).toBeGreaterThan(-0.3)
}, 60_000)

// 693, 698 (2026-12-29): a pen's keepers' gate opened toward the zone's gate, and its court lay two metres deep six metres before that: whoever went straight at the gate stood in it.
it('and no court is dug in the way in from the zone’s gate: the pen whose keepers’ gate opens there stands level', () => {
  const { isle, id } = withKind({ ...landIsle(3, { cashM: 900, crates: [] }), cashM: 900 }, 'stables', 1), { level, park } = layVisit(isle, id, 'calm'), bare = { ...park, laid: { ...park.laid!, lane: [], doors: [] } }
  const h = level.rooms!.flatMap((r) => r.hatches).find((x) => x.stall === undefined)!, out = { x: Math.sign(Math.round(h.gate.outside.x - h.gate.inside.x)), z: Math.sign(Math.round(h.gate.outside.z - h.gate.inside.z)) }
  const court = (of: typeof level, laidBy?: 2) => landOf(of, bare, [], true, new Set(), laidBy)!.pits.find((p) => p.id === `court:${h.pen}`)
  expect(court(level), 'it has one where nothing is before it').toBeDefined()
  const at = { x: h.gate.at.x + out.x * 12, z: h.gate.at.z + out.z * 12 }, facing = { ...level, way: { ...level.way!, town: { ...level.way!.town, gate: { at, yaw: Math.atan2(out.x, out.z) } } } }
  expect(court(facing)).toBeUndefined()
  expect(court(facing, 2), 'a leg begun before is laid as it was').toBeDefined()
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
