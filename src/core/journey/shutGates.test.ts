/**
 * R381 (playtest day-3, 249): an area of his that the night does not go through has its entrance by the road where his map has it, shut; and the animal of his there comes to its fence to him, once, and does nothing.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { Goal, Journey, RoadSpec } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { inItsPeace, metOnRoad, offFence } from '../breach/dear.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { DEAR } from '../data/dear.ts'
import { wayBetween, waysFor } from './place.ts'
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
import { behindGate, byGate } from './shutGates.ts'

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

// Of a night begun before 2026-12-28, which went through four areas at the most: since then every one with an animal in it is the night's.
it('it is the one he has done most for; and one that has come tonight stands on no later road', () => {
  const played = playIsle(8, landingZoo(8), 'squares', 16, { breeds: 'none' }).isle, all = startJourney(played), j: Journey = { ...all, areas: all.areas.slice(0, 4), done: ['landing'] }, out = played.areas.filter((a) => !j.areas.includes(a.id) && a.site.pens.length > 0)
  expect(out.length).toBeGreaterThan(0)
  const id = out[0]!.id, loved = out[0]!.site.pens.at(-1)!
  const isle = { ...played, areas: played.areas.map((a) => (a.id !== id ? a : { ...a, site: { ...a.site, pens: a.site.pens.map((p) => (p.id === loved.id ? { ...p, name: 'Bramble', named: true as const, coat: 'plum' } : { ...p, named: undefined as never, coat: undefined as never, zoo: undefined as never, tower: undefined as never })) } })) }
  expect(roadFrom(isle, j).shut!.find((s) => s.area === id)!.dear).toMatchObject({ name: 'Bramble', coat: 'plum', species: loved.species })
  expect(roadFrom(isle, { ...j, met: [id] }).shut!.find((s) => s.area === id)).toEqual({ area: id })
  expect(offFence({ area: id, at: { x: 0, z: 0 }, yaw: 0, arm: 0, along: 0, off: 0, from: 1 }, { x: 0, z: -10 })).toBeCloseTo(11.18, 2)
}, 120_000)
