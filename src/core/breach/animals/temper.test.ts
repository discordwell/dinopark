/**
 * R386 (playtest far-7, 276 and its README: "The fights that all go the same way. One falls, the others run. They bite once and walk off ... By the third time I could see that rule, and it made the bites smaller").
 * Told by what a pair is seen to do on a road of the night once it has bitten him, he lying still where it left him.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import type { PackId } from '../../../contract/ids.ts'
import type { RoadSpec } from '../../../contract/journey.ts'
import { YOU_HURT } from '../../data/breach.ts'
import { TEMPERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { groundAt } from '../../ground/world.ts'
import { openNear } from '../../ground/ways.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { roadNight } from '../../journey/road.ts'
import { pointAlong } from '../../journey/roadLine.ts'
import { oneNight } from '../../testing/oneNight.ts'
import { AT, ZONES } from '../../testing/zonesThere.ts'
import { fleesFrom } from './ends.ts'
import { temperOf, type AfterBite } from './temper.ts'

const from = oneNight('compact')
const roads = [1, 2, 3, 4, 5, 6].map((n) => roadNight({ seed: n * 16 + 2, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [] } satisfies RoadSpec, from))

/** One pair three metres from him on open ground by the road, in the moment after its bite; nobody else about. */
function bitten(act: BreachAct, pack: PackId): BreachAct {
  const { level, breach: b } = act, on = pointAlong(level.road!.lines[0]!, 150), you: Vec2 = { x: on.at.x - on.along.z * 5, z: on.at.z + on.along.x * 5 }
  let k = 0
  const actors = b.actors.map((a) => { if (a.pack !== pack) return { ...a, mode: 'dead' as const, at: { x: -400, z: -400 } }; const p = openNear(level, 'small', { x: you.x + 3, z: you.z + 1.6 * k++, y: groundAt(level, you) }, 5)!; return { ...a, at: { x: p.x, z: p.z }, feet: p.y, standoff: -YOU_HURT.packLetsBeSeconds } })
  return { ...act, breach: { ...b, tick: 4000 as typeof b.tick, actors, opening: null, armed: true, hurt: { at: 3999, by: 0 } as NonNullable<typeof b.hurt>, trail: [], prowl: b.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'coming' as const, since: 3900 as typeof m.since, sure: 1, sensed: { ...you, y: groundAt(level, you) }, hadYou: 3999 as typeof m.since } : m)), player: { ...b.player, at: you, feet: groundAt(level, you), stance: 'crouch', stoop: 1, underground: null, inside: null } } }
}

/** What is seen of it in so many seconds: how far round him it went, how far off, how near it was again after that, and what it said. */
function seen(act: BreachAct, pack: PackId, seconds: number) {
  const { level } = act
  let round = 0, far = 0, back = Infinity, was: number | null = null, bites = 0, called = 0, first: number | null = null
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const n = advanceBreach(act, { ...IDLE_INPUT, crouch: true })
    if (!n.ok || n.state.act !== 'breach') break
    act = n.state
    const you = act.breach.player.at, near = act.breach.actors.filter((a) => a.pack === pack && a.mode !== 'dead').map((a) => ({ a, d: distance(a.at, you) })).sort((x, y) => x.d - y.d)[0]!
    far = Math.max(far, near.d); if (far > 14) back = Math.min(back, near.d)
    if (near.d < 26) { const now = Math.atan2(near.a.at.z - you.z, near.a.at.x - you.x); if (was !== null) round += Math.atan2(Math.sin(now - was), Math.cos(now - was)); was = now }
    for (const e of n.events) { if (e.kind === 'hurt' || (e.kind === 'hit' && e.hit.takenBy === 'player')) { bites++; first ??= t / TICK_HZ } if (e.kind === 'prowl' && e.what === 'contact') called++ }
  }
  void level
  return { round: Math.abs(round), far, back, bites, called, first }
}

describe('what a pair does once it has bitten', () => {
  const of = (way: AfterBite) => roads.flatMap((act) => [...new Set(act.breach.actors.flatMap((a) => (a.pack === null ? [] : [a.pack])))].filter((p) => temperOf(act.level, p)!.bite === way).map((pack) => ({ act, pack }))).slice(0, 3)

  it('one kind goes round and round him in the dark, calling, and bites nobody meanwhile', () => {
    const all = of('circles').map(({ act, pack }) => seen(bitten(act, pack), pack, YOU_HURT.packLetsBeSeconds - 1))
    expect(all.length).toBeGreaterThan(0)
    for (const s of all) expect(s.bites).toBe(0)
    expect(Math.max(...all.map((s) => s.round))).toBeGreaterThan(Math.PI)
    expect(Math.max(...all.map((s) => s.called))).toBeGreaterThanOrEqual(3)
  }, 120_000)

  it('one kind is back, from farther off than it went from him at first', () => {
    const all = of('returns').map(({ act, pack }) => seen(bitten(act, pack), pack, 55))
    expect(all.length).toBeGreaterThan(0)
    expect(Math.min(...all.map((s) => s.back))).toBeLessThan(10)
    for (const s of all) expect(s.first ?? Infinity).toBeGreaterThan(YOU_HURT.packLetsBeSeconds - 1)
  }, 120_000)

  it('one kind is gone: off, and off again, one call from there, and not near him while it lets him be', () => {
    const all = of('leaves').map(({ act, pack }) => seen(bitten(act, pack), pack, 20))
    expect(all.length).toBeGreaterThan(0)
    for (const s of all) { expect(s.bites).toBe(0); expect(s.called).toBeLessThan(3); expect(s.far).toBeGreaterThan(24); expect(s.back).toBeGreaterThan(12) }
  }, 120_000)

  it('whatever it did, it is well away from him by the time it may bite again', () => {
    for (const way of ['returns', 'waits', 'circles'] as const) for (const { act, pack } of of(way)) {
      let now: BreachAct = bitten(act, pack)
      for (let k = 0; k < (YOU_HURT.packLetsBeSeconds + 4) * TICK_HZ; k++) { const n = advanceBreach(now, { ...IDLE_INPUT, crouch: true }); if (!n.ok || n.state.act !== 'breach') break; now = n.state }
      const off = Math.min(...now.breach.actors.filter((a) => a.pack === pack && a.mode !== 'dead').map((a) => distance(a.at, now.breach.player.at)))
      expect(off, `${way} of ${pack}`).toBeGreaterThan(18)
    }
  }, 240_000)

  // It was reckoned from the wrong seconds and came at 19 s: half of them were on their round by then, minding nothing, and walked past him two metres off ("the fights that all go the same way").
  it('each goes its own way within seconds of its bite, and is not on its round again before', () => {
    for (const { act, pack } of roads.flatMap((act) => [...new Set(act.breach.actors.flatMap((a) => (a.pack === null ? [] : [a.pack])))].map((pack) => ({ act, pack }))).slice(0, 8)) {
      let now: BreachAct = bitten(act, pack), at = Infinity
      for (let k = 0; k < 8 * TICK_HZ && at === Infinity; k++) { const n = advanceBreach(now, { ...IDLE_INPUT, crouch: true }); if (!n.ok || n.state.act !== 'breach') break; now = n.state; const m = now.breach.prowl!.find((q) => q.pack === pack)!; expect(m.knows).not.toBe('unaware'); if (m.knows === 'ending') at = k / TICK_HZ }
      expect(at).toBeLessThan(6)
    }
  }, 120_000)
})

it('one whose other has fallen, of the kind that runs, is far off in seconds and does not stroll home past him', () => {
  const all = roads.flatMap((act) => [...new Set(act.breach.actors.flatMap((a) => (a.pack === null ? [] : [a.pack])))].filter((p) => temperOf(act.level, p)!.fall === 'runs').map((pack) => ({ act, pack }))).slice(0, 3)
  expect(all.length).toBeGreaterThan(0)
  for (const { act, pack } of all) {
    const at = bitten(act, pack), b = at.breach, two = b.actors.filter((a) => a.pack === pack && a.mode !== 'dead')
    const out = advanceBreach({ ...at, breach: { ...b, actors: b.actors.map((a) => { const { standoff: _s, ...rest } = a; return a.id === two[0]!.id ? { ...rest, mode: 'dead' as const } : rest }) } }, { ...IDLE_INPUT, crouch: true })
    if (!out.ok || out.state.act !== 'breach') throw new Error('the night went on without a tick')
    // The core's own step tells of a fall and a shot in one tick: here both are told to it straight.
    const { breach: n } = out.state, gun = { x: n.player.at.x, z: n.player.at.z, y: groundAt(act.level, n.player.at) }, left = n.actors.filter((a) => a.pack === pack && a.mode !== 'dead')
    const mind = fleesFrom(act.level, n.prowl!.find((m) => m.pack === pack)!, { tick: n.tick, pair: left, pen: null, trail: [], say: () => {}, other: false }, gun)
    expect(mind).not.toBeNull()
    let now: BreachAct = { ...out.state, breach: { ...n, prowl: n.prowl!.map((m) => (m.pack === pack ? mind! : m)) } }
    const off: number[] = []
    for (let k = 0; k < 20 * TICK_HZ; k++) { const r = advanceBreach(now, { ...IDLE_INPUT, crouch: true }); if (!r.ok || r.state.act !== 'breach') break; now = r.state; off.push(distance(now.breach.actors.find((a) => a.id === left[0]!.id)!.at, now.breach.player.at)) }
    expect(Math.max(...off)).toBeGreaterThan(24)
    expect(Math.min(...off.slice(8 * TICK_HZ))).toBeGreaterThan(14)
  }
}, 120_000)

it('a pair keeps its way for as long as it lives, they are not all of one, and in a zoo’s own night all are as they ever were', () => {
  const ways = roads.flatMap(({ level, breach }) => breach.actors.flatMap((a) => (a.pack === null ? [] : [temperOf(level, a.pack)])))
  expect(new Set(ways.map((w) => w!.bite)).size).toBe(Object.keys(TEMPERS.bite).length)
  expect(new Set(ways.map((w) => w!.fall)).size).toBe(Object.keys(TEMPERS.fall).length)
  const { level } = roads[0]!, pack = roads[0]!.breach.actors.find((a) => a.pack !== null)!.pack!
  expect(temperOf(level, pack)).toEqual(temperOf({ ...level }, pack))
  expect(temperOf(from.level, pack)).toBeNull()
})
