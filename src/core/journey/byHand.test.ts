/**
 * 570, 602, 560, 561 (playtest far-11, 2026-12-27, who mends lifts): "I got out to put it back on its hook, nobody asked. I cannot hang it up"; "a man turns off a tap"; "I WANTED TO WIND IT"; "its lantern goes out in the
 * same moment as the spring runs down: hm".
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { LeftKind, RoadSpec } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { usableOf } from '../breach/usable.ts'
import { BY_HAND } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { findEntities, findLamps, findMoments } from '../view/findsView.ts'
import { breachView } from '../view/firstPersonView.ts'
import { ownHandsOf } from '../view/ownHands.ts'
import { roadNight } from './road.ts'

const spec: RoadSpec = { seed: 17, zones: ZONES, from: 'landing', to: [AT.hatchery, AT.stables, AT.high], late: 0, bad: [1, 1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [] } as never
const road = roadNight(spec, oneNight('compact')), i = road.level.finds!.findIndex((x) => x.kind !== 'brood'), f = road.level.finds![i]!

/** He stands before one of these, a step off, his face to it; everything that hunts is dead, or, with `alive`, calm and where it was. */
function before(kind: LeftKind, more: Partial<BreachAct['breach']> = {}, alive = false): BreachAct {
  const level = { ...road.level, finds: road.level.finds!.map((x, k) => (k === i ? { ...x, kind } : x)) }, b = road.breach
  const at: Vec2 = { x: f.at.x + 1.1 * Math.sin(f.facing), z: f.at.z + 1.1 * Math.cos(f.facing) }, { feet: _f, fell: _l, jeep: _j, ...you } = b.player
  return { ...road, level, breach: { ...b, opening: null, phase: 'crossing', armed: true, ...(alive ? {} : { actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })) }), player: { ...you, at, yaw: f.facing, pitch: -0.3, underground: null, inside: null }, ...more } }
}
interface Went { readonly act: BreachAct; readonly heard: readonly string[]; readonly times: ReadonlyMap<string, readonly number[]>; readonly hands: readonly (number | undefined)[] }
function goes(from: BreachAct, seconds: number, use: (t: number) => boolean = () => false): Went {
  let act = from
  const heard: string[] = [], times = new Map<string, number[]>(), hands: (number | undefined)[] = [], had = new Set<string>()
  for (let k = 0; k < seconds * TICK_HZ; k++) {
    const next = advanceBreach(act, { ...IDLE_INPUT, use: use(k / TICK_HZ) })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night is over')
    act = next.state
    hands.push(ownHandsOf(act, breachView(act, next.events))?.reach?.at.y)
    for (const m of findMoments(act.level, act.breach, act.breach.tick / TICK_HZ)) {
      if (!m.key.startsWith(`find:${i}:`) || had.has(m.key)) continue
      had.add(m.key)
      heard.push(m.cue.sound)
      times.set(m.cue.sound, [...(times.get(m.cue.sound) ?? []), k / TICK_HZ])
    }
  }
  return { act, heard, times, hands }
}
const drawn = (a: BreachAct) => findEntities(a.level, a.breach).find((e) => e.key === `find:${i}:still`)!
const press = (t: number): boolean => t < 0.1

describe('what somebody left by the road, under his hand', () => {
  it.each(['telephone', 'tap'] as const)('the %s goes on till he sees to it, and is quiet from then on', (kind) => {
    const stands = before(kind), waits = goes(stands, 4)
    expect(new Set(waits.heard)).toEqual(new Set([`still.${kind}`]))
    expect(usableOf(waits.act.level, waits.act.breach)).toMatchObject({ kind: 'left', what: kind })
    expect(waits.hands.at(-1), 'his hand goes out to it').toBeDefined()
    const done = goes(waits.act, 8, press)
    expect(done.heard.filter((s) => s === `still.${kind}`)).toEqual([])
    expect(done.heard[0]).toBe('still.stops')
    expect(done.heard.filter((s) => s === 'room.drip')).toHaveLength(kind === 'tap' ? 3 : 0)
    expect(drawn(done.act).clip).toBe('dead')
    // It is all there is to it.
    expect(usableOf(done.act.level, done.act.breach)?.kind).not.toBe('left')
    expect(goes(done.act, 5, press).heard).toEqual([])
  }, 60_000)

  it('the gramophone is wound four turns, stays as far as it is wound, and plays its record for half a minute; its lantern burns on', () => {
    // As he came its spring had run down.
    const waits = goes(before('gramophone', { stopped: i }), 4)
    expect(drawn(waits.act).clip).toBe('dead')
    const half = goes(waits.act, 1.7, () => true), let_ = goes(half.act, 2)
    expect(half.act.breach.handled![0]!.share).toBeCloseTo(0.5, 1)
    expect(let_.act.breach.handled![0]!.share).toBe(half.act.breach.handled![0]!.share)
    // The hand goes round with the crank: up and down, twice.
    const ys = half.hands.filter((y) => y !== undefined) as number[]
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1.8 * BY_HAND.winds.radius)
    expect(half.heard.concat(let_.heard)).not.toContain('still.record')
    const plays = goes(let_.act, BY_HAND.winds.plays + 6, (t) => t < 2.2)
    expect(plays.times.get('still.record')!.length + plays.times.get('still.again')!.length).toBe(BY_HAND.winds.plays / BY_HAND.winds.phrase)
    expect(plays.heard.at(-1)).toBe('still.stops')
    expect(drawn(goes(let_.act, 5, (t) => t < 2.2).act).clip).toBe('on')
    for (const a of [waits.act, plays.act]) for (const l of findLamps(a.level, a.breach).filter((x) => x.key.startsWith(`lamp:find:${i}:`))) expect(l.on, l.key).toBe(true)
  }, 60_000)

  it('and so is one whose record had run out before he came out of the gate it stands by (R432)', () => {
    const stands = before('gramophone', { handled: [{ find: i, share: 0.97 }] }), level = { ...stands.level, finds: stands.level.finds!.map((x, k) => (k === i ? { ...x, over: true as const } : x)) }
    const waits = goes({ ...stands, level }, 3)
    expect([drawn(waits.act).clip, waits.heard]).toEqual(['dead', []])
    const plays = goes(waits.act, 4, (t) => t < 0.4)
    expect(drawn(plays.act).clip).toBe('on')
    expect(plays.heard).toContain('still.record')
  }, 60_000)

  it('and whoever is near enough to hear it goes to look at it, and not at him', () => {
    const wound = before('gramophone', { stopped: i, handled: [{ find: i, share: 0.97 }] }, true), pack = wound.breach.prowl![0]!.pack
    // One pair, calm, forty metres off by the road.
    const line = wound.level.road!.lines[0]!, spot = [...line].sort((p, q) => Math.abs(distance(p, f.at) - 40) - Math.abs(distance(q, f.at) - 40))[0]!
    const calm: BreachAct = { ...wound, breach: { ...wound.breach, actors: wound.breach.actors.map((a) => (a.pack === pack ? { ...a, at: { x: spot.x, z: spot.z }, mode: 'prowl' as const } : { ...a, mode: 'dead' as const })), prowl: wound.breach.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'unaware' as const, sure: 0 } : m)) } }
    const after = goes(calm, 1, () => true).act.breach.prowl!.find((m) => m.pack === pack)!
    expect(after.knows).toBe('unaware')
    expect(after.visits).toBeDefined()
    expect(distance(after.visits!.at, f.at)).toBeLessThan(8)
  }, 60_000)
})
