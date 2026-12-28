/** The front seat of his own coaster by night (R438), in a scripted builder's zoo whose hunters ran beside its train by day. */
import { expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { CoasterEvent, CoasterWay, OwnCoaster } from '../../contract/ownPark.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { ALONGSIDE, COASTER_STANDS as K } from '../data/ownNight.ts'
import { SEAT_NIGHT as S } from '../data/seat.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import type { Collider } from '../geom/shapes.ts'
import { distance } from '../geom/vec2.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { playRunning } from '../running/play.ts'
import { eventsOf, tick, type Played } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { headed } from '../testing/ownZoo.ts'
import { looksFrom } from '../view/seatView.ts'
import { viewOf } from '../view/screen.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { coasterWayOf, onPlan, onRails, withoutRocks } from './coasters.ts'
import { withOneNight } from './oneNight.ts'
import { feetOf } from '../ground/world.ts'
import { besideCar, gunwaleOf, ridesIt } from './seat.ts'
import { solidsInHisWay } from './seatWay.ts'
import { roundSeconds, trainFronts } from './train.ts'
import { usableOf } from './usable.ts'
import type { Vec2 } from '../geom/vec2.ts'

const zoo = headed(playRunning(14, 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good' }).run.park)
const night = withOneNight(atTheDoor(nightOf(zoo, 14 as Seed).act))
const { level } = night, c = level.own!.coasters![0]!, s = c.station
const train = (p: Played) => p.act.breach.coasters![0]!, you = (p: Played) => p.act.breach.player
const up = (p: Played) => { const u = you(p).up; return u?.on === 'seat' ? u : null }
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const beside = besideCar(c)
/** On the platform beside the front car, his look on it. */
function atCar(change: (b: BreachState) => BreachState = (b) => b, act: BreachAct = night): Played {
  const at = { x: beside.x, z: beside.z }
  const b: BreachState = { ...act.breach, opening: null, doorSince: null, player: { ...act.breach.player, at, feet: s.deck, yaw: yawTo(at, gunwaleOf(c)), pitch: -0.1, inside: null } }
  return { act: { ...act, breach: change(b) }, events: [], ended: null }
}
const alone = (b: BreachState): BreachState => ({ ...b, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) })
const goes = (from: Played, ticks: number, input: Partial<FirstPersonInput> = {}): Played => { let p = from; for (let k = 0; k < ticks; k++) p = tick(p, { ...IDLE_INPUT, ...input }); return p }
const till = (from: Played, done: (p: Played) => boolean, most = 60): Played => { let p = from; for (let k = 0; k < most * TICK_HZ && !done(p); k++) p = tick(p, IDLE_INPUT); return p }
const press = (p: Played): Played => goes(goes(p, 1, { use: true }), 1)
/** The lever thrown already, its bell ringing. */
const thrown = (b: BreachState): BreachState => ({ ...b, coasters: b.coasters!.map((n, i) => (i === 0 ? { ...n, phase: 'rings', since: b.tick } : n)) })
const said = (p: Played): CoasterEvent['what'][] => eventsOf(p, 'coaster').map((e) => e.what)
const front = (p: Played): number => trainFronts(c, train(p), p.act.breach.tick)[train(p).first]!

test('his hand goes to the front car, he sits, and with the lever not thrown nothing goes: he gets up again where he was', () => {
  const start = atCar(alone)
  expect(usableOf(level, start.act.breach)).toMatchObject({ kind: 'seat', coaster: 0 })
  let p = press(start)
  expect(up(p)?.does).toBe('in')
  p = goes(p, Math.ceil((S.in + S.bar + 0.1) * TICK_HZ))
  expect(up(p)?.does).toBe('barred')
  expect(said(p)).toEqual(['sits', 'bar'])
  // The lever is out of his reach.
  p = goes(p, 14 * TICK_HZ)
  expect([train(p).phase, up(p)?.does, usableOf(level, p.act.breach)?.kind]).toEqual(['stands', 'barred', 'seat'])
  p = goes(press(p), Math.ceil((S.out + 0.1) * TICK_HZ))
  expect(up(p)).toBeNull()
  expect(distance(you(p).at, beside)).toBeLessThan(0.05)
  expect(you(p).feet).toBeCloseTo(s.deck, 3)
}, 240_000)

test('a tap at the lever makes his hand slip off it, as at whatever wants to be held (640)', () => {
  const at = onPlan(s, K.brake.along, K.brake.out + 1.05), start = atCar((b) => ({ ...alone(b), player: { ...b.player, at, yaw: yawTo(at, s.brake.at) } }))
  expect(usableOf(level, start.act.breach)?.kind).toBe('brake')
  expect(eventsOf(goes(goes(start, 2, { use: true }), 3), 'handSlips')).toHaveLength(1)
}, 60_000)

test('the bell is long enough to get in by; without him the train goes when it has rung, and with him as soon as the bar is shut', () => {
  const empty = till(atCar((b) => thrown(alone(b))), (p) => train(p).phase === 'runs')
  expect((empty.act.breach.tick - night.breach.tick) / TICK_HZ).toBeCloseTo(S.rings, 0)
  expect(train(empty).his).toBeUndefined()
  // Over the gate at the last moment, it waits for him.
  const late = till(press(goes(atCar((b) => thrown(alone(b))), Math.round((S.rings - 0.3) * TICK_HZ))), (p) => train(p).phase === 'runs')
  expect(train(late).his).toBe(true)
  expect((late.act.breach.tick - up(late)!.since) / TICK_HZ).toBeCloseTo(S.bar + S.leaves, 0)
}, 120_000)

/** Got in with the bell ringing, and the train away. */
const away = (change: (b: BreachState) => BreachState = (b) => b, act?: BreachAct): Played => till(press(atCar((b) => thrown(change(b)), act)), (p) => train(p).phase === 'runs')
const viewed = (p: Played): FirstPersonView => (viewOf(p.act, {} as never, []) as unknown as { view: FirstPersonView }).view

test('once round his own track, held in it, with every hunter of the night awake: nothing hurts him, his eye never jumps, and he is on his feet on the platform', () => {
  let p = away()
  const tried = goes(p, 3, { use: true, moveZ: 1, fire: true })
  expect(up(tried)?.does).toBe('barred')
  expect(tried.act.breach.rounds).toBe(p.act.breach.rounds)
  let was = viewed(p).camera, still = 0
  const far = { step: 0, turn: 0 }
  while (train(p).phase === 'runs') {
    p = tick(p, IDLE_INPUT)
    const now = viewed(p), eye = now.camera
    far.step = Math.max(far.step, Math.hypot(eye.at.x - was.at.x, eye.at.y - was.at.y, eye.at.z - was.at.z))
    far.turn = Math.max(far.turn, Math.abs(Math.atan2(Math.sin(eye.yaw - was.yaw), Math.cos(eye.yaw - was.yaw))), Math.abs(eye.pitch - was.pitch), Math.abs((eye.roll ?? 0) - (was.roll ?? 0)))
    if (now.moments.some((m) => m.cue.sound === 'train.still')) still++
    expect(ridesIt(p.act.breach) || train(p).phase !== 'runs').toBe(true)
    was = eye
  }
  expect(far.step).toBeLessThan(1)
  expect(far.turn).toBeLessThan(0.09)
  expect(still).toBeGreaterThan(0)
  expect([...eventsOf(p, 'hurt'), ...eventsOf(p, 'reloaded')]).toEqual([])
  expect(said(p)).toEqual(expect.arrayContaining(['sits', 'bar', 'off', 'sky', 'brakes', 'stands']))
  expect(said(p).filter((w) => w === 'sky' || w === 'springs').length).toBeLessThanOrEqual(2)
  // He sits on till the bar lets him go, sees who is there, and stands up when he will.
  p = goes(p, Math.ceil((S.opens + 0.1) * TICK_HZ))
  expect(up(p)?.does).toBe('open')
  p = goes(goes(p, TICK_HZ), Math.ceil((S.out + 0.2) * TICK_HZ), { moveZ: -1 })
  expect(up(p)).toBeNull()
  expect(you(p).feet).toBeCloseTo(s.deck, 1)
  expect(p.act.breach.hurt).toBeUndefined()
}, 400_000)

/** Home, with a pair that came in with it up on the platform before his car, looking for him. */
function lookedFor(from: Played): Played {
  const b = from.act.breach, on = b.prowl!.find((m) => level.packs.find((k) => k.id === m.pack)?.species === 'velociraptor' && b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead').length > 1)!
  let k = 0
  const actors = b.actors.map((a) => (a.pack !== on.pack || a.mode === 'dead' ? a : { ...a, at: onPlan(s, K.front - 2 + 2.4 * k++, 4.4), feet: s.deck }))
  const { runs: _r, ...mind } = on, mine = { ...mind, knows: 'unaware' as const, sure: 0, since: b.tick, visits: { at: { ...beside, y: s.deck }, by: (b.tick + 45 * TICK_HZ) as never, stands: ALONGSIDE.his.looks.stands, far: true as const } }
  return { ...from, act: { ...from.act, breach: { ...b, actors, prowl: b.prowl!.map((m) => (m === on ? mine : m)) } } }
}
test('home, whoever has come up to look for him does not find him while he sits still under the bar, and does when he turns about', () => {
  const home = lookedFor(goes(till(away(), (p) => train(p).phase === 'fills', 400), Math.ceil((S.opens + 0.1) * TICK_HZ))), near = (p: Played): number => Math.min(...p.act.breach.actors.filter((a) => a.pack !== null && a.mode !== 'dead' && a.kind !== 'compy').map((a) => distance(a.at, you(p).at)))
  expect(near(home)).toBeLessThan(6)
  const still = goes(home, 10 * TICK_HZ)
  expect(near(still), 'it is there all the while').toBeLessThan(7)
  expect([up(still)?.does, up(still)?.stir ?? 0, eventsOf(still, 'hurt').length]).toEqual(['open', 0, 0])
  // Twelve seconds, not nine (2026-12-28): four of them on that platform no longer stand in one another, and the first spring may not come off; it bit at 8.6 and now bites at 10.1.
  expect(eventsOf(goes(goes(home, 2 * TICK_HZ), 12 * TICK_HZ, { yawDelta: 0.12 }), 'hurt').length).toBeGreaterThan(0)
}, 400_000)

test('from the head of its largest fall he has seen who walks the land and what the huts have left, and his pen has it on the paper; and the second time tonight nobody comes in with him', () => {
  const first = till(away(), (p) => train(p).phase === 'fills', 400), { sighted } = first.act.breach.mapNight!
  expect(sighted?.hunters.length).toBeGreaterThan(1)
  expect(sighted?.huts.some((h) => h.rounds)).toBe(true)
  for (const h of sighted!.huts) expect(level.stations.some((x) => x.cell === h.cell)).toBe(true)
  expect(train(first).rode).toBe(1)
  // Up, the brakes full again, the bell once more, and in.
  const again = till(press(atCar((b) => thrown({ ...first.act.breach, ...b, coasters: first.act.breach.coasters!, actors: first.act.breach.actors, prowl: first.act.breach.prowl! }))), (p) => train(p).phase === 'fills', 400)
  expect(train(again).rode).toBe(2)
  const there = goes(again, 20 * TICK_HZ), up_ = there.act.breach.actors.filter((a) => a.pack !== null && a.mode !== 'dead' && a.kind !== 'compy' && distance(a.at, beside) < 12 && feetOf(level, a) > s.deck - 1)
  expect(up_).toEqual([])
  expect(eventsOf(there, 'hurt')).toEqual([])
}, 400_000)

test('where something stands in his way tonight the bar stays shut and his hand does not go to it', () => {
  const start = atCar(alone), { free: _f, ...shut } = c, barred = { ...start, act: { ...start.act, level: { ...level, own: { ...level.own!, coasters: [shut, ...level.own!.coasters!.slice(1)] } } } }
  expect(c.free).toBe(true)
  expect(usableOf(barred.act.level, barred.act.breach)?.kind).not.toBe('seat')
  expect(up(press(barred))).toBeNull()
  // And what counts as that: a post on the rails.
  expect(solidsInHisWay(level, c)).toEqual([])
  const at = onRails(c, c.long / 2), post: Collider = { id: 'test:post', shape: { kind: 'circle', center: { x: at.x, z: at.z }, radius: 0.5 }, blocksMove: true, blocksSight: true, band: { from: at.y, to: at.y + 2 } }
  expect(solidsInHisWay({ ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, post] } }, c).map((w) => w.what)).toEqual(['test:post'])
}, 60_000)

test('no bent stands with its feet to either side of rails that pass lower: its braces would be before his face; and no leg where the rails lie lower than its foot', () => {
  const looped = playRunning(7, 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good' }).run.park, nights = [level, withOneNight(atTheDoor(nightOf(looped, 7 as Seed).act)).level]
  let two = 0
  for (const own of nights.flatMap((l) => l.own!.coasters!)) for (const q of own.bents) {
    const top = onRails(own, q.m).y, [a, b] = q.feet as readonly [Vec2, Vec2 | undefined]
    expect(top + K.rider.from).toBeGreaterThan(q.ground + K.foot.high)
    if (b === undefined) {
      // One foot, and the leg leans from it to the rails: where his eyes come by it is an arm's length off.
      const r = onRails(own, q.m)
      for (const p of own.path) if (Math.min(Math.abs(p.m - q.m), own.long - Math.abs(p.m - q.m)) > 8 && p.y < top - 2) { const t = (p.y + S.eye.up - q.ground) / (top - q.ground); expect(distance(p, { x: a.x + (r.x - a.x) * t, z: a.z + (r.z - a.z) * t }), `the leg at ${q.m.toFixed(0)} m, at ${p.m.toFixed(0)} m`).toBeGreaterThan(0.7) }
      continue
    }
    two++
    for (const [i, p] of own.path.entries()) {
      const n = own.path[(i + 1) % own.path.length]!, off = Math.min(Math.abs(p.m - q.m), own.long - Math.abs(p.m - q.m)), d = { x: b.x - a.x, z: b.z - a.z }, e = { x: n.x - p.x, z: n.z - p.z }, det = d.x * e.z - d.z * e.x
      if (off < 8 || p.y > top - 0.3 || Math.abs(det) < 1e-9) continue
      const t = ((p.x - a.x) * e.z - (p.z - a.z) * e.x) / det, u = ((p.x - a.x) * d.z - (p.z - a.z) * d.x) / det
      expect(t >= 0 && t <= 1 && u >= 0 && u <= 1, `the bent at ${q.m.toFixed(0)} m stands over ${p.m.toFixed(0)} m`).toBe(false)
    }
  }
  expect(two).toBeGreaterThan(10)
}, 120_000)

test('a rock that by day was lower than his rails and by night is higher is not there', () => {
  const on = onRails(c, c.long / 2), at = cellOfWorld({ x: on.x, z: on.z }, level.cellWorldMetres)!, far = level.grid.findIndex((_, k) => level.own!.coasters!.every((o) => o.path.every((p) => distance(cellCentreWorld(k as never, level.cellWorldMetres), p) > 30)))
  const rock = (cell: number) => ({ key: `crag${cell}`, what: 'crag', cells: [cell] }), solid = (cell: number) => ({ id: `stand:crag${cell}` })
  const act = { ...night, park: { ...night.park, stands: [rock(at), rock(far)] }, level: { ...level, geometry: { ...level.geometry, colliders: [solid(at), solid(far)] } } } as unknown as BreachAct, left = withoutRocks(act)
  expect(left.park.stands!.map((x) => x.key)).toEqual([`crag${far}`])
  expect(left.level.geometry.colliders.map((x) => x.id)).toEqual([`stand:crag${far}`])
}, 60_000)

test('with more trains than one they follow him round, no one runs into another, and all stand as they stood', () => {
  // The same coaster with two more trains behind the first, as by day.
  const long = c.of.long, two: OwnCoaster = { ...c.of, trains: [c.of.trains[0]!, long - 42, long - 84] }, way: CoasterWay = coasterWayOf(two, level, night.park), n = { phase: 'runs' as const, since: 0 as never, first: 1, runs: 1, his: true as const }
  const whole = roundSeconds(way, true), length = way.of.cars * K.car.apart
  const behind = (a: number, b: number): number => (((a - b) % long) + long) % long
  let was: number[] | null = null
  for (let t = 0; t <= (whole + 40) * TICK_HZ; t += 3) {
    const home = t >= whole * TICK_HZ, at = trainFronts(way, home ? { ...n, phase: 'fills', since: Math.round(whole * TICK_HZ) as never } : n, t)
    // By their order: the one he sits in, and those that follow.
    const [his, next, last] = [at[1]!, at[2]!, at[0]!]
    for (const [a, b] of [[his, next], [next, last], [last, his]] as const) expect(behind(a, b)).toBeGreaterThan(length)
    // Nobody is moved in a leap.
    was?.forEach((m, k) => expect(Math.min(behind(at[k]!, m), behind(m, at[k]!))).toBeLessThan(3))
    was = at
  }
  const end = trainFronts(way, { ...n, phase: 'fills', since: Math.round(whole * TICK_HZ) as never }, (whole + 60) * TICK_HZ)
  expect([end[1]!, end[2]!, end[0]!].map((m) => Math.round(m % long))).toEqual([way.stands[0]!, way.stands[1]!, way.stands[2]!].map((m) => Math.round(m)))
}, 60_000)

test('a night left in the middle of the ride goes on there, to the bit', () => {
  const p = goes(away(alone), 40 * TICK_HZ), again = openNight(encodeNight(p.act, 0), { ...night, breach: night.breach })
  expect(again).not.toBeNull()
  expect(again!.breach.player).toEqual(p.act.breach.player)
  expect(goes({ ...p, act: again! }, 60).act.breach.player).toEqual(goes(p, 60).act.breach.player)
}, 120_000)

test('his head is his own in a seat that climbs and leans', () => {
  const near = (a: { yaw: number; pitch: number; roll: number }, b: { yaw: number; pitch: number; roll: number }): void => { for (const k of ['yaw', 'pitch', 'roll'] as const) expect(a[k]).toBeCloseTo(b[k], 6) }
  near(looksFrom({ yaw: 0.7, pitch: 0, roll: 0 }, 0.4, -0.2), { yaw: 1.1, pitch: -0.2, roll: 0 })
  near(looksFrom({ yaw: 0.7, pitch: 0.4, roll: -0.1 }, 0, 0), { yaw: 0.7, pitch: 0.4, roll: -0.1 })
  // Looking back from a climb he looks down it.
  expect(looksFrom({ yaw: 0, pitch: 0.4, roll: 0 }, Math.PI, 0).pitch).toBeCloseTo(-0.4, 6)
  // And the picture is the car's: the rails under his feet are before him wherever they lie.
  const at = onRails(c, 40)
  expect(Math.hypot(at.way.x, at.way.z)).toBeCloseTo(1, 6)
  expect(front(atCar())).toBe(K.front)
})
