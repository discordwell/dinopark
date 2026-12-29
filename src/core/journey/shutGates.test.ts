/**
 * R381 (playtest day-3, 249): an area of his that the night does not go through has its entrance by the road where his map has it, shut; and the animal of his there comes to its fence to him, once, and does nothing.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { Goal, Journey, RoadSpec, ShutArea } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { inItsPeace, metOnRoad, offFence } from '../breach/dear.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { areaOf } from '../areas/state.ts'
import { DEAR, SHUT_GATE } from '../data/dear.ts'
import { LAND } from '../data/land.ts'
import { goesBy, wayBetween, waysFor } from './place.ts'
import { offLine, pointAlong, yawAlong } from './roadLine.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { isReached, openNear, PERSON, reached } from '../ground/ways.ts'
import { armsOnIsle, placeOnIsle } from '../paper/onIsle.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import { roadFrom, startJourney } from './areas.ts'
import { roadNight } from './road.ts'
import { behindGate, byGate, inGateFrame, offItsPlace } from './shutGates.ts'

const from = oneNight('compact')
const BRAMBLE = { species: 'triceratops', name: 'Bramble', coat: 'plum', genes: { size: ['big', 'big'], marking: ['stripes', 'stripes'] } } as const
const specOf = (seed: number, of: Goal, to: readonly Goal[], shut: RoadSpec['shut']): RoadSpec => ({ seed: seed * 16 + 2, zones: ZONES, from: of as RoadSpec['from'], to, late: 1, bad: to.map(() => 1), hunters: ['velociraptor', 'dilophosaurus'], wild: 'stegosaurus', strays: [], ...(shut === undefined ? {} : { shut }) })
const ROADS: readonly (readonly [Goal, readonly Goal[], readonly RoadSpec['from'][]])[] = [[AT.hatchery, [AT.stables, AT.safari], [AT.aviary]], ['landing', [AT.woods, 'town'], [AT.stables, AT.aviary]], [AT.townroad, ['landing'], [AT.aviary]]]

describe('the entrances of his areas that are shut tonight', () => {
  it.each([1, 2, 3, 4])('%i: each stands where his map has it, shut, with nobody behind its fence, and there is no way in', (seed) => {
    for (const [of, to, areas] of ROADS) {
      const act = roadNight(specOf(seed, of, to, areas.map((area) => ({ area, dear: BRAMBLE }))), from), { level } = act, road = level.road!, gates = road.shut!
      const isle = waysFor(road.spec), arms = armsOnIsle(road.lines, road.fork, to.map((t) => wayBetween(road.spec, t)), road.prints), keys = breachScenery(level, act.park).entities.map((e) => e.key)
      expect(new Set(gates.map((g) => g.area)), `${of} to ${to.join()}`).toEqual(new Set(areas))
      const start = add(road.ends[0]!.at, scale(forward(road.ends[0]!.yaw), 5)), you = reached(level, PERSON, openNear(level, 'person', { ...start, y: groundAt(level, start) }, 3)!)
      gates.forEach((g, i) => {
        const by = add(g.at, scale(forward(g.yaw), g.off - 2)), halt = isle.halt(g.area)
        // On the printed sheet a road is some five times as long as out here: this is under forty metres of his walk.
        expect(distance(placeOnIsle(arms, by).at, halt), `${g.area}: metres of the map from its halt`).toBeLessThan(330)
        expect(isReached(level, you, { ...by, y: groundAt(level, by) }, 2), 'one walks up to it').toBe(true)
        for (const [x, z] of [[0, -8], [-15, -8], [15, -12], [0, -16]] as const) { const p = byGate(g, x, z); expect(isReached(level, you, { ...p, y: groundAt(level, p) }, 1.5), 'and not in').toBe(false) }
        expect([...act.breach.actors.filter((a) => a.mode !== 'dead').map((a) => a.at), act.breach.headline.at, ...level.prowl!.rounds.flatMap((r) => r.ring)].filter((p) => behindGate(g, p, -2.5))).toEqual([])
        expect(keys).toContain(`road:shut:${i}`)
        expect(road.posts.filter((p) => p.shut === i)).toHaveLength(1)
      })
      expect(breachScenery(level, act.park).gateNames!.filter((n) => n.dark === true && n.ribs !== true), 'its own dead letters over each').toHaveLength(gates.length)
    }
  }, 240_000)

  it('a road that has none is the road it was', () => {
    const bare = (act: BreachAct): object => ({ ...act.level, road: { ...act.level.road!, spec: null } })
    for (const [of, to] of ROADS) expect(bare(roadNight(specOf(3, of, to, []), from))).toEqual(bare(roadNight(specOf(3, of, to, undefined), from)))
  }, 120_000)
})

/** On that road he stands so far before the fence of its one shut gate, to the side of its leaves; every hunter far off. */
function before(metres: number, hunters = false): { act: BreachAct; at: (m: number) => Vec2 } {
  const act = roadNight(specOf(1, AT.hatchery, [AT.stables, AT.safari], [{ area: AT.aviary, dear: BRAMBLE }]), from), g = act.level.road!.shut![0]!, at = (m: number): Vec2 => byGate(g, 17, m), b = act.breach
  return { at, act: { ...act, breach: { ...b, tick: 4000 as Tick, opening: null, armed: true, actors: hunters ? b.actors : b.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' }, player: stood(b.player, act, at(metres), g.yaw) } } }
}
const stood = (p: BreachAct['breach']['player'], act: BreachAct, at: Vec2, yaw: number): BreachAct['breach']['player'] => ({ ...p, at, yaw: yaw + Math.PI, pitch: 0, inside: null, underground: null, feet: groundAt(act.level, at) })
function run(act: BreachAct, seconds: number, input: Partial<FirstPersonInput> = {}, each: (a: BreachAct) => void = () => {}): BreachAct {
  let now = act
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const next = advanceBreach(now, { ...IDLE_INPUT, ...input })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the road')
    now = next.state
    each(now)
  }
  return now
}

describe('the one of his behind it', () => {
  it('calls once as he comes near, comes to the fence, stands before him in its own coat, and goes when he goes: once in the night', () => {
    const { act, at } = before(34), g = act.level.road!.shut![0]!, calls = new Set<string>(), heard = (a: BreachAct): void => breachView(a, []).opening?.moments.concat([]).forEach((m) => { if (m.key.startsWith('dear:0:calls')) calls.add(m.key) })
    const far = run(act, 4)
    expect(far.breach.dears![0]).toMatchObject({ does: 'waits' })
    expect(far.breach.dears![0]!.called).toBeDefined()
    const near = run({ ...far, breach: { ...far.breach, player: stood(far.breach.player, far, at(3), g.yaw) } }, 25, {}, heard), d = near.breach.dears![0]!
    expect(d.does).toBe('stands')
    // Its head is at the fence, whatever its length, and it looks at him.
    expect(distance(d.at, near.breach.player.at)).toBeLessThan(10)
    const view = breachView(near, []), it_ = view.entities.find((e) => e.key === 'dear:0')!
    expect([it_.asset, view.coats!['dear:0'], it_.traits !== undefined, it_.clip]).toEqual(['animal.triceratops', 'plum', true, 'idle'])
    expect(inItsPeace(near.level, near.breach)).toBe(true)
    const left = run({ ...near, breach: { ...near.breach, player: stood(near.breach.player, near, at(DEAR.leaves + 4), g.yaw) } }, 30)
    expect(left.breach.dears![0]!.does).toBe('gone')
    expect(breachView(left, []).entities.some((e) => e.key === 'dear:0')).toBe(false)
    const again = run({ ...left, breach: { ...left.breach, player: stood(left.breach.player, left, at(3), g.yaw) } }, 20)
    expect(again.breach.dears![0]!.does).toBe('gone')
    expect(metOnRoad(again.level, again.breach)).toEqual([AT.aviary])
  }, 120_000)

  it('runs from a shot; and while it stands there no hunter sees him', () => {
    const quiet = run(before(3).act, 25)
    expect(quiet.breach.dears![0]!.does).toBe('stands')
    expect(run(run(quiet, 0.1, { fire: true }), 0.6).breach.dears![0]!.does).toBe('runs')
    const { act } = before(3, true), calm: BreachAct = { ...act, breach: { ...act.breach, dears: quiet.breach.dears! } }
    // A raptor some eight metres from him along the front of the gate, where nothing stands between them, looking his way, with it at the fence and without.
    const pack = calm.breach.prowl![0]!.pack, sureFrom = (by: Vec2, from_: BreachAct): number => {
      const with_: BreachAct = { ...from_, breach: { ...from_.breach, actors: from_.breach.actors.map((a) => (a.pack === pack ? { ...a, mode: 'prowl' as const, at: by, facing: Math.atan2(from_.breach.player.at.x - by.x, from_.breach.player.at.z - by.z) } : a)) } }
      let most = 0
      run(with_, 1, {}, (a) => { const m = a.breach.prowl!.find((x) => x.pack === pack)!; most = Math.max(most, m.sure) })
      return most
    }
    const alone: BreachAct = { ...calm, breach: { ...calm.breach, dears: calm.breach.dears!.map((d) => ({ ...d, does: 'gone' as const })) } }
    const by = [[9, 2.6], [10, 4], [12, 6], [17, 11], [22, 8], [24, 4]].map(([x, z]) => byGate(act.level.road!.shut![0]!, x!, z!)).find((p) => sureFrom(p, alone) > 0.05)
    expect(by, 'a place from which it sees him, with nobody at the fence').toBeDefined()
    expect(sureFrom(by!, calm)).toBe(0)
  }, 120_000)
})

/** A road that goes past a zone he has seen to, and he on it, so far before the gate along the road; `hunter`: one stands there, in the gate's frame, that knows nothing of him. */
function goesPast(before_: number, hunter?: readonly [x: number, z: number], who: Pick<ShutArea, 'dear' | 'small'> = { dear: BRAMBLE }): BreachAct {
  const act = roadNight(specOf(1, AT.townroad, ['landing'], [{ area: AT.aviary, near: true, ...who }]), from), g = act.level.road!.shut![0]!, b = act.breach, p = pointAlong(act.level.road!.lines[g.arm]!, g.along - before_), one = b.actors.find((a) => a.pack !== null)!
  const player = { ...stood(b.player, act, p.at, 0), yaw: yawAlong(p.along) }
  return { ...act, breach: { ...b, tick: 4000 as Tick, opening: null, armed: true, prowl: undefined as never, actors: b.actors.map((a) => (hunter !== undefined && a.id === one.id ? { ...a, at: byGate(g, ...hunter) } : { ...a, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' }, player } }
}
/** He walks on along the road's middle for so long, and does not stop. */
function along(act: BreachAct, seconds: number, each: (a: BreachAct) => void = () => {}): BreachAct {
  const road = act.level.road!, line = road.lines[road.shut![0]!.arm]!
  let now = act
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const you = now.breach.player.at, to = pointAlong(line, offLine(line, you).along + 4).at
    now = run({ ...now, breach: { ...now.breach, player: { ...now.breach.player, yaw: yawAlong({ x: to.x - you.x, z: to.z - you.z }) } } }, 1 / TICK_HZ, { moveZ: 1 })
    each(now)
  }
  return now
}

describe('the entrance of a zone he has seen to', () => {
  // 689: with several to one road one stood 431 m of the map off; and by the road from the hatchery the cliffs' stood 206 off, for on most of these grounds it has no place nearer.
  it.each([1, 2, 3, 4])('%i: one on a road at the most, close by where his map has it, or none', (seed) => {
    for (const [of, to, areas] of ROADS) {
      const { spec, lines, fork, prints, shut = [] } = roadNight(specOf(seed, of, to, [...areas, ...areas].map((area) => ({ area, near: true as const }))), from).level.road!, arms = armsOnIsle(lines, fork, to.map((t) => wayBetween(spec, t)), prints)
      if (of === AT.hatchery) expect(shut.length).toBeLessThanOrEqual(1)
      else expect(shut, `${of} to ${to.join()}`).toHaveLength(1)
      for (const g of shut) expect(offItsPlace(arms, goesBy(spec, g.area).find((o) => o.arm === g.arm)!, g)).toBeLessThanOrEqual(SHUT_GATE.near.at(-1)![1])
    }
  }, 240_000)

  it('it is at its fence before he is, goes the length of it beside him who only walks by, past the gate too, and looks after him; without a call and without a word', () => {
    const start = goesPast(60), g = start.level.road!.shut![0]!, x = (p: Vec2): number => inGateFrame(g, p).x * -g.from, heard = new Set<string>(), beside: number[] = []
    let first: number | undefined
    const by = along(start, 40, (a) => {
      const d = a.breach.dears?.[0], you = a.breach.player.at
      if (d === undefined) return
      if (d.does === 'stands') first ??= x(you)
      if (Math.abs(x(you)) < 16) beside.push(Math.abs(x(d.at) - x(you)))
      breachView(a, []).opening?.moments.forEach((m) => { if (m.key.startsWith('dear:0:')) heard.add(m.key.split(':')[2]!) })
    }), d = by.breach.dears![0]!
    expect(first, 'it stands there while he is still short of its ground').toBeLessThan(-23)
    expect(Math.max(...beside), 'metres of the fence between them as he goes by').toBeLessThan(7)
    expect([d.does, d.called, x(d.at) > 12]).toEqual(['stands', undefined, true])
    expect(metOnRoad(by.level, by.breach)).toEqual([AT.aviary])
    expect([...heard].filter((k) => k !== 'breath')).toEqual([])
  }, 120_000)

  // The coordinator, 2026-12-28, of a gallimimus sixteen metres off in the dark: "I cannot find [it] in either picture without knowing where it is".
  it('a small one is by a lamp of its entrance as he comes abreast of that, the lamp between them and not on the road; and they stand there when nobody comes too', () => {
    const wren = { species: 'gallimimus', name: 'Wren' } as const, start = goesPast(60, undefined, { dear: wren, small: true }), { level } = start, g = level.road!.shut![0]!, line = level.road!.lines[g.arm]!
    const lamps = level.land!.lamps.filter((l) => l.wide === true), x = (p: Vec2): number => inGateFrame(g, p).x * -g.from, off: number[] = [], passed = new Set<number>()
    expect(lamps.length).toBeGreaterThan(0)
    for (const l of lamps) expect(offLine(line, l.at).d).toBeGreaterThan(LAND.lamp.metres - 0.5)
    along(start, 40, (a) => {
      const d = a.breach.dears?.[0], you = a.breach.player.at
      lamps.forEach((l, i) => { if (d !== undefined && !passed.has(i) && x(you) >= x(l.at) - 1) { passed.add(i); off.push(distance(d.at, l.at)); expect(inGateFrame(g, l.at).z).toBeGreaterThan(inGateFrame(g, d.at).z) } })
    })
    expect(off).toHaveLength(lamps.length)
    expect(Math.max(...off), 'metres from the lamp').toBeLessThan(4.5)
    expect(goesPast(60, undefined, { small: true }).level.land!.lamps.filter((l) => l.wide === true)).toEqual(lamps)
  }, 120_000)

  // Filmed on 2026-12-29: twenty-four metres of diplodocus came about in half a second, and were at their full pace from one picture to the next.
  it.each([['diplodocus', 30], ['triceratops', 80], ['gallimimus', 130]] as const)('a %s neither leaps nor spins: it gathers pace, and turns no faster than %i degrees a second', (species, most) => {
    let was: { at: Vec2; facing: number; pace: number } | undefined
    const jerks: number[] = [], turns: number[] = [], start = goesPast(60, undefined, { dear: { species, name: 'Bramble' }, ...(species === 'gallimimus' ? { small: true as const } : {}) })
    along(start, 45, (a) => {
      const d = a.breach.dears?.[0]
      if (d === undefined) return
      const pace = was === undefined ? 0 : distance(d.at, was.at) * TICK_HZ
      if (was !== undefined) { jerks.push(Math.abs(pace - was.pace)); turns.push((Math.abs(Math.atan2(Math.sin(d.facing - was.facing), Math.cos(d.facing - was.facing))) * TICK_HZ * 180) / Math.PI) }
      was = { at: d.at, facing: d.facing, pace }
    })
    expect(Math.max(...turns)).toBeGreaterThan(5)
    expect(Math.max(...turns)).toBeLessThan(most)
    // It stands still from no more than a slow step.
    expect(Math.max(...jerks), 'metres a second from one tick to the next').toBeLessThan(0.9)
  }, 120_000)

  // R213: by night the low rail that stands whole is the site's edge, and nobody gets over that; the one he walks through lies torn between its posts.
  it('its low rail stands whole and stops him as the same rail does at the edge of the site, wherever he walks at it and at a run', () => {
    const act = goesPast(30, undefined, { small: true }), g = act.level.road!.shut![0]!, rails = breachScenery(act.level, act.park).entities.filter((e) => e.key.startsWith('road:shut:0:fence:'))
    expect(rails.map((e) => [e.asset, e.variant])).toEqual(rails.map(() => ['fence.light', undefined]))
    for (const [x, z] of [[g.from * 36, 4], [g.from * 24, 4], [g.from * 14, 4], [g.from * 18, 1.2], [g.from * 42, -8]] as const) for (const sprint of [false, true]) {
      const at = byGate(g, x, z), to = byGate(g, z < 0 ? g.from * 20 : x, -9), start = { ...act, breach: { ...act.breach, player: { ...stood(act.breach.player, act, at, 0), yaw: yawAlong({ x: to.x - at.x, z: to.z - at.z }) } } }
      expect(offFence(g, run(start, 9, { moveZ: 1, sprint }).breach.player.at), `from ${x.toFixed(0)}, ${z}`).toBeGreaterThan(0.2)
    }
  }, 240_000)

  it('stays away from a hunter that has not seen him, and leaves him as one comes near: nothing walks up to him unseen in its peace', () => {
    expect(along(goesPast(30, [5, 8]), 4).breach.dears?.[0]?.does ?? 'waits').toBe('waits')
    const quiet = along(goesPast(30), 12), g = quiet.level.road!.shut![0]!, near = goesPast(30, [-g.from * 20, 20])
    expect(quiet.breach.dears![0]!.does).toMatch(/comes|stands/)
    expect(run({ ...near, breach: { ...quiet.breach, actors: near.breach.actors } }, 0.2).breach.dears![0]!.does).toBe('runs')
  }, 120_000)
})

// With less money he has an aviary without a pen (2026-12-29): no animal lives there, the night never goes to it, and it may stand shut by any road. The test took it for a zone he was still to come to.
let twice = 0
describe.each([1, 0.8, 1.3])('on which road of the night, with %f times the money', (purse) => {
  const zoo = landingZoo(8), played = playIsle(8, { ...zoo, cashM: zoo.cashM * purse }, 'squares', 16, { breeds: 'none' }).isle, begun = startJourney(played)
  /** Whoever is behind the first of a road's entrances, which is the one that stands there where it has a good place. */
  const comes = (spec: RoadSpec): NonNullable<RoadSpec['shut']> => (spec.shut ?? []).slice(0, 1).filter((s) => s.dear !== undefined)
  /** The night's roads by one order of the zones; whoever is behind an entrance has come to him. */
  const roads = (j0: Journey, order: readonly RoadSpec['from'][]): readonly { readonly nth: number; readonly spec: RoadSpec }[] => {
    let met: Journey['met'] = []
    return order.map((_, i) => {
      const seen = order.slice(0, i + 1), spec = roadFrom(played, { ...j0, seen, done: seen, met })
      met = [...met!, ...comes(spec).map((s) => s.area)]
      return { nth: i + 1, spec }
    })
  }
  const orders = begun.areas.slice(1).map((_, k) => ['landing' as const, ...begun.areas.slice(1 + k), ...begun.areas.slice(1, 1 + k)])

  it('once, not on his first, behind a zone he has seen to and never the one he comes out of; none that hunts, and none that is dead or that he shot at', () => {
    let came = 0
    for (const order of orders) {
      const all = roads(begun, order), dears = all.flatMap(({ nth, spec }) => comes(spec).map((s) => ({ nth, s, spec })))
      for (const { nth, spec } of all) for (const s of spec.shut ?? []) { expect(s.near).toBe(true); expect(s.area).not.toBe(spec.from); if (begun.areas.includes(s.area)) expect(order.slice(0, nth)).toContain(s.area) }
      came += dears.length
      expect(dears.length).toBeLessThanOrEqual(1)
      for (const { nth, s, spec } of dears) {
        expect(nth).toBeGreaterThan(1)
        expect(['gallimimus', 'triceratops', 'stegosaurus', 'diplodocus']).toContain(s.dear!.species)
        // All of that zone are dead, or he shot at them: somebody else comes, or nobody.
        const pens = areaOf(played, s.area)!.site.pens.map((p) => p.id), seen = order.slice(0, nth)
        for (const left of [{ dead: pens.map((home) => ({ home, count: 1 })) }, { dead: [], struck: pens }]) expect(roadFrom(played, { ...begun, seen, done: seen, past: [{ area: s.area, broken: [], fallen: [], ...left }] }).shut!.some((q) => q.area === s.area && q.dear !== undefined), `${spec.from}`).toBe(false)
      }
    }
    expect(came, 'on most of the ways through them').toBeGreaterThan(orders.length / 2)
  }, 120_000)

  it('in a night of ten zones and more a second time, another one, not before half of it', () => {
    for (const order of orders) {
      const long = roads({ ...begun, areas: [...begun.areas, ...Array.from({ length: Math.max(0, DEAR.twice - begun.areas.length) }, () => begun.areas.at(-1)!)] }, order), came = long.flatMap(({ nth, spec }) => comes(spec).map((s) => ({ nth, area: s.area })))
      expect(came.length).toBeLessThanOrEqual(2)
      if (came.length < 2) continue
      twice++
      expect(came[1]!.area).not.toBe(came[0]!.area)
      expect(2 * came[1]!.nth).toBeGreaterThanOrEqual(DEAR.twice)
    }
    // With 0.8 he has too few zones whose animals can come (2026-12-29): on one of the three nights at the least there is a second.
    if (purse === 1.3) expect(twice).toBeGreaterThan(0)
  }, 120_000)

  it('and in a night kept from before this none of them', () => {
    const { seenTo: _, ...old } = begun
    for (const { spec } of roads(old, orders[0]!)) expect((spec.shut ?? []).filter((s) => begun.areas.includes(s.area))).toEqual([])
  }, 120_000)
})

// Of a night begun before 2026-12-28, which went through four areas at the most: since then every one with an animal in it is the night's.
it('it is the one he has done most for; and one that has come tonight stands on no later road', () => {
  const played = playIsle(8, landingZoo(8), 'squares', 16, { breeds: 'none' }).isle, { seenTo: _, ...all } = startJourney(played), j: Journey = { ...all, areas: all.areas.slice(0, 4), done: ['landing'] }, out = played.areas.filter((a) => !j.areas.includes(a.id) && a.site.pens.length > 0)
  expect(out.length).toBeGreaterThan(0)
  const id = out[0]!.id, loved = out[0]!.site.pens.at(-1)!
  const isle = { ...played, areas: played.areas.map((a) => (a.id !== id ? a : { ...a, site: { ...a.site, pens: a.site.pens.map((p) => (p.id === loved.id ? { ...p, name: 'Bramble', named: true as const, coat: 'plum' } : { ...p, named: undefined as never, coat: undefined as never, zoo: undefined as never, tower: undefined as never })) } })) }
  expect(roadFrom(isle, j).shut!.find((s) => s.area === id)!.dear).toMatchObject({ name: 'Bramble', coat: 'plum', species: loved.species })
  expect(roadFrom(isle, { ...j, met: [id] }).shut!.find((s) => s.area === id)).toEqual({ area: id })
  expect(offFence({ area: id, at: { x: 0, z: 0 }, yaw: 0, arm: 0, along: 0, off: 0, from: 1 }, { x: 0, z: -10 })).toBeCloseTo(11.18, 2)
}, 120_000)
