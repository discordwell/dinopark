/** His coaster at night (R326), in a scripted builder's zoo whose raptor and dilophosaurus ran beside its train by day. */
import { expect, test } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { PackId, Seed } from '../../contract/ids.ts'
import { COASTER_RUNS, COASTER_STANDS, ON_HIGH } from '../data/ownNight.ts'
import { SEAT_NIGHT } from '../data/seat.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { withoutRides } from '../frontback/rides.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { HUNTER, isReached, openNear, PERSON, reached, wayBetween } from '../ground/ways.ts'
import { playRunning } from '../running/play.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { eventsOf, tick, type Played } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { besideIt, bigBeside, coasterNight } from '../testing/coasterNight.ts'
import { seesOver } from '../view/trainView.ts'
import { eyesOn, reachOf } from './animals/prowl.ts'
import { roundOf } from './animals/prowlRounds.ts'
import { speedOf } from './animals/spawn.ts'
import { onRails } from './coasters.ts'
import { atTheDoorAgain } from './hits.ts'
import { withOneNight } from './oneNight.ts'
import { openingPoint } from './opening.ts'
import { penGround, onFoot } from './roomPlace.ts'
import { drowned, hearsFar, inBrakeLight, roundSeconds, trainFronts } from './train.ts'
import { usableOf } from './usable.ts'
import { sentTo } from './wayThrough.ts'

const { seed: SEED, park: zoo, night } = coasterNight(244)
const { level } = night, c = level.own!.coasters![0]!, s = c.station
const on = (p: Vec2) => ({ x: p.x, z: p.z, y: groundAt(level, p) })
const you = (p: Played): PlayerState => p.act.breach.player
const train = (p: Played) => p.act.breach.coasters![0]!
const front = (p: Played): number => trainFronts(c, train(p), p.act.breach.tick)[0]!
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const before = add(s.brake.at, scale(s.front, 1.05))

/** Before the brake, with the night's animals as `change` has them. */
function atBrake(change: (b: BreachState) => BreachState = (b) => b): Played {
  const b: BreachState = { ...night.breach, opening: null, doorSince: null, player: { ...night.breach.player, at: before, feet: s.deck, yaw: yawTo(before, s.brake.at), pitch: 0, inside: null } }
  return { act: { ...night, breach: change(b) }, events: [], ended: null }
}
const alone = (b: BreachState): BreachState => ({ ...b, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) })
/** Nobody of the night's pairs but these, each stood somewhere. */
const only = (at: ReadonlyMap<PackId, Vec2>) => (b: BreachState): BreachState => ({ ...b, actors: b.actors.map((a, k): Actor => {
  const to = a.pack === null ? undefined : at.get(a.pack)
  if (a.pack === null) return a
  if (to === undefined) return { ...a, mode: 'dead' }
  const { prowl: _p, feet: _f, ...rest } = a
  return { ...rest, at: { x: to.x + (k % 2) * 1.5, z: to.z } }
}) })
const goes = (from: Played, ticks: number, use = false): Played => { let p = from; for (let k = 0; k < ticks; k++) p = tick(p, { ...IDLE_INPUT, use }); return p }
/** The brake let off, its bell rung (R438), and him out of the way of what comes. */
function letOff(start: Played): Played {
  let p = start
  for (let k = 0; k < 20 * TICK_HZ && train(p).phase !== 'runs'; k++) p = tick(p, { ...IDLE_INPUT, use: train(p).phase === 'stands' })
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...you(p), at: openingPoint(level, { u: 0, v: -4 }), feet: 0 } } } }
}
const said = (p: Played): string[] => eventsOf(p, 'coaster').map((e) => e.what)

test('it stands to the metre where he laid it: he goes up its stair to the highest place there is, and down again, with no fall', () => {
  const door = openingPoint(level, { u: 0, v: -4 }), foot = on(s.stair.foot), head = c.top.at
  expect(wayBetween(level, PERSON, on(door), foot, 400_000)?.there).toBe(true)
  // Up, and the same way down: never a step higher than one takes.
  for (const [a, b] of [[foot, head], [head, foot]] as const) expect(wayBetween(level, PERSON, a, b, 60_000)?.there).toBe(true)
  expect(head.y).toBeGreaterThan(Math.max(...(level.own!.lines ?? []).flatMap((l) => l.masts.map((m) => m.board.y))))
  for (const p of c.of.path) expect(Math.min(...c.path.map((q) => distance(p, q)))).toBeLessThan(0.02)
  // And off its head by the keepers' ladder, to the ground.
  expect(c.ladders.length).toBe(2)
  // A raptor comes up after him.
  expect(wayBetween(level, HUNTER('velociraptor'), foot, head, 60_000)?.there).toBe(true)
}, 120_000)

test('nothing of it cuts a place off, and one walks between its feet', () => {
  const bare = { ...level, own: { ...level.own!, coasters: [], floors: [] }, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((x) => !x.id.startsWith('coaster:')) } }
  const seen = [level, bare].map((l) => {
    const gates = l.rooms!.flatMap((r) => r.pens.filter((h) => h.fence === 'whole').map((h) => [on(onFoot(h).outside), on(h.gate.inside)] as const)), nodes = reached(l, { ...PERSON, drops: true }, on(openingPoint(l, { u: 0, v: -4 })), gates)
    return sentTo(l).map((g) => isReached(l, nodes, on(g.at), g.within))
  })
  expect(seen[0]).toEqual(seen[1])
  expect(c.bents.length).toBeGreaterThan(c.of.posts.length)
  // Under the rails there is room for whoever walks there, wherever they run.
  for (let m = 0; m < c.long; m += 2) { const p = onRails(c, m); expect(p.y - groundAt(level, p)).toBeGreaterThan(2.6) }
}, 120_000)

test('no stretch of its rails hangs in the sky: over the height of a man\'s reach something is always seen to hold them', () => {
  const near = c.of.look === 'timber' ? 17 : 46, P = COASTER_STANDS.platform.half, S = 3
  let high_ = 0
  for (let m = 0; m < c.long; m += 2) {
    const p = onRails(c, m), high = p.y - groundAt(level, p)
    if (high < 4 || m < P + 1 || m > c.long - P - 1 || (level.own!.glass ?? []).some((g) => g.ribs.some((r) => distance(r.at, p) < S))) continue
    const held = c.bents.some((q) => Math.min(Math.abs(q.m - m), c.long - Math.abs(q.m - m)) <= near) || c.girders.some((g) => m >= g.from - 0.1 && m <= g.to + 0.1)
    if (!held) throw new Error(`nothing holds the rails at ${m} m, ${high.toFixed(1)} m up, over ${p.x.toFixed(0)},${p.z.toFixed(0)}`)
    high_++
  }
  expect(high_, 'places over a man\'s reach').toBeGreaterThan(10)
}, 120_000)

test('the brake takes both hands; the train goes round once, empty, and stands again; and not until its brake is full does it go again', () => {
  const start = atBrake(alone)
  expect(usableOf(level, start.act.breach)).toMatchObject({ kind: 'brake', coaster: 0 })
  expect(train(goes(start, TICK_HZ, true)).phase).toBe('stands')
  // Let go half way, it springs back.
  expect(train(goes(goes(start, TICK_HZ, true), 3 * TICK_HZ)).pull).toBeUndefined()
  let p = goes(start, 5 * TICK_HZ, true)
  // R438: its bell first, for some ten seconds.
  expect(train(p).phase).toBe('rings')
  p = goes(p, 7 * TICK_HZ)
  expect(train(p).phase).toBe('rings')
  p = goes(p, 3 * TICK_HZ)
  expect(train(p).phase).toBe('runs')
  let most = 0
  for (let k = 0; k < (roundSeconds(c) + 2) * TICK_HZ && train(p).phase === 'runs'; k++) { const was = front(p); p = tick(p, IDLE_INPUT); if (train(p).phase === 'runs') { expect(front(p)).toBeGreaterThanOrEqual(was); most = Math.max(most, front(p)) } }
  expect(most).toBeGreaterThan(c.long - 60)
  expect(said(p)).toEqual(expect.arrayContaining(['rings', 'off', 'falls', 'brakes', 'stands']))
  expect(train(p)).toMatchObject({ phase: 'fills', runs: 1 })
  // His hands find nothing at it while it fills.
  expect(usableOf(level, p.act.breach)?.kind).not.toBe('brake')
  p = goes(p, COASTER_RUNS.fillSeconds * TICK_HZ + 1, true)
  expect(said(p).at(-1)).toBe('ready')
  expect(usableOf(level, p.act.breach)?.kind).toBe('brake')
}, 240_000)

const { ran, answer, other, large } = besideIt(level, c)!
const mind = (p: Played, pack: PackId) => p.act.breach.prowl!.find((m) => m.pack === pack)!
const gap = (p: Played, pack: PackId): number => { const at = onRails(c, front(p)); return Math.min(...p.act.breach.actors.filter((a) => a.pack === pack && a.mode !== 'dead').map((a) => distance(a.at, at))) }

test('who ran beside it by day runs beside it by night, and waits by its stair when it is home', () => {
  const there = only(new Map([[ran, on(onRails(c, answer.from))]]))
  // Stood there as the train comes within earshot: while its bell rang, and it climbed, they had walked on.
  let p = letOff(atBrake(there))
  while (front(p) < answer.from - 130) p = tick(p, IDLE_INPUT)
  p = { ...p, act: { ...p.act, breach: there(p.act.breach) } }
  let nearest = Infinity, runs = false, low = false
  while (train(p).phase === 'runs') { p = tick(p, IDLE_INPUT); nearest = Math.min(nearest, gap(p, ran)); low ||= mind(p, ran).runs?.low === true; runs ||= p.act.breach.actors.some((a) => a.pack === ran && a.prowl?.does === 'runs') }
  expect([low, runs]).toEqual([true, true])
  expect(nearest).toBeLessThan(9)
  p = goes(p, 25 * TICK_HZ)
  expect(mind(p, ran).runs?.waits).toBeDefined()
  expect(distance(mind(p, ran).runs!.waits!, s.stair.foot)).toBeLessThan(14)
  // And after a while it goes home.
  expect(mind(goes(p, 60 * TICK_HZ), ran).runs).toBeUndefined()
}, 240_000)

test('another pair that hears it looks up, and comes to where it last heard it', () => {
  const by = onRails(c, c.long * 0.3), beside = openNear(level, 'small', on(add(by, { x: -by.way.z * 24, z: by.way.x * 24 })), 12)!
  const there = only(new Map([[other, beside]]))
  // Stood there as the train goes: while its bell rang they had walked on.
  let p = letOff(atBrake(there)), last: Vec2 | null = null, near = Infinity
  p = { ...p, act: { ...p.act, breach: there(p.act.breach) } }
  // It may have been there and gone home again before the train is (a round of 74 s, 2026-12-29), or be on its way yet: where it goes is looked at as it goes, and it has a minute more to be there.
  for (let after = 0; after < 60 * TICK_HZ && near > 12; train(p).phase === 'runs' ? 0 : after++) {
    p = tick(p, IDLE_INPUT)
    const { runs, visits } = mind(p, other)
    if (runs !== undefined) { expect(runs.ran).toBeUndefined(); last = runs.train }
    else if (last !== null) { if (visits !== undefined) expect(distance(visits.at, last)).toBeLessThan(12); near = Math.min(near, ...p.act.breach.actors.filter((a) => a.pack === other).map((a) => distance(a.at, last!))) }
  }
  expect(last, 'it looked up').not.toBeNull()
  expect(near).toBeLessThan(12)
}, 240_000)

test('a pair that is sure of him is not drawn off by it', () => {
  const start = atBrake(only(new Map([[ran, on(onRails(c, 40))]]))), hunts = { ...start.act.breach, prowl: start.act.breach.prowl!.map((m) => (m.pack === ran ? { ...m, knows: 'coming' as const, sure: 1, hadYou: start.act.breach.tick } : m)), coasters: [{ phase: 'runs' as const, since: start.act.breach.tick, first: 0, runs: 1 }] }
  expect(mind(tick({ ...start, act: { ...start.act, breach: hunts } }, IDLE_INPUT), ran).knows).toBe('coming')
})

test('a large animal of a pen that answered comes to its fence for the train', () => {
  const h = level.rooms!.flatMap((r) => r.pens).find((x) => x.pen === large.pen)!
  let p = letOff(atBrake(alone)), nearest = Infinity
  const mid = onRails(c, (large.from + large.to) / 2), box = penGround(level, h), off = (at: Vec2): number => distance(at, { x: Math.max(box.min.x, Math.min(box.max.x, mid.x)), z: Math.max(box.min.z, Math.min(box.max.z, mid.z)) })
  while (train(p).phase === 'runs') { p = tick(p, IDLE_INPUT); nearest = Math.min(nearest, off(p.act.breach.actors.find((a) => a.pen === large.pen)!.at)) }
  expect(nearest).toBeLessThan(8)
}, 240_000)

// R438 put the bell ten seconds before the train, and nobody in a pen heeded it: on 40 zoos 4 of the 18 large ones were still on their way as the train went by, two of them with their pens by the station (2026-12-29). With the
// bell it is 2: they lie 125 and 138 metres off.
test('one whose pen lies by the station sets out at the bell, and is at its fence as the train goes by', () => {
  // Its stretch beside the first climb, whatever that was by day, and it as far off its place as it walks while the bell rings.
  const by = { ...large, does: 'peers' as const, from: 24, to: 39 }, its = { ...level, own: { ...level.own!, coasters: [{ ...c, of: { ...c.of, answers: c.of.answers.map((a) => (a === large ? by : a)) } }] } }
  const h = level.rooms!.flatMap((r) => r.pens).find((x) => x.pen === large.pen)!, box = penGround(level, h), mid = onRails(c, (by.from + by.to) / 2), inside = (at: Vec2, off: number): Vec2 => ({ x: Math.max(box.min.x + off, Math.min(box.max.x - off, at.x)), z: Math.max(box.min.z + off, Math.min(box.max.z - off, at.z)) })
  const it_ = night.breach.actors.find((a) => a.pen === large.pen)!, fence = inside(mid, 4), middle = { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2 }, long = distance(fence, middle), far = Math.min(long, speedOf(it_.kind) * SEAT_NIGHT.rings * 0.9)
  const from = openNear(level, 'big', on(add(fence, scale({ x: middle.x - fence.x, z: middle.z - fence.z }, far / long))), 8)!
  const stands = (b: BreachState): BreachState => ({ ...alone(b), actors: alone(b).actors.map((a) => { if (a.id !== it_.id) return a; const { prowl: _p, ...rest } = a; return { ...rest, at: { x: from.x, z: from.z }, feet: from.y } }) })
  const start = atBrake(stands)
  let p: Played = letOff({ ...start, act: { ...start.act, level: its } })
  while (front(p) < by.from) p = tick(p, IDLE_INPUT)
  expect(distance(from, fence), 'it had a way to go').toBeGreaterThan(18)
  expect(distance(p.act.breach.actors[it_.id]!.at, fence), 'metres from its place').toBeLessThan(6)
}, 240_000)

test('the night\'s big one, if its pen answered, goes to where it stood by day and roars at the train', () => {
  const his: BreachAct = { ...night, level: { ...level, bigOne: { ...level.bigOne!, pen: answer.pen } } }, start = atBrake(alone).act.breach
  // Put down well off it, on ground it can walk from.
  const from = bigBeside(his.level, c, answer)!
  let p = letOff({ act: { ...his, breach: { ...start, phase: 'crossing', headline: { ...start.headline, phase: 'called', at: from, feet: from.y, goal: from, unseenFor: 0, hunt: { leg: 'about', since: start.tick, sensors: 0, crossed: 0 } } } }, events: [], ended: null })
  const legs = new Set<string>()
  while (train(p).phase === 'runs') { p = tick(p, IDLE_INPUT); legs.add(p.act.breach.headline.hunt?.leg ?? '') }
  expect(legs).toContain('train')
  expect(eventsOf(p, 'bigOneCalls')).toHaveLength(1)
  // The train gone, it is about again.
  expect(p.act.breach.headline.hunt?.leg).not.toBe('train')

  // With one room left and his way to it crossed, it goes to stand before him there (R335), train or no train.
  const one = { ...start, phase: 'crossing' as const, relaysOn: start.relaysOn.map((_, k) => k > 0), coasters: [{ phase: 'runs' as const, since: start.tick, first: 0, runs: 1 }], player: { ...start.player, at: openingPoint(level, { u: 0, v: -4 }), feet: 0 }, headline: { ...start.headline, phase: 'called' as const, at: from, feet: from.y, goal: from, unseenFor: 0, hunt: { leg: 'train' as const, since: start.tick, sensors: 2, crossed: 2 } } }
  // Straight from the train. In a night his way out is worked out by then (bigOneNight.ts warmWays, from the last room but one on); here only from now on, which takes two to four seconds: after three of them it was red on zoos 176 and 257 (2026-12-30).
  let q: Played = { act: { ...his, breach: one }, events: [], ended: null }
  while (q.act.breach.headline.hunt?.leg === 'train' && train(q).phase === 'runs') q = tick(q, IDLE_INPUT)
  expect([train(q).phase, q.act.breach.headline.hunt?.leg]).toEqual(['runs', 'cuts'])
}, 240_000)

test('up on the climb he is seen from much farther, and sees and hears farther; on its platform not', () => {
  const at = (place: { readonly x: number; readonly z: number }, feet: number): PlayerState => ({ ...night.breach.player, at: { x: place.x, z: place.z }, feet, inside: null, stance: 'walk' })
  const high = at(c.top.at, c.top.at.y), deck = at(before, s.deck)
  const eye = { ...night.breach.actors.find((a) => a.kind === 'velociraptor')!, at: add(c.top.at, { x: 44, z: 0 }), facing: Math.PI / 2 }
  const { prowl: _p, feet: _f, ...raptor } = eye, reach = reachOf(high, false, true, false)
  expect(reach).toBeLessThan(44)
  const sees = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => { const a = (k * Math.PI) / 4, from = add(c.top.at, { x: Math.sin(a) * 44, z: Math.cos(a) * 44 }); return eyesOn(level, { ...raptor, at: from, facing: yawTo(from, c.top.at) }, high, reach) !== null })
  expect(sees).toBe(true)
  // All of it from ON_HIGH.to metres up; a lower crest has nearly all.
  expect(hearsFar(level, high)).toBeGreaterThan(1 + (ON_HIGH.hears - 1) * 0.8)
  expect(hearsFar(level, deck)).toBeLessThan(1.1)
  expect(seesOver(level, { player: high })).toBeGreaterThan(2)
  expect(seesOver(level, { player: deck })).toBeLessThan(1.1)
})

test('a train that goes by drowns his steps, though no shot; and the lamp over its brake shows him', () => {
  const by = onRails(c, 40), trains = [{ coaster: 0, at: by, way: by.way, speed: 8, m: 40, moves: true, since: night.breach.tick, runs: 1, stair: s.stair.foot }]
  const made = [{ kind: 'run' as const, at: by, metres: 23 }, { kind: 'shot' as const, at: by, metres: 48 }]
  const heard = (rumbles: Parameters<typeof drowned>[1], at: Vec2): number[] => drowned(made, rumbles, at).map((x) => x.metres)
  expect(heard(trains, by)[0]).toBeLessThan(9)
  expect(heard(trains, by)[1]).toBe(48)
  expect(heard(trains, add(by, { x: 60, z: 0 }))).toEqual([23, 48])
  expect(heard([{ ...trains[0]!, moves: false }], by)).toEqual([23, 48])
  expect(inBrakeLight(level, { at: before, feet: s.deck })).toBe(true)
  expect(inBrakeLight(level, { at: before, feet: 0 })).toBe(false)
  expect(inBrakeLight(level, { at: c.top.at, feet: c.top.at.y })).toBe(false)
})

test('kept aboard and laid again it goes on as if it had not been; lost and begun again it stands', () => {
  const p = goes(letOff(atBrake()), 10 * TICK_HZ), back = openNight(encodeNight(p.act, 0), night)!
  const later = (act: BreachAct): BreachState => goes({ act, events: [], ended: null }, 10 * TICK_HZ).act.breach
  const [a, b] = [later(p.act), later(back)]
  expect(JSON.stringify([b.coasters, b.prowl, b.actors])).toBe(JSON.stringify([a.coasters, a.prowl, a.actors]))
  expect(atTheDoorAgain(p.act.breach, level).coasters).toEqual([{ phase: 'stands', since: p.act.breach.tick, first: 0, runs: 1 }])
  // One kept before his coaster stood at night has it from then on; and on ground laid anew it stands again.
  const { coasters: _c, ...before } = p.act.breach
  expect(openNight(encodeNight({ ...p.act, breach: before as BreachState }, 0), night)!.breach.coasters).toEqual(night.breach.coasters)
  expect(openNight(encodeNight({ ...p.act, ground: 'another' }, 0), night)!.breach.coasters).toEqual(night.breach.coasters)
}, 240_000)

test('no room of the night is dug under its feet, and no tree of the land grows into its rails', () => {
  for (const r of level.rooms!) for (const h of r.pens) for (const q of c.bents) for (const f of q.feet) expect(distance(h.gate.inside, f)).toBeGreaterThan(2)
  const trees = level.land!.stands.filter((x) => x.kind === 'tree')
  for (const p of c.path) if (p.y < COASTER_STANDS.treesTo) for (const t of trees) expect(distance(p, t.at)).toBeGreaterThan(5)
})

test('a park with no coaster has nothing of one in its night', () => {
  const bare = withOneNight(atTheDoor(nightOf(withoutRides(zoo), SEED as Seed).act))
  expect([bare.breach.coasters, bare.level.own?.coasters, bare.level.geometry.colliders.some((x) => x.id.startsWith('coaster:'))]).toEqual([undefined, undefined, false])
}, 60_000)

test('what waits for the train is on its round again in the end', () => {
  const p = goes(letOff(atBrake()), Math.round((roundSeconds(c) + 150) * TICK_HZ))
  expect(p.act.breach.prowl!.filter((m) => m.runs !== undefined)).toEqual([])
  expect(p.act.breach.prowl!.every((m) => roundOf(level, m.pack) !== null)).toBe(true)
}, 240_000)

// Found over 24 zoos: a signpost or a viewing deck's leg stopped him in the air nine and fourteen metres over it, and no raptor came up a stair that crosses a pen's wall.
test.each([[10, 'optimiser', 14], [8, 'follower', 16]] as const)('zoo %i: he goes up over what stands on the ground below, and what hunts him comes up after him, over a pen too', (seed, who, days) => {
  const laid = withOneNight(atTheDoor(nightOf(playRunning(seed, who, { days, leaves: true, lines: 'good', coasters: 'good' }).run.park, seed as Seed).act)), { level: l } = laid
  const his = l.own!.coasters![0]!, foot = { ...his.station.stair.foot, y: groundAt(l, his.station.stair.foot) }, head = his.top.at
  for (const gait of [PERSON, HUNTER('velociraptor')]) expect(wayBetween(l, gait, foot, head, 60_000)?.there).toBe(true)
  // In play: a pair on the stair that is sure of him farther up it growls, and has him.
  const n = his.walk.at.length - 1, [from, to] = [his.walk.at[Math.round(n * 0.3)]!, his.walk.at[Math.round(n * 0.55)]!], pack = l.prowl!.rounds.find((r) => r.pen === undefined)!.pack, { breach } = laid
  const actors = breach.actors.map((a, k): Actor => { if (a.pack === null) return a; if (a.pack !== pack) return { ...a, mode: 'dead' }; const { prowl: _p, ...rest } = a; return { ...rest, at: { x: from.x + (k % 2) * 0.3, z: from.z }, feet: from.y } })
  const prowl = breach.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'coming' as const, sure: 1, hadYou: breach.tick, at: { x: to.x, z: to.z } } : m))
  // Whichever way he looks, his back to them first: they stood ten metres below him for good, for on a stair there is no way round into his view (home/months, 2026-12-28; on 6 of 90 places of 18 zoos).
  for (const turned of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const p = goes({ act: { ...laid, breach: { ...breach, phase: 'crossing', opening: null, doorSince: null, actors, prowl, player: { ...breach.player, at: { x: to.x, z: to.z }, feet: to.y, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)) + turned, pitch: 0, inside: null } } }, events: [], ended: null }, 14 * TICK_HZ)
    // Once or twice: seen from the side they may growl again before they come (zoo 10 in months; the coordinator, 2026-12-28).
    expect(p.events.filter((e) => e.kind === 'tell' || e.kind === 'hurt').map((e) => e.kind).join(' ')).toMatch(/^tell (tell )?hurt/)
  }
}, 240_000)
