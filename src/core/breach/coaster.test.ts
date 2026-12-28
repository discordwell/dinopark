/** His coaster at night (R326), in a scripted builder's zoo whose raptor and dilophosaurus ran beside its train by day. */
import { expect, test } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { PackId, Seed } from '../../contract/ids.ts'
import { COASTER_RUNS, COASTER_STANDS, ON_HIGH } from '../data/ownNight.ts'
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
import { headed } from '../testing/ownZoo.ts'
import { seesOver } from '../view/trainView.ts'
import { eyesOn, reachOf } from './animals/prowl.ts'
import { pensOfPacks } from './animals/alongside.ts'
import { roundOf } from './animals/prowlRounds.ts'
import { onRails } from './coasters.ts'
import { bigComesTo } from './animals/bigWay.ts'
import { wayOutWhole } from './animals/bigOneNight.ts'
import { atTheDoorAgain } from './hits.ts'
import { withOneNight } from './oneNight.ts'
import { openingPoint } from './opening.ts'
import { penGround } from './roomPlace.ts'
import { drowned, hearsFar, inBrakeLight, roundSeconds, trainFronts } from './train.ts'
import { usableOf } from './usable.ts'
import { sentTo } from './wayThrough.ts'

const zoo = headed(playRunning(14, 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good' }).run.park)
const night = withOneNight(atTheDoor(nightOf(zoo, 14 as Seed).act))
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
    const gates = l.rooms!.flatMap((r) => r.hatches.filter((h) => h.fence === 'whole').map((h) => [on(h.gate.outside), on(h.gate.inside)] as const)), nodes = reached(l, { ...PERSON, drops: true }, on(openingPoint(l, { u: 0, v: -4 })), gates)
    return sentTo(l).map((g) => isReached(l, nodes, on(g.at), g.within))
  })
  expect(seen[0]).toEqual(seen[1])
  expect(c.bents.length).toBeGreaterThan(c.of.posts.length)
  // Under the rails there is room for whoever walks there, wherever they run.
  for (let m = 0; m < c.long; m += 2) { const p = onRails(c, m); expect(p.y - groundAt(level, p)).toBeGreaterThan(2.6) }
}, 120_000)

test('no stretch of its rails hangs in the sky: over the height of a man\'s reach something is always seen to hold them', () => {
  const near = c.of.look === 'timber' ? 17 : 46, P = COASTER_STANDS.platform.half, S = 3
  for (let m = 0; m < c.long; m += 2) {
    const p = onRails(c, m), high = p.y - groundAt(level, p)
    if (high < 4 || m < P + 1 || m > c.long - P - 1 || (level.own!.glass ?? []).some((g) => g.ribs.some((r) => distance(r.at, p) < S))) continue
    const held = c.bents.some((q) => Math.min(Math.abs(q.m - m), c.long - Math.abs(q.m - m)) <= near) || c.girders.some((g) => m >= g.from - 0.1 && m <= g.to + 0.1)
    if (!held) throw new Error(`nothing holds the rails at ${m} m, ${high.toFixed(1)} m up, over ${p.x.toFixed(0)},${p.z.toFixed(0)}`)
  }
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

/** A free pair of hunters of a pen that answered the train by day, and one of a pen that did not. */
const answered = new Set(c.of.answers.map((a) => a.pen)), free = level.prowl!.rounds.filter((r) => r.pen === undefined && r.habit === 'rounds').map((r) => r.pack)
const ran = free.find((k) => answered.has(pensOfPacks(level).get(k)!))!, other = free.find((k) => pensOfPacks(level).get(k) !== null && !answered.has(pensOfPacks(level).get(k)!))!
const mind = (p: Played, pack: PackId) => p.act.breach.prowl!.find((m) => m.pack === pack)!
const gap = (p: Played, pack: PackId): number => { const at = onRails(c, front(p)); return Math.min(...p.act.breach.actors.filter((a) => a.pack === pack && a.mode !== 'dead').map((a) => distance(a.at, at))) }

test('who ran beside it by day runs beside it by night, and waits by its stair when it is home', () => {
  const answer = c.of.answers.find((a) => a.pen === pensOfPacks(level).get(ran))!, there = onRails(c, answer.from)
  let p = letOff(atBrake(only(new Map([[ran, on(there)]]))))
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
  let p = letOff(atBrake(there)), looked = false, last: Vec2 | null = null
  p = { ...p, act: { ...p.act, breach: there(p.act.breach) } }
  while (train(p).phase === 'runs') { p = tick(p, IDLE_INPUT); const r = mind(p, other).runs; if (r !== undefined) { expect(r.ran).toBeUndefined(); looked = true; last = r.train } }
  expect(looked).toBe(true)
  const { visits } = mind(p, other)
  expect(visits === undefined ? null : distance(visits.at, last!)).toBeLessThan(12)
}, 240_000)

test('a pair that is sure of him is not drawn off by it', () => {
  const start = atBrake(only(new Map([[ran, on(onRails(c, 40))]]))), hunts = { ...start.act.breach, prowl: start.act.breach.prowl!.map((m) => (m.pack === ran ? { ...m, knows: 'coming' as const, sure: 1, hadYou: start.act.breach.tick } : m)), coasters: [{ phase: 'runs' as const, since: start.act.breach.tick, first: 0, runs: 1 }] }
  expect(mind(tick({ ...start, act: { ...start.act, breach: hunts } }, IDLE_INPUT), ran).knows).toBe('coming')
})

test('a large animal of a pen that answered comes to its fence for the train', () => {
  const large = c.of.answers.find((a) => level.rooms!.some((r) => r.hatches.some((h) => h.pen === a.pen && h.keeps !== undefined && h.keeps.pack === null)))!, h = level.rooms!.flatMap((r) => r.hatches).find((x) => x.pen === large.pen)!
  let p = letOff(atBrake(alone)), nearest = Infinity
  const mid = onRails(c, (large.from + large.to) / 2), box = penGround(level, h), off = (at: Vec2): number => distance(at, { x: Math.max(box.min.x, Math.min(box.max.x, mid.x)), z: Math.max(box.min.z, Math.min(box.max.z, mid.z)) })
  while (train(p).phase === 'runs') { p = tick(p, IDLE_INPUT); nearest = Math.min(nearest, off(p.act.breach.actors.find((a) => a.pen === large.pen)!.at)) }
  expect(nearest).toBeLessThan(8)
}, 240_000)

test('the night\'s big one, if its pen answered, goes to where it stood by day and roars at the train', () => {
  const answer = c.of.answers.find((a) => a.pen === pensOfPacks(level).get(ran))!, his: BreachAct = { ...night, level: { ...level, bigOne: { ...level.bigOne!, pen: answer.pen } } }
  const mid = onRails(c, (answer.from + answer.to) / 2), start = atBrake(alone).act.breach
  // Put down well off it, on ground it can walk from.
  wayOutWhole(his.level)
  const from = [45, -45, 60, -60].map((off) => bigComesTo(his.level, add(mid, { x: -mid.way.z * off, z: mid.way.x * off }))).find((q) => q !== null)!
  let p = letOff({ act: { ...his, breach: { ...start, phase: 'crossing', headline: { ...start.headline, phase: 'called', at: from, feet: from.y, goal: from, unseenFor: 0, hunt: { leg: 'about', since: start.tick, sensors: 0, crossed: 0 } } } }, events: [], ended: null })
  const legs = new Set<string>()
  while (train(p).phase === 'runs') { p = tick(p, IDLE_INPUT); legs.add(p.act.breach.headline.hunt?.leg ?? '') }
  expect(legs).toContain('train')
  expect(eventsOf(p, 'bigOneCalls')).toHaveLength(1)
  // The train gone, it is about again.
  expect(p.act.breach.headline.hunt?.leg).not.toBe('train')

  // With one room left and his way to it crossed, it goes to stand before him there (R335), train or no train.
  const one = { ...start, phase: 'crossing' as const, relaysOn: start.relaysOn.map((_, k) => k > 0), coasters: [{ phase: 'runs' as const, since: start.tick, first: 0, runs: 1 }], player: { ...start.player, at: openingPoint(level, { u: 0, v: -4 }), feet: 0 }, headline: { ...start.headline, phase: 'called' as const, at: from, feet: from.y, goal: from, unseenFor: 0, hunt: { leg: 'train' as const, since: start.tick, sensors: 2, crossed: 2 } } }
  const q = goes({ act: { ...his, breach: one }, events: [], ended: null }, 3 * TICK_HZ)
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
  expect(hearsFar(level, high)).toBe(ON_HIGH.hears)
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
  for (const r of level.rooms!) for (const h of r.hatches) for (const q of c.bents) for (const f of q.feet) expect(distance(h.at, f)).toBeGreaterThan(2)
  const trees = level.land!.stands.filter((x) => x.kind === 'tree')
  for (const p of c.path) if (p.y < COASTER_STANDS.treesTo) for (const t of trees) expect(distance(p, t.at)).toBeGreaterThan(5)
})

test('a park with no coaster has nothing of one in its night', () => {
  const bare = withOneNight(atTheDoor(nightOf(withoutRides(zoo), 14 as Seed).act))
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
  // Whichever way he looks, his back to them first: they stood ten metres below him for good, for on a stair there is no way round into his view (home/months, 2026-12-28; on 7 of 90 places of 18 zoos).
  for (const turned of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const p = goes({ act: { ...laid, breach: { ...breach, phase: 'crossing', opening: null, doorSince: null, actors, prowl, player: { ...breach.player, at: { x: to.x, z: to.z }, feet: to.y, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)) + turned, pitch: 0, inside: null } } }, events: [], ended: null }, 14 * TICK_HZ)
    expect(p.events.filter((e) => e.kind === 'tell' || e.kind === 'hurt').map((e) => e.kind).slice(0, 2)).toEqual(['tell', 'hurt'])
  }
}, 240_000)
