/** What tools/look/staffway.ts photographs: a scripted zoo as the day lays it, with its keepers' tunnels in one of their looks. Loaded through Vite, for the art gathers itself with it. */
import { Group, Vector3, type Object3D } from 'three'
import type { EntityView } from '../../src/contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import { H, KIND, W, doorOf, isLane, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../src/core/frontback/park.ts'
import { parkAtRound } from '../../src/core/frontback/play.ts'
import { atRails, belowViews, chooseStaffway, fromAfar, litWays, runEntity, staffwayOf, tunnelled } from '../../src/game/builder/staffway.ts'
import { dayPlanner } from '../../src/game/builder/dayPlan.ts'
import { fbEntities, fbExhibits, fbMeadow } from '../../src/game/builder/fbScene.ts'
import { splitStill } from '../../src/game/builder/still.ts'
import { apart } from '../../src/game/builder/belowGround.ts'
import { PRESS } from '../../src/assets/looks/brochure/staffway/index.ts'
import { PLAN_LOOK } from '../../src/core/data/planLook.ts'
import { createEntityLayer } from '../../src/game/render/entities.ts'
import { shoot } from './cut-view.ts'
import { rowOfPens, testPlace } from './staffway-park.ts'
import { areaPiece } from '../../src/assets/looks/brochure/areas/hearts.ts'

type At = { readonly x: number; readonly z: number }
const mid = (c: number): At => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
/** The day's grounds in their mean colours. */
const GROUND: ReadonlyMap<number, readonly [number, number, number]> = new Map([[2, [0.44, 0.74, 0.4]], [3, [0.94, 0.86, 0.68]], [20, [0.94, 0.86, 0.68]], [38, [0.4, 0.68, 0.38]], [39, [0.5, 0.8, 0.45]], [43, [0.4, 0.68, 0.38]], [42, [0.3, 0.6, 0.36]], [96, [0.44, 0.74, 0.4]], [97, [0.28, 0.55, 0.31]], [17, [0.1, 0.68, 0.76]], [18, [0.9, 0.7, 0.4]], [36, [0.1, 0.62, 0.7]]])
const SITE = { width: W, height: H, cellWorldMetres: M }

function laid(all: readonly EntityView[], at: At, reach: number): Object3D {
  const root = new Group(), layer = createEntityLayer(root, { instanced: new Set() })
  layer.sync(all.filter((e) => e.asset === 'ground.park' || (e.asset !== 'ground.suburb' && Math.abs(e.at.x - at.x) < reach && Math.abs(e.at.z - at.z) < reach)))
  return root
}
/** Whole park, still and moving. */
function park(p: FbPark): readonly EntityView[] {
  const all = fbEntities(p), { still, moving } = splitStill(all), day = dayPlanner(SITE)(still, fbExhibits(p), fbMeadow(p), all)
  return [...day.park, ...day.island, ...day.flags, ...moving]
}
/** The way below from a pen's back to its yard. */
function wayOf(p: FbPark, pen: FbPen): number[] {
  const out: number[] = []
  for (let c = penEnds(pen).back; c >= 0 && isLane(p.kind[c]!); c = p.laneParent[c]!) out.push(c)
  return out
}

export function photograph(dir: string, look: string, names: readonly string[], seed: number, player: 'careful' | 'optimiser'): void {
  chooseStaffway(look === 'road' ? null : 'inside')
  const p = parkAtRound(seed, player, 5), all = park(p)
  const yard = p.buildings.find((b) => b.kind === 'yard') ?? p.buildings.find((b) => b.kind === 'lab')!
  const fed = p.pens.filter((x) => penEnds(x).back >= 0 && isLane(p.kind[penEnds(x).back]!)), far = fed.reduce((a, b) => (wayOf(p, b).length > wayOf(p, a).length ? b : a))
  const backs = new Map((['north', 'east', 'south', 'west'] as const).map((t) => [t, fed.find((x) => x.turn === t)]))
  const under = [...p.kind.keys()].filter((c) => p.kind[c] === KIND.under)
  const snap = (name: string, at: At, half: number, extra: readonly EntityView[] = [], evening = 0, of = all, stands: readonly Object3D[] = []): void => {
    if (names.length && !names.includes(name)) return
    const D = 1600, dir45 = Math.SQRT1_2 * Math.cos(Math.PI / 6), eye = [at.x + D * dir45, D / 2, at.z + D * dir45] as const
    const { above, below } = apart([...of, ...extra]), wide = half >= PLAN_LOOK.farPlan.fromHalfHeight, pressed = new Group()
    if (!wide) { pressed.add(laid(below, at, half * 3.2)); pressed.matrixAutoUpdate = false; pressed.matrix.copy(PRESS) }
    shoot(`${dir}/${name}.png`, [laid(wide ? above.map(fromAfar) : above, at, half * 3.2), pressed, ...stands], { eye, at: [at.x, 0, at.z], width: 960, height: 600, light: 'day', plan: { half, ground: GROUND, evening } })
    console.log(`${name}: ${Math.round(at.x)}, ${Math.round(at.z)}, half the picture's height ${half} m`)
  }
  /** From a person's own height, looking at a place from so many metres off. */
  const stand = (name: string, at: At, from: At, high = 1.4): void => {
    if (names.length && !names.includes(name)) return
    shoot(`${dir}/${name}.png`, [laid(all, at, 90)], { eye: [from.x, 1.7, from.z], at: [at.x, high, at.z], width: 960, height: 600, light: 'day', fov: 58, plan: undefined })
    console.log(name)
  }
  // A yard, a walk, a hotel, a bed of flowers and a pen seen from four sides, on one tunnel.
  if (!names.length || names.some((n) => n.startsWith('test'))) {
    const t = testPlace(), its = park(t.park), at = { x: (t.at.x + 0.5) * M, z: (t.at.y + 0.5) * M }, spot = (x: number): At => ({ x: (x + 0.5) * M, z: at.z })
    const people = atRails(t.park).map((g, i): EntityView => ({ key: `at:${i}`, asset: 'person.guest', at: { x: g.x, y: 0.05, z: g.z }, facing: g.facing, clip: 'idle', clipTime: i, scale: 1.6, length: null, tint: 'none', variant: g.variant }))
    // One pen, and so one keeper on his way below.
    const under = (size: number): EntityView[] => belowViews(t.park, 'below', { x: 11.3 * M, z: at.z, facing: Math.PI / 2 }, { variant: 1, clip: 'walk', clipTime: 0.3 }, size)
    const hotel = areaPiece('resort', { full: true }).root
    hotel.position.set((xOf(t.hotel.corner) + 1.5) * M, 0.03, (yOf(t.hotel.corner) + 1.5) * M)
    hotel.scale.setScalar(0.97)
    const line = litWays(t.park, t.pen)
    snap('test', at, 90, [...people, ...under(1.6)], 0, its, [hotel])
    snap('test-near', spot(9.2), 48, [...people, ...under(1.6)], 0, its, [hotel])
    snap('test-mouth', spot(3), 26, [...people, ...under(1.6)], 0, its, [hotel])
    snap('test-door', spot(12.6), 26, [...people, ...under(1.6)], 0, its, [hotel])
    snap('test-walk', spot(5), 24, [...people, ...under(1.6)], 0, its, [hotel])
    snap('test-bed', spot(10.6), 24, [...people, ...under(1.6)], 0, its, [hotel])
    snap('test-line', at, 90, [...people, ...under(1.6), ...line], 0, its, [hotel])
    snap('test-evening', spot(9.2), 60, people, 1, its, [hotel])
  }
  // Three pens in a row: a walk all the way round two, the ordinary back area behind the third.
  if (!names.length || names.some((n) => n.startsWith('two'))) {
    const two = rowOfPens()
    chooseStaffway(look === 'road' ? null : `inside.${two.plain}`)
    const both = park(two.park), people = atRails(two.park).map((g, i): EntityView => ({ key: `at:${i}`, asset: 'person.guest', at: { x: g.x, y: 0.05, z: g.z }, facing: g.facing, clip: 'idle', clipTime: i, scale: 1.6, length: null, tint: 'none', variant: g.variant }))
    const at = { x: (two.at.x + 0.5) * M, z: (two.at.y + 0.5) * M }, back = mid(penEnds(two.park.pens.find((q) => q.id === two.round[0])!).back)
    snap('two', at, 88, people, 0, both)
    snap('two-round', back, 40, people, 0, both)
    snap('two-back', mid(penEnds(two.park.pens.find((q) => q.id === two.plain)!).back), 40, people, 0, both)
    chooseStaffway(look === 'road' ? null : 'inside')
  }
  const door = mid(doorOf(yard)), back = mid(penEnds(far).back), pieces = staffwayOf(p)?.pieces ?? []
  snap('zoo', { x: 250, z: 250 }, 190)
  snap('zone', door, 90)
  snap('yard', door, 40)
  for (const [n, name] of ['front', 'left', 'right'].entries()) { const e = pieces.find((q) => q.asset === 'staff.mouth' && q.variant! % 100 === n); if (e) { snap(`mouth-${name}`, e.at, 22); snap(`mouth-${name}-evening`, e.at, 22, [], 1) } }
  snap('back', back, 40)
  for (const [t, pen] of backs) if (pen) { const d = all.find((e) => e.key === `pen:${pen.id}:back`); if (d) snap(`door-${t}`, d.at, 18) }
  const own = all.find((e) => e.key === `pen:${far.id}:back`)
  if (own) { snap('door', own.at, 10); snap('door-evening', own.at, 18, [], 1) }
  if (under[0] !== undefined) snap('walk', mid(under[0]), 27)
  const river = [...p.kind.keys()].find((c) => isLane(p.kind[c]!) && p.terrain[c] === 'water')
  if (river !== undefined) snap('river', mid(river), 27)
  snap('evening', door, 60, [], 1)
  if (tunnelled()) {
    const way = new Set(wayOf(p, far)), over = pieces.filter((e) => e.asset === 'staff.tunnel' && way.has(Math.floor(e.at.z / M) * W + Math.floor(e.at.x / M))), as = (lit: 'serves' | 'tooFar', n: number): EntityView => { const e = over[n]!, [, cell, mask, ground] = e.key.split(':'); return runEntity(Number(cell), Number(mask), ground as 'grass', lit) }
    snap('serves', back, 90, over.map((_, n) => as('serves', n)))
    snap('serves-near', back, 40, over.map((_, n) => as('serves', n)))
    snap('too-far', back, 90, over.map((_, n) => as(n < over.length / 2 ? 'tooFar' : 'serves', n)))
    const mouth = pieces.find((e) => e.asset === 'staff.mouth')
    if (mouth) { const f = new Vector3(Math.sin(mouth.facing), 0, Math.cos(mouth.facing)); stand('foot-mouth', mouth.at, { x: mouth.at.x + f.x * 14 + f.z * 5, z: mouth.at.z + f.z * 14 - f.x * 5 }) }
    if (own) { const f = new Vector3(Math.sin(own.facing), 0, Math.cos(own.facing)); stand('foot-door', own.at, { x: own.at.x + f.x * 9 + f.z * 4, z: own.at.z + f.z * 9 - f.x * 4 }); const side = sideOf(far) * M; void side }
    const line = over[Math.floor(over.length / 2)]
    if (line) stand('foot-way', { x: line.at.x, z: line.at.z }, { x: line.at.x + 11, z: line.at.z + 14 }, 0.2)
    // Every piece by itself, and how many triangles it has.
    const counts = new Map<string, number>()
    for (const e of pieces) { const o = laid([e], e.at, 1); let n = 0; o.traverse((q) => { const g = (q as { geometry?: { attributes: { position?: { count: number } } } }).geometry; if (g?.attributes.position) n += g.attributes.position.count / 3 }); counts.set(`${e.asset} ${e.variant}`, n) }
    const sum = pieces.reduce((n, e) => n + counts.get(`${e.asset} ${e.variant}`)!, 0)
    console.log(`triangles: ${[...counts].map(([k, n]) => `${k}: ${n}`).join('; ')}; the zoo's ways below, all told ${sum} in ${pieces.length} pieces`)
  }
}
