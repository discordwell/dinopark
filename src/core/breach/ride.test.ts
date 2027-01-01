/** The one ride of the night (R294), on two lines of a scripted builder's zoo: a short one with a tower on the way, and a long one with two. */
import { expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { CableNight } from '../../contract/ownPark.ts'
import { CABIN, CABLE_RUNS } from '../data/ownNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { animalSeesYou } from '../ground/sight.ts'
import { playRunning } from '../running/play.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { eventsOf, tick, type Played } from '../scripted/roomBot.ts'
import { leverFront, nextFrom, onDeck, rideStep, type Ride } from '../scripted/rideBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { carriedEye } from '../view/cableView.ts'
import { intoCabin, outOfCabin } from './cabin.ts'
import { cabinSpot } from './cableways.ts'
import { atTheDoorAgain } from './hits.ts'
import { withOneNight } from './oneNight.ts'
import { usableOf } from './usable.ts'

/** What the builder lays changes with the builders: the lines are taken by what they are, in the first of these zoos that has both, and a pair on its rounds. */
const withTowers = (act: BreachAct, n: number): number => act.level.own?.lines?.findIndex((c) => c.masts.length === n && c.stations.length === 2 && c.stations[0]!.post === 0) ?? -1
const onRounds = ({ level, breach }: BreachAct) => breach.prowl?.find((m) => level.prowl!.rounds.some((r) => r.pack === m.pack && r.habit === 'rounds' && r.pen === undefined))
const zooWithBoth = (): BreachAct => {
  for (const seed of [12, 1, 10, 2]) {
    const act = withOneNight(atTheDoor(nightOf(playRunning(seed, 'careful', { days: 12, leaves: true, lines: 'good' }).run.park, seed as Seed).act))
    if (withTowers(act, 1) >= 0 && withTowers(act, 2) >= 0 && onRounds(act) !== undefined) return act
  }
  throw new Error('none of these zoos has a line with one tower and one with two, each between two stations, and a pair on its rounds: take others')
}
const night = zooWithBoth()
const { level } = night
const SHORT = withTowers(night, 1), LONG = withTowers(night, 2)
const line = (i: number) => level.own!.lines![i]!
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const cable = (p: Played, i: number): CableNight => p.act.breach.cables![i]!
const you = (p: Played): PlayerState => p.act.breach.player
/** Before the lever of a line's first station, with these pairs of the night about and no others. */
function atLever(i: number, change: (b: BreachState) => BreachState = (b) => b): Played {
  const s = line(i).stations[0]!, front = leverFront(s)
  const b: BreachState = { ...night.breach, opening: null, doorSince: null, player: { ...night.breach.player, at: front, feet: s.deck, yaw: yawTo(front, s.lever.at), pitch: 0, inside: null } }
  return { act: { ...night, breach: change(b) }, events: [], ended: null }
}
const alone = (b: BreachState): BreachState => ({ ...b, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) })
/** Rides until `until`, or until it is over. */
function rides(from: Played, i: number, low = true, until: (p: Played) => boolean = () => false): { readonly p: Played; readonly ride: Ride | null } {
  let p = from, ride: Ride | null = { line: i, from: 0, ...(you(p).up?.on === 'cabin' ? { aboard: true as const } : {}) }
  for (let k = 0; k < 420 * TICK_HZ && ride !== null && !until(p); k++) {
    const step = rideStep(level, p.act.breach, ride, low)
    ride = step.ride
    p = tick(p, step.input)
  }
  return { p, ride }
}
const said = (p: Played): string[] => eventsOf(p, 'cable').map((e) => e.what).filter((w) => w !== 'rung')

test('the lever takes both hands, a horn goes, the cabin comes, and it carries him to the next deck and no farther', () => {
  const start = atLever(SHORT, alone)
  expect(usableOf(level, start.act.breach)).toMatchObject({ kind: 'cable', line: SHORT, station: 0 })
  const off = rides(start, SHORT, true, (p) => cable(p, SHORT).phase === 'waits' && cable(p, SHORT).came === true && you(p).up === undefined)
  const to = nextFrom(line(SHORT), 0)
  expect(said(off.p)).toEqual(['horn', 'starts', 'stands', 'goes', 'mast', 'stands'])
  expect(onDeck(level, off.p.act.breach, line(SHORT).stations[to]!)).toBe(true)
  // And down its stair to the ground, unhurt; nothing is opened by it.
  const down = rides(off.p, SHORT)
  expect(eventsOf(down.p, 'fell')).toEqual([])
  expect(down.p.act.breach.rooms).toEqual(night.breach.rooms)
}, 120_000)

test('down behind its side nothing on the ground sees him; standing up, what is below does', () => {
  const at = rides(atLever(SHORT, alone), SHORT, true, (p) => cable(p, SHORT).phase === 'carries' && cable(p, SHORT).speed > 2).p
  const pose = cabinSpot(line(SHORT), cable(at, SHORT).run, cable(at, SHORT).cabin)
  const round = Array.from({ length: 24 }, (_, k) => (k * Math.PI) / 12).flatMap((a) => [12, 16, 20].map((m) => ({ x: pose.x + Math.sin(a) * m, z: pose.z + Math.cos(a) * m })))
  const seeing = (stance: PlayerState['stance']): number => round.filter((from) => animalSeesYou(level, { at: from, kind: 'velociraptor' }, { ...you(at), stance })).length
  expect(seeing('crouch')).toBe(0)
  expect(seeing('walk')).toBeGreaterThan(12)
}, 120_000)

test('a first short ride goes through; the long one dies once near a tower, and goes on by itself', () => {
  expect(eventsOf(rides(atLever(SHORT, alone), SHORT).p, 'cable').some((e) => e.what === 'dies')).toBe(false)
  const p = rides(atLever(LONG, alone), LONG).p
  expect(said(p).filter((w) => w === 'dies' || w === 'wakes')).toEqual(['dies', 'wakes'])
  expect(onDeckOrDown(p, LONG)).toBe(true)
  // Once in a night: over the same way again it goes through.
  const again = rides({ ...atLever(LONG, alone), act: { ...p.act, breach: { ...p.act.breach, cables: p.act.breach.cables!.map((n) => ({ ...n, phase: 'still' as const })), player: atLever(LONG).act.breach.player } } }, LONG).p
  expect(said(again)).not.toContain('dies')
}, 240_000)
const onDeckOrDown = (p: Played, i: number): boolean => distance(you(p).at, line(i).stations[nextFrom(line(i), 0)]!.at) < 20

test('where it hangs dead he goes along the cable to the tower, and down its ladder', () => {
  let p = rides(atLever(LONG, alone), LONG, true, (q) => cable(q, LONG).phase === 'stuck').p
  const towers = line(LONG).masts, near = [...towers].sort((a, b) => distance(a.at, you(p).at) - distance(b.at, you(p).at))[0]!
  const face = (to: Vec2, more = {}) => ({ ...IDLE_INPUT, yawDelta: yawTo(you(p).at, to) - you(p).yaw, ...more })
  p = tick(p, face(near.at))
  expect(usableOf(level, p.act.breach)).toMatchObject({ kind: 'rope', mast: towers.indexOf(near) })
  p = tick(p, face(near.at, { use: true }))
  for (let k = 0; k < 40 * TICK_HZ && you(p).up?.on === 'climb'; k++) p = tick(p, IDLE_INPUT)
  expect(you(p).up).toMatchObject({ on: 'tower', mast: towers.indexOf(near) })
  p = tick(p, face(near.foot))
  p = tick(p, face(near.foot, { use: true }))
  for (let k = 0; k < 40 * TICK_HZ && you(p).up !== undefined; k++) p = tick(p, IDLE_INPUT)
  expect(distance(you(p).at, near.foot)).toBeLessThan(0.5)
  expect(eventsOf(p, 'fell')).toEqual([])
}, 240_000)

test('what hears it walks along under it, and waits where he gets off', () => {
  // One pair, twenty metres off the way.
  const way = cabinSpot(line(LONG), line(LONG).stations[0]!.stops[0]! + 40, 0), pack = onRounds(night)!.pack
  const start = atLever(LONG, (b) => ({ ...alone(b), actors: alone(b).actors.map((a, k) => (b.actors[k]!.pack === pack ? { ...b.actors[k]!, at: { x: way.x + (k % 2) * 2, z: way.z + 20 }, prowl: undefined } as typeof a : a)) }))
  const mind = (p: Played) => p.act.breach.prowl!.find((m) => m.pack === pack)!
  const gap = (p: Played): number => Math.min(...p.act.breach.actors.filter((a) => a.pack === pack && a.mode !== 'dead').map((a) => distance(a.at, you(p).at)))
  // Forty seconds on their way it goes after him, and from there on is under him. (Where a pen or a cut lies across its way it goes round, and is there again farther on.)
  const p = rides(start, LONG, true, (q) => cable(q, LONG).phase === 'carries' && (q.act.breach.tick as number) - (cable(q, LONG).since as number) > 40 * TICK_HZ).p
  expect(mind(p).knows).toBe('following')
  let nearest = gap(p)
  const there = rides(p, LONG, true, (q) => { if (cable(q, LONG).phase === 'carries') nearest = Math.min(nearest, gap(q)); return cable(q, LONG).phase === 'still' && cable(q, LONG).rides === 1 }).p
  expect(nearest).toBeLessThan(16)
  const s = line(LONG).stations[nextFrom(line(LONG), 0)]!
  expect(mind(there).follows?.waits).toBeDefined()
  expect(distance(mind(there).follows!.waits!, s.stair.foot)).toBeLessThan(14)
}, 240_000)

test('a step off a deck into nothing is a fall that hurts', () => {
  const s = line(SHORT).stations[0]!, start = atLever(SHORT, alone)
  // Out where the cable goes: the edge that has no rail.
  const edge = cabinSpot(line(SHORT), s.stops[0]! + 5, 0), over = cabinSpot(line(SHORT), s.stops[0]! + 9, 0)
  let p: Played = { ...start, act: { ...start.act, breach: { ...start.act.breach, player: { ...you(start), at: edge, yaw: yawTo(edge, over) } } } }
  // The lip holds him for 1.7 seconds of pushing on.
  for (let k = 0; k < 6 * TICK_HZ; k++) p = tick(p, { ...IDLE_INPUT, moveZ: 1 })
  expect(eventsOf(p, 'fell')).toHaveLength(1)
  expect(p.act.breach.hurt?.by).toBe('fall')
})

test('a night kept aboard and laid again goes on aboard, as if it had not been', () => {
  const p = rides(atLever(LONG, alone), LONG, true, (q) => cable(q, LONG).phase === 'stuck').p
  const back = openNight(encodeNight(p.act, 0), p.act)!
  const on = (act: BreachAct): BreachState => { let q: Played = { act, events: [], ended: null }; for (let k = 0; k < 40 * TICK_HZ; k++) q = tick(q, { ...IDLE_INPUT, crouch: true }); return q.act.breach }
  const [a, b] = [on(p.act), on(back)]
  expect(a.player.up?.on).toBe('cabin')
  expect(JSON.stringify([b.player, b.cables])).toBe(JSON.stringify([a.player, a.cables]))
}, 240_000)

test('a night lost aboard begins again on the ground, the line still', () => {
  const p = rides(atLever(LONG, alone), LONG, true, (q) => cable(q, LONG).phase === 'stuck').p
  const again = atTheDoorAgain(p.act.breach, level)
  expect(again.player.up).toBeUndefined()
  expect(again.cables!.map((n) => [n.phase, n.speed])).toEqual(level.own!.lines!.map(() => ['still', 0]))
  expect(again.cables![LONG]!.died).toBe(true)
}, 240_000)

test('its floor carries him: riding he makes no step anybody hears', () => {
  const p = rides(atLever(SHORT, alone), SHORT, true, (q) => cable(q, SHORT).phase === 'carries' && cable(q, SHORT).speed >= CABLE_RUNS.carries - 0.01).p
  const was = you(p), now = you(tick(p, IDLE_INPUT))
  expect(distance(was.at, now.at)).toBeGreaterThan(0.05)
  expect(now.walkedMetres).toBe(was.walkedMetres)
  expect(Math.abs(now.feet! - cabinSpot(line(SHORT), cable(p, SHORT).run, cable(p, SHORT).cabin).y)).toBeLessThan(CABIN.half.x)
}, 120_000)

test('no tree of the land grows into a cabin', () => {
  const trees = level.land!.stands.filter((s) => s.kind === 'tree')
  expect(trees.length).toBeGreaterThan(20)
  for (const c of level.own!.lines!) for (const q of c.path) for (const t of trees) if (distance(q, t.at) < CABIN.half.z + 3.6) throw new Error(`a tree at ${t.at.x.toFixed(0)},${t.at.z.toFixed(0)} by the cable at ${q.x.toFixed(0)},${q.z.toFixed(0)}`)
})

test('standing at its side and looking down, his eye comes out over it; crouched it does not', () => {
  const p = rides(atLever(SHORT, alone), SHORT, true, (q) => cable(q, SHORT).phase === 'carries').p, b = p.act.breach, up = b.player.up as Extract<PlayerState['up'], { on: 'cabin' }>
  const pose = { ...up.at, facing: up.facing }, at = outOfCabin(pose, { x: 0.61, z: 0 }), over = outOfCabin(pose, { x: 5, z: 0 })
  const eye = (pitch: number, stoop = 0): number => intoCabin(pose, carriedEye({ ...b, player: { ...b.player, at, yaw: yawTo(at, over), pitch, stoop } }, { x: at.x, y: up.at.y + 1.6, z: at.z })).x
  expect(eye(-0.8)).toBeGreaterThan(CABIN.half.x)
  expect(eye(0)).toBeLessThan(CABIN.half.x - 0.3)
  expect(eye(-0.8, 1)).toBeLessThan(CABIN.half.x - 0.3)
}, 120_000)

// 2027-01-01 (the night played by hand, A 1039: three times he walked off the head of it, twice hurt; looking down it E did nothing).
test('at the head of the keepers\' ladder E takes him down whether he looks at it or down it, from wherever he stands there, and nobody steps off it by walking on', () => {
  const s = line(SHORT).stations[0]!, { top, foot } = s.ladder, out = { x: (foot.x - top.x) / distance(foot, top), z: (foot.z - top.z) / distance(foot, top) }
  const at = (back: number, yaw: number): Played => { const p = { x: top.x - out.x * back, z: top.z - out.z * back }, q = atLever(SHORT, alone); return { ...q, act: { ...q.act, breach: { ...q.act.breach, player: { ...you(q), at: p, feet: s.deck, yaw } } } } }
  const down = yawTo(top, foot)
  for (const back of [0.9, 0.5, 0.2, 0, -0.15]) expect(usableOf(level, at(back, down).act.breach), `${back} m from it`).toMatchObject({ kind: 'rungs', up: false })
  for (const sprint of [false, true]) for (const aside of [-0.4, 0, 0.4]) {
    let p = at(1.2, down + aside)
    for (let k = 0; k < 2 * TICK_HZ; k++) p = tick(p, { ...IDLE_INPUT, moveZ: 1, sprint })
    expect(you(p).feet, 'still on the deck').toBeCloseTo(s.deck, 1)
  }
  let p = tick(at(0.1, down), { ...IDLE_INPUT, use: true })
  for (let k = 0; k < 12 * TICK_HZ; k++) p = tick(p, IDLE_INPUT)
  expect(distance(you(p).at, foot)).toBeLessThan(0.5)
  expect(you(p).feet! - s.y).toBeLessThan(0.6)
})
