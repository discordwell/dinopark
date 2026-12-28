/**
 * A night can be finished wherever it is laid (2026-12-23): every place it sends him to is walked to, and no ground is got on to and not off. Counted over some 400 nights by
 * tools/play/finish.ts; here are those that were worst, each laid once.
 */
import { expect, test } from 'vitest'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneHatch } from '../../contract/room.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { buildingDoor, domeOnGate } from '../../level/geometry.ts'
import { SITE } from '../data/scale.ts'
import { parkStateOf } from '../frontback/night.ts'
import { collidersIn } from '../geom/colliders.ts'
import { groundAt, worldOf } from '../ground/world.ts'
import { cellOfWorld, cellX, cellY } from '../ids.ts'
import { alongWay, groundOf, surfaceAt } from '../land/ground.ts'
import { buildingCells, neighbours } from '../park/footprint.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { atTheDoor } from '../testing/cut.ts'
import { builtWayPark } from '../testing/wayParks.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { landColliders, landOf } from '../land/lay.ts'
import { withWay } from './mapNight.ts'
import { withOneNight } from './oneNight.ts'
import { landOpened, NOTHING_OPENED, toOpen } from './opened.ts'
import { shutOff } from './wayThrough.ts'

const told = (level: BreachLevel): string[] => {
  const s = shutOff(level)
  return [...s.lost, ...s.rides].map((g) => `${g.name} at ${g.at.x},${g.at.z}: ${g.through()}`).concat(s.held.map((h) => `${h.square} m² at ${h.at.x},${h.at.z}: ${h.through()}`))
}

const built = withOneNight(atTheDoor(builtWayPark(2)!.today))

test('nothing is shut off or holds one, and what is opened is not drawn either', () => {
  const { level, park, risk } = built
  expect(told(level)).toEqual([])
  const drawn = (l: BreachLevel): Set<string> => new Set(breachScenery(l, park, risk).entities.map((e) => e.key))
  const [bench] = [...drawn(level)].filter((k) => /^view:\d+:bench$/.test(k))
  expect(drawn({ ...level, land: { ...level.land!, gone: [bench!] } }).has(bench!)).toBe(false)
}, 120_000)

test('nothing of the walk stands round a deck’s bench', () => {
  // A kiosk did on one park, sunshades on three (2026-12-23).
  const { level, park, risk } = built
  const benches = breachScenery(level, park, risk).entities.filter((e) => /^view:\d+:bench$/.test(e.key))
  expect(benches.length).toBeGreaterThan(3)
  for (const b of benches) for (const t of [...level.land!.things, ...level.land!.stands]) expect(distance(b.at, t.at), `${b.key} and ${t.id}`).toBeGreaterThan('radius' in t ? t.radius + 0.6 : 1.6)
})

test('a pen whose keepers’ road is shut by what is not taken away is not sunk', () => {
  // As the wreck of the airfield lay in the court of a pen (optimiser 16, careful 29): here across one road after another, till there is no other way to its gate.
  const { park, risk } = built, whole = built.level.rooms!.flatMap((r) => r.hatches).filter((h) => h.fence === 'whole').map((h) => h.pen)
  let pen: PenId | undefined
  for (const road of built.level.land!.ways.filter((w) => w.id.startsWith('road:') && w.at.length > 3)) {
    const own = Number(road.id.split(':')[2]) as PenId, [a, b] = [road.at[2]!, road.at[3]!]
    if (!whole.includes(own)) continue
    const wreck: Collider = { id: 'way:wreck:9', shape: { kind: 'circle', center: { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }, radius: 3 }, blocksMove: true, blocksSight: true }
    if (toOpen({ ...built.level, geometry: { ...built.level.geometry, colliders: [...built.level.geometry.colliders, wreck] } }, park, risk, NOTHING_OPENED)?.raised.has(own) === true) { pen = own; break }
  }
  expect(pen).toBeDefined()
  const sunk = (raised: readonly PenId[]): boolean => landOf(built.level, park, raised)!.pits.some((p) => p.pen === pen && p.y < 0)
  expect([sunk([]), sunk([pen!])]).toEqual([true, false])
}, 120_000)

// 2026-12-28, the landing of island 18: his walk's footbridge lay along a sunk lane and over its end, and the deck by a pen stood across it; 260 m2 of lane were got down into and not up out of.
test('a stretch of a keepers’ lane that is shut at both ends, and whose walls cannot fall in for a bridge along it, is not sunk', () => {
  const { level, park, risk } = built, land = level.land!, cellOf = ([x, z]: readonly [number, number, number]): number => cellOfWorld({ x, z }, level.cellWorldMetres)!
  let found: { readonly at: readonly [number, number, number]; readonly levelled: ReadonlySet<number> } | undefined
  for (const { at } of land.ways.filter((w) => /^road:\d+$/.test(w.id))) for (let i = 1; found === undefined && i + 5 < at.length; i++) {
    const [a, b, mid] = [at[i]!, at[i + 5]!, at[i + 2]!], bar = ([x, z]: readonly [number, number, number], n: number): Collider => ({ id: `way:wall:${98 + n}`, shape: { kind: 'circle', center: { x, z }, radius: 3.2 }, blocksMove: true, blocksSight: true })
    if (mid[2] > -2) continue
    const shut = { ...level, land: { ...land, crossings: [...land.crossings, { id: 'walk:99:0', a: { x: a[0], z: a[1] }, b: { x: b[0], z: b[1] }, half: 1.75, upper: 0, lower: -2.4 }] }, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, bar(a, 0), bar(b, 1)] } }
    const levelled = toOpen(shut, park, risk, NOTHING_OPENED)?.levelled
    if (levelled?.has(cellOf(mid)) === true) found = { at: mid, levelled }
  }
  expect(found).toBeDefined()
  const high = (levelled: ReadonlySet<number>): number => surfaceAt(groundOf(landOf(level, park, [], false, levelled)!), found!.at[0], found!.at[1])
  expect(high(new Set())).toBeLessThan(-2)
  expect(high(found!.levelled)).toBeGreaterThan(-0.3)
}, 120_000)

// 2026-12-28: a gatehouse, a stile, a yard's wall and the wall of the great gate had each come to stand before such a gate in one week, all of them laid after it.
test('a pen whose keepers’ gate is barred by what is never taken away has that gate hung elsewhere', () => {
  const { park, risk } = built, hatches = (l: BreachLevel): readonly ZoneHatch[] => l.rooms!.flatMap((r) => r.hatches), all = hatches(built.level).filter((h) => h.fence === 'whole' && h.stall === undefined)
  // Every pen comes up out of the ground already, which is tried first.
  const had = { ...NOTHING_OPENED, raised: new Set(all.map((h) => h.pen)) }
  const one = all.find(({ pen, gate }) => {
    const wall: Collider = { id: 'way:wall:99', shape: { kind: 'circle', center: gate.outside, radius: 3 }, blocksMove: true, blocksSight: true }
    return toOpen({ ...built.level, geometry: { ...built.level.geometry, colliders: [...built.level.geometry.colliders, wall] } }, park, risk, had)?.struck.get(pen)?.some((p) => distance(p, gate.at) < 0.1) === true
  })
  expect(one).toBeDefined()
  const { today } = builtWayPark(2)!, laid = (struck: ReadonlyMap<PenId, readonly Vec2[]>): ZoneHatch => hatches(withWay(atTheDoor(today), 'map', { rooms: true, struck }).level).find((h) => h.pen === one!.pen)!, was = laid(new Map())
  expect(distance(laid(new Map([[one!.pen, [was.gate.at]]])).gate.at, was.gate.at)).toBeGreaterThan(8)
}, 120_000)

test('the dome of the room one wakes in lies off the town’s gate wherever that room stands, while it has a side that lets it', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    const { park } = referencePark(name), at = parkStateOf(park), gate = buildingDoor(at, 'visitorCenter', at.visitorCenter!).outside
    let turned = 0
    for (let c = 0; c < SITE.width * SITE.height; c++) {
      const cell = c as SiteCell
      if (at.terrain[c] !== 'open' || Math.max(Math.abs(cellX(cell) - cellX(gate)), Math.abs(cellY(cell) - cellY(gate))) > 3) continue
      const door = buildingDoor({ ...at, bunker: cell }, 'bunker', cell), sides = neighbours(cell).filter((o) => at.terrain[o] !== 'water').map((outside) => ({ inside: cell, outside }))
      if (domeOnGate(gate, door)) expect(sides.every((d) => domeOnGate(gate, d)), `${name}, a room at ${c}`).toBe(true)
      else if (sides.some((d) => domeOnGate(gate, d))) turned++
    }
    expect(turned, name).toBeGreaterThan(0)
  }
})

// Island 5's stables (2026-12-25): the night's own hut was stood beside the visitor center, and the open gate had its walls in it.
test('the gate one leaves by never stands on a hut, wherever beside the visitor center one stands', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    const { park } = referencePark(name), at = parkStateOf(park), center = buildingCells('visitorCenter', at.visitorCenter!), before = buildingDoor(at, 'visitorCenter', at.visitorCenter!).outside
    const beside = [...new Set(center.flatMap((c) => neighbours(c)))].filter((c) => !center.includes(c) && c !== before && at.terrain[c] === 'open')
    expect(beside.length, name).toBeGreaterThan(0)
    for (const hut of beside) expect(buildingDoor({ ...at, stations: [...at.stations, hut] }, 'visitorCenter', at.visitorCenter!).outside, `${name}, a hut at ${hut}`).toBe(before)
  }
})

// Made here, and not found on some zoo: the one that had it was laid otherwise as soon as its days went otherwise.
test('a slot that one drops into and does not get out of, between a court’s wall and what is not taken away, has something in it', () => {
  const { level, park, risk } = built, { set } = worldOf(level), land = level.land!
  const clear = (p: Vec2, by: number): boolean => land.ways.every((w) => alongWay(w, p.x, p.z).d > w.half + by) && collidersIn(set, { min: { x: p.x - by, z: p.z - by }, max: { x: p.x + by, z: p.z + by } }, (c) => c.blocksMove && !c.id.startsWith('edge:') && c.lets !== 'animal').every((c) => signedDistance(c.shape, p).distance > by)
  // On the north wall of the ground before a pen's keepers' gate, with nothing just there.
  const wall = land.pits.filter((p) => p.id.startsWith('court:')).flatMap(({ box: b }) => Array.from({ length: Math.max(0, Math.floor(b.max.x - b.min.x) - 5) }, (_, i) => ({ x: Math.floor(b.min.x) + 3 + i, z: b.min.z }))).find((p) => clear({ x: p.x, z: p.z + 0.8 }, 0.9) && clear({ x: p.x, z: p.z - 0.8 }, 0.5))!
  expect(wall).toBeDefined()
  const floor = groundAt(level, { x: wall.x, z: wall.z + 1 })
  const block = (x0: number, z0: number, x1: number, z1: number): Collider => ({ id: 'way:wreck:9', shape: { kind: 'box', min: { x: wall.x + x0, z: wall.z + z0 }, max: { x: wall.x + x1, z: wall.z + z1 } }, blocksMove: true, blocksSight: true, band: { from: floor - 0.5, to: floor + 1.7 } })
  const shut: BreachLevel = { ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, block(-3, -0.4, -0.65, 2.6), block(0.65, -0.4, 3, 2.6), block(-3, 1.4, 3, 2.6)] } }
  expect(shutOff(shut).held.length).toBe(1)
  const open = toOpen(shut, park, risk, NOTHING_OPENED)!
  expect(open.fills.length).toBe(1)
  expect(distance(open.fills[0]!.at, { x: wall.x, z: wall.z + 0.7 })).toBeLessThan(0.8)
  const filled = landColliders(shut, landOpened(land, open)).filter((c) => c.id.startsWith('land:opened:'))
  expect(told({ ...shut, geometry: { ...shut.geometry, colliders: [...shut.geometry.colliders, ...filled] } })).toEqual([])
}, 120_000)
