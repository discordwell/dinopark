/**
 * R418 (playtest far-10, 2026-12-27, its third jeep: "the 3rd time the same joke: no longer funny"; what ran beside it "exactly the scene of 1004, 2nd time. MINDED a little"): each car he drives in a night has
 * another thing for him, and none after the first is worse for him than that was.
 */
import { describe, expect, it, vi } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { CarsHad, RoadSpec } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { CARS, JEEP } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { openNear, wayBetween, PERSON } from '../ground/ways.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { breachView } from '../view/firstPersonView.ts'
import { aloneAt, carOf } from './carScenes.ts'
import { usableOf } from '../breach/usable.ts'
import { jeepMoments } from '../view/jeepView.ts'
import { lampsOf, onJeep } from './jeep.ts'
import { metresOf } from './roadLine.ts'

// A drive takes some seconds, and a minute on a machine that is busy.
vi.setConfig({ testTimeout: 240_000 })
const from = oneNight('compact')
const road = (cars: CarsHad, seed = 2, more: Partial<RoadSpec> = {}): BreachAct => roadOf({ seed, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], cars, ...more })
import { roadNight } from './road.ts'
function roadOf(spec: RoadSpec): BreachAct { return roadNight(spec, from) }

/** He sits in the road's jeep, which has all it wants, and it has not been started; `alone`: with nothing that hunts alive. */
function seated(act: BreachAct, { alone = false } = {}): BreachAct {
  const b = act.breach, id = b.jeeps!.findIndex((j) => j.dead === undefined), n = b.jeeps![id]!, tick = 6000 as Tick, seat = onJeep(n, JEEP.seat)
  return {
    ...act, breach: {
      ...b, tick, opening: null, armed: true, phase: 'crossing', jeeps: b.jeeps!.map((x, i) => (i === id && act.level.road!.jeeps[id]!.wants !== undefined ? { ...x, has: true as const } : x)),
      actors: alone ? b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })) : b.actors,
      player: { ...b.player, at: seat, feet: groundAt(act.level, seat), yaw: n.yaw, pitch: 0, underground: null, inside: null, jeep: { id, since: (tick - 60) as Tick, door: onJeep(n, JEEP.door) } },
    },
  }
}
interface Drive { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly seen: readonly BreachAct[] }
function goes(start: BreachAct, seconds: number, input: Partial<FirstPersonInput>, till: (act: BreachAct) => boolean = () => false): Drive {
  let act = start
  const events: GameEvent[] = [], seen: BreachAct[] = []
  for (let i = 0; i < seconds * TICK_HZ && !till(act); i++) {
    const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
    events.push(...next.events)
    if (i % 6 === 0) seen.push(act)
  }
  return { act, events, seen }
}
const said = (d: Drive, what: string): number => d.events.filter((e) => e.kind === 'jeep' && e.what === what).length
const over = (act: BreachAct): boolean => act.breach.jeeps!.some((n) => n.dead !== undefined && n.road !== undefined)
const drives = (act: BreachAct): Drive => goes(act, 150, { moveZ: 1 }, over)

describe('the key', () => {
  it('coughs under the first of a night alone; every other starts at the first turn', () => {
    const turns = [0, 1, 2, 3].map((drove) => { const d = goes(seated(road({ drove }), { alone: true }), 8, { moveZ: 1 }, (a) => a.breach.jeeps!.some((n) => n.runs)); return [said(d, 'coughs'), said(d, 'turns')] })
    expect(turns).toEqual([[1, 2], [0, 1], [0, 1], [0, 1]])
  })
  it('dies once, under the second, whichever road that is', () => {
    const wants = (cars: CarsHad, late: number): unknown => road(cars, 2, { late }).level.road!.jeeps[0]?.wants?.what
    expect([wants({ drove: 0 }, 1), wants({ drove: 1 }, 1), wants({ drove: 1 }, 2), wants({ drove: 1, died: true }, 1), wants({ drove: 2, died: true }, 1)]).toEqual([undefined, 'battery', 'battery', undefined, undefined])
  })
})

describe('the second', () => {
  const d = drives(seated(road({ drove: 1 })))
  it('has one alone come to his window, look in and fall back, and nothing else run with it or bite', () => {
    const with_ = d.seen.filter((a) => aloneAt(a.breach.jeeps![0]!, a.breach.tick) !== null)
    expect(with_.length / 5, 'seconds').toBeGreaterThan(5)
    expect(with_.some((a) => breachView(a, []).entities.some((e) => e.key === 'jeep:alone:0' && e.asset === 'animal.velociraptor'))).toBe(true)
    expect(d.events.filter((e) => e.kind === 'hurt')).toEqual([])
    expect(d.seen.some((a) => a.breach.prowl!.some((m) => m.knows === 'following'))).toBe(false)
    // As it looks in its head is beside him, not on by the bonnet (its picture, 2026-12-27: the mirror hid it).
    const looks = with_.map((a) => aloneAt(a.breach.jeeps![0]!, a.breach.tick)!).filter((x) => x.looks > 0.9)
    expect(looks.length).toBeGreaterThan(3)
    for (const x of looks) expect(Math.abs(x.ahead + CARS.alone.head - JEEP.seat.ahead)).toBeLessThan(0.6)
  })
  it('and its feet say whose they are (2027-01-01: the raptor beside the jeep trod like the largest there is)', () => {
    for (const hunter of ['velociraptor', 'dilophosaurus'] as const) {
      const d = goes(seated(road({ drove: 1 }, 2, { hunters: [hunter] }), { alone: true }), 40, { moveZ: 1 }, (a) => aloneAt(a.breach.jeeps![0]!, a.breach.tick) !== null)
      const act = goes(d.act, 1, { moveZ: 1 }).act, steps = Array.from({ length: 30 }, (_, i) => jeepMoments(act.level, act.breach, 100 + i / 30)).flat().filter((m) => m.cue.sound === 'animal.step')
      expect(steps.length).toBeGreaterThan(0)
      expect(steps.every((m) => m.cue.by === hunter)).toBe(true)
    }
  })
  it('has nobody come to where it stands, and its lamps go down by themselves', () => {
    expect(over(d.act)).toBe(true)
    const then = goes(d.act, CARS.dims.after + 2, { crouch: true })
    expect([lampsOf(d.act.breach.jeeps![0]!), lampsOf(then.act.breach.jeeps![0]!), said(then, 'struck')]).toEqual([2, 0, 0])
  })
})

describe('the third', () => {
  const act = road({ drove: 2 }), d = drives(seated(act, { alone: true })), n = d.act.breach.jeeps![0]!, line = act.level.road!.lines[n.road!.arm]!
  const one = (a: BreachAct) => a.breach.actors[a.breach.jeeps![0]!.feeds!.actor as number]!
  it('ends before a large one that feeds across the road, with no more than some sixty metres left on foot', () => {
    expect(over(d.act)).toBe(true)
    expect(one(d.act).mode).toBe('feeding')
    expect(distance(one(d.act).at, n.at)).toBeLessThan(11)
    expect(distance(one(d.act).at, n.at)).toBeGreaterThan(6)
    // Side on: its body lies across the way he came.
    expect(Math.abs(Math.sin(one(d.act).facing - n.yaw))).toBeGreaterThan(0.9)
    expect(metresOf(line) - n.road!.along).toBeLessThan(64)
  })
  it('does not go for the horn, which it looks round at, nor for a man who walks by it; a shot sets it free', () => {
    const at = one(d.act).at, horn = goes(d.act, 0.2, { fire: true }), waits = goes(horn.act, 12, {})
    expect(one(waits.act).at).toEqual(at)
    expect(waits.act.breach.hurt).toBeUndefined()
    expect(waits.act.breach.jeeps![0]!.feeds!.free).toBeUndefined()
    // On foot beside the car, the rifle in his hands: one round, into the air.
    const { jeep: _, ...afoot } = waits.act.breach.player, by = onJeep(n, JEEP.door)
    const shoots = goes({ ...waits.act, breach: { ...waits.act.breach, player: { ...afoot, at: by, feet: groundAt(act.level, by), yaw: n.yaw + Math.PI, pitch: 0.4 } } }, 1.5, { fire: true })
    expect(shoots.events.some((e) => e.kind === 'shot')).toBe(true)
    expect(shoots.act.breach.jeeps![0]!.feeds!.free).toBe(true)
  })
  it('leaves a way round it on either hand', () => {
    const { level } = d.act, beyond = onJeep(n, { ahead: 22, right: 0 }), high = (p: Vec2) => ({ ...p, y: groundAt(level, p) })
    for (const hand of [-1, 1]) {
      const [a, by, c] = [onJeep(n, { ahead: 1, right: hand * 2.4 }), onJeep(n, { ahead: 8.3, right: hand * 6.6 }), beyond].map((p) => openNear(level, 'person', high(p), 1.6))
      expect([a, by, c].every((p) => p !== null), `hand ${hand}: open`).toBe(true)
      const metres = [wayBetween(level, PERSON, a!, by!), wayBetween(level, PERSON, by!, c!)].map((w) => w?.metres ?? Infinity)
      expect(metres[0]! + metres[1]!, `hand ${hand}: metres`).toBeLessThan(45)
    }
  })
})

it('the fourth has nobody at all, and a wiper that stops half way', () => {
  const d = drives(seated(road({ drove: 3 })))
  expect(d.events.filter((e) => e.kind === 'hurt' || (e.kind === 'jeep' && (e.what === 'struck' || e.what === 'held')))).toEqual([])
  expect(d.seen.some((a) => a.breach.prowl!.some((m) => m.knows === 'following'))).toBe(false)
  const wiper = (a: BreachAct) => breachView(a, []).entities.find((e) => e.key.startsWith('jeep:wiper'))?.roll
  const rolls = new Set(d.seen.slice(0, 40).map(wiper).filter((r) => r !== undefined).map((r) => r.toFixed(2)))
  expect(rolls.size).toBeGreaterThan(4)
  expect(wiper(d.act)).toBeCloseTo(1.42 - CARS.wiper.swings * CARS.wiper.stops, 2)
})

// 2027-01-01 (the night played by hand, D 1241: 2.9 m from it, his hand went to the wreck it lay beside, which rattled; 488 s on foot and a death. C 739: the whole road on foot).
it('the battery is in the open bonnet of the other jeep, and his hand goes to it before it goes to that, from as far as that would rattle', () => {
  for (const seed of [2, 3, 4]) {
    const act = road({ drove: 1 }, seed), { level } = act, b = act.breach, wants = level.road!.jeeps[0]!.wants!, wreck = level.land!.things.find((t) => t.id === 'jeep:part')!
    expect([wants.what, distance(wants.at, wreck.at) < JEEP.half.long], 'in it').toEqual(['battery', true])
    const round = Array.from({ length: 24 }, (_, k) => ({ x: wants.at.x + 2.9 * Math.sin((k * Math.PI) / 12), z: wants.at.z + 2.9 * Math.cos((k * Math.PI) / 12) })).flatMap((p) => openNear(level, 'person', { ...p, y: groundAt(level, p) }, 0.3) ?? [])
    const does = round.map((p) => { const u = usableOf(level, { ...b, player: { ...b.player, at: { x: p.x, z: p.z }, feet: p.y, yaw: Math.atan2(-(wants.at.x - p.x), -(wants.at.z - p.z)), pitch: 0, underground: null, inside: null } }); return u?.kind === 'jeep' ? u.use.does : u?.kind })
    expect(does.length).toBeGreaterThan(8)
    expect(does.filter((d) => d !== 'part'), `road ${seed}`).toEqual([])
    const p = round[0]!, tick = 6000 as Tick, at: BreachAct = { ...act, breach: { ...b, tick, opening: null, armed: true, phase: 'crossing', actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at: { x: p.x, z: p.z }, feet: p.y, yaw: Math.atan2(-(wants.at.x - p.x), -(wants.at.z - p.z)), pitch: 0, underground: null, inside: null } } }, took = goes(at, 0.5, { use: true })
    expect([took.act.breach.part, took.events.filter((e) => e.kind === 'tried')], 'and the press that takes it does not rattle the wreck').toEqual(['battery', []])
  }
})

it('a road of a night begun before has the first one, and its battery by the road', () => {
  const { cars: _c, ...old } = road({ drove: 0 }).level.road!.spec, act = roadOf(old)
  expect(carOf(act.level.road!)).toBe(0)
  expect(act.level.road!.jeeps[0]!.wants?.what).toBe('battery')
})
