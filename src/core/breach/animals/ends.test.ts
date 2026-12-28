// 2026-12-24 (far-1, twenty minutes in and unhurt): "The dilophosaurs did the same 'huh, sniff, snort, gone' three times. By the third I was no longer afraid."
import { afterEach, describe, expect, it } from 'vitest'
import type { Actor } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import type { PackId } from '../../../contract/ids.ts'
import type { End, PairMind, ProwlEvent } from '../../../contract/prowl.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { footingOf, openNear, shutIn } from '../../ground/ways.ts'
import { fitsAt, groundAt, worldOf } from '../../ground/world.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'
import { tickOf } from '../../ids.ts'
import { yawOf } from './prowlRounds.ts'

const E = PROWLERS.ends, WEIGHTS = { ...E.weights }
afterEach(() => { Object.assign(E.weights, WEIGHTS) })
/** Only this one, where the place has it. */
const only = (how: End): void => { for (const k of Object.keys(E.weights) as End[]) E.weights[k] = k === how ? 1 : 0 }

/** Compact's night, its opening behind him. */
const begun = ((): BreachAct => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  return { ...act, breach: { ...act.breach, doorSince: null } }
})()
const { level } = begun
const spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })
const pack = level.prowl!.rounds.find((r) => r.pen === undefined && r.habit === 'rounds' && begun.breach.actors.filter((a) => a.pack === r.pack).length === 2)!.pack
const mind = (a: BreachAct): PairMind => a.breach.prowl!.find((m) => m.pack === pack)!
const pair = (a: BreachAct): Actor[] => a.breach.actors.filter((x) => x.pack === pack && x.mode !== 'dead')
const apart = (a: number, b: number): number => (Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 180) / Math.PI

/** Open soft ground about the park, each with a straight way off over it: where one could have been, and gone. */
const places = ((): { readonly at: Spot; readonly way: readonly Spot[] }[] => {
  const out: { at: Spot; way: Spot[] }[] = []
  const soft = (p: Spot): boolean => shutIn(level, p) === 0 && !['paving', 'planks', 'water', 'gravel'].includes(footingOf(level, p, p.y)) && fitsAt(worldOf(level), p, p.y, 1.1, HEIGHTS.you.stand)
  for (const r of level.prowl!.rounds) for (const p of [r.home, ...r.places.map((x) => x.at)]) for (let k = 0; k < 8 && out.length < 12; k++) {
    const way = Array.from({ length: 20 }, (_, i) => spot({ x: p.x + Math.sin((k * Math.PI) / 4) * i, z: p.z + Math.cos((k * Math.PI) / 4) * i }))
    if (way.every(soft) && way.every((q, i) => i === 0 || Math.abs(q.y - way[i - 1]!.y) < 0.5) && out.every((o) => distance(o.at, p) > 15)) out.push({ at: way[0]!, way })
  }
  return out
})()

/** The pair has just looked its last for him at `at`, six metres from it; he is out of its reach on the far side, low and still. */
function lost({ at, way }: (typeof places)[number], from: BreachAct = begun): BreachAct {
  const b = from.breach, yaw = yawOf(at, way.at(-1)!), back = (m: number, side: number): Spot => openNear(level, 'small', spot({ x: at.x + Math.sin(yaw + side) * m, z: at.z + Math.cos(yaw + side) * m }), 3) ?? at
  const you = openNear(level, 'person', spot({ x: way.at(-1)!.x - Math.sin(yaw) * 12, z: way.at(-1)!.z - Math.cos(yaw) * 12 }), 6)!
  let i = 0
  const actors = b.actors.map((a): Actor => {
    if (a.pack !== pack) return { ...a, at: { x: 5, z: 5 }, mode: 'dead' }
    const p = back(i === 0 ? 6 : 9, i++ * 0.5), { prowl: _p, standoff: _s, ...rest } = a
    return { ...rest, at: { x: p.x, z: p.z }, feet: p.y, facing: yawOf(p, at), mode: 'prowl', prowl: { does: 'listens', since: tickOf((b.tick as number) - 5), spots: [] } }
  })
  const ended = mind(from).ended
  const prowl = b.prowl!.map((m): PairMind => (m.pack !== pack ? m : { pack: m.pack, along: m.along, sure: 0, knows: 'searching', since: tickOf((b.tick as number) - 90), until: b.tick, sensed: at, senser: pair(from)[0]!.id, heading: { x: -Math.sin(yaw), z: -Math.cos(yaw) }, ...(ended === undefined ? {} : { ended }) }))
  return { ...from, breach: { ...b, actors, prowl, trail: way.map((p, seq) => ({ seq, at: { x: p.x, z: p.z } })), player: { ...b.player, at: { x: you.x, z: you.z }, feet: you.y, stance: 'crouch', yaw, underground: null, inside: null } } }
}
interface Told { readonly i: number; readonly what: ProwlEvent['what']; readonly actor: number }
/** Played until the pair is done with it: each tick's pair, and what it was heard to do. */
function played(start: BreachAct): { readonly ticks: readonly BreachAct[]; readonly told: readonly Told[] } {
  const ticks: BreachAct[] = [], told: Told[] = []
  let a = start
  for (let i = 0; i < 70 * TICK_HZ; i++) {
    const s = stepNight(a, { ...IDLE, crouch: true })
    a = s.act
    ticks.push(a)
    for (const e of s.events) if (e.kind === 'prowl' && e.pack === pack) told.push({ i, what: e.what, actor: e.actor })
    if (mind(a).knows !== 'ending') break
  }
  return { ticks, told }
}
const IDLE = { moveX: 0, moveZ: 0, yawDelta: 0, pitchDelta: 0, sprint: false, crouch: false, fire: false, use: false, choose: null } as const
/** Every place that has this end, played. */
const all = (how: End) => { only(how); return places.map((p) => ({ p, ...played(lost(p)) })).filter((x) => mind(x.ticks[0]!).ends?.how === how && mind(x.ticks.at(-1)!).knows === 'givingUp') }

describe('how it leaves off', () => {
  it('never as the last did that he heard or saw, whichever pair, and by more than three of its ways in a dozen; the same night does the same again', () => {
    const row = (): End[] => {
      const out: End[] = []
      let a = begun
      for (const p of [...places, ...places]) {
        const before = mind(a).ended
        a = stepNight(lost(p, a)).act
        const { ended } = mind(a)
        if (ended !== undefined && ended.at !== before?.at) out.push(ended.how)
      }
      return out
    }
    const seen = row()
    expect(seen.length).toBeGreaterThan(12)
    seen.forEach((how, k) => { if (k > 0) expect(how).not.toBe(seen[k - 1]) })
    expect(new Set(seen).size).toBeGreaterThan(3)
    expect(row()).toEqual(seen)
  }, 60_000)

  it('goes wide round, its feet heard, and stands on the far side without a call', () => {
    const runs = all('rounds')
    expect(runs.length).toBeGreaterThan(2)
    for (const { p, ticks, told } of runs) {
      const from = pair(ticks[0]!)[0]!, last = pair(ticks.at(-1)!)[0]!
      expect(apart(yawOf(p.at, last.at), yawOf(p.at, from.at))).toBeGreaterThan(70)
      expect(ticks.some((a) => pair(a)[0]!.prowl?.does === 'goes')).toBe(true)
      expect(ticks.filter((a) => distance(pair(a)[0]!.at, last.at) < 1.2).length).toBeGreaterThan(12 * TICK_HZ)
      expect(told.map((t) => t.what)).toEqual([])
    }
  }, 60_000)

  it('calls, walks off, stands still where he can still hear it, and is back within the minute from another side', () => {
    const runs = all('returns'), round: number[] = []
    expect(runs.length).toBeGreaterThan(2)
    for (const { p, ticks, told } of runs) {
      expect(told[0]?.what).toBe('givesUp')
      const far = ticks.map((a) => distance(pair(a)[0]!.at, p.at)), most = far.indexOf(Math.max(...far)), off = yawOf(p.at, pair(ticks[most]!)[0]!.at)
      expect(far[most]).toBeGreaterThan(17)
      const back = ticks.findIndex((a, i) => i > most && distance(pair(a)[0]!.at, p.at) < E.backMetres + 3)
      expect(back, `back at ${p.at.x},${p.at.z}`).toBeGreaterThan(most)
      expect(back).toBeLessThan(60 * TICK_HZ)
      round.push(apart(yawOf(p.at, pair(ticks[back]!)[0]!.at), off))
    }
    // It means to be round by more than E.backDegrees; what stands on the way there takes a few of them, and at one place more.
    expect(round.filter((d) => d > 35).length, round.map((d) => d.toFixed(0)).join(' ')).toBeGreaterThanOrEqual(round.length - 1)
  }, 60_000)

  it('calls, and the other answers and comes to it', () => {
    const runs = all('calls'), beside: number[] = []
    expect(runs.length).toBeGreaterThan(2)
    for (const { ticks, told } of runs) {
      expect(told.slice(0, 2).map((t) => t.what)).toEqual(['calls', 'contact'])
      expect(told[0]!.actor).not.toBe(told[1]!.actor)
      beside.push(Math.min(...ticks.map((a) => distance(pair(a)[0]!.at, pair(a)[1]!.at))))
    }
    // Where something stands between the two it stops short of it.
    expect(beside.filter((d) => d < E.besideMetres + 1.2).length, beside.map((d) => d.toFixed(1)).join(' ')).toBeGreaterThanOrEqual(beside.length - 1)
  }, 60_000)

  it('lies down where it is, and nothing is heard to leave', () => {
    const runs = all('lies')
    expect(runs.length).toBeGreaterThan(2)
    for (const { ticks, told } of runs) {
      expect(told.map((t) => t.what)).toEqual(['lies'])
      expect(ticks.length).toBeGreaterThan(E.liesSeconds[0]! * TICK_HZ - 5)
      // But for the step a hunter gives back from what its head or its tail is in.
      expect(distance(pair(ticks[0]!)[0]!.at, pair(ticks.at(-2)!)[0]!.at)).toBeLessThan(1.1)
    }
  }, 60_000)

  it('noses along the way he went, sniff by sniff, and loses it', () => {
    const runs = all('trails')
    expect(runs.length).toBeGreaterThan(2)
    for (const { p, ticks, told } of runs) {
      expect(told.filter((t) => t.what === 'sniff').length).toBeGreaterThanOrEqual(3)
      // Down his way from its beginning, and never far off it.
      const on = ticks.filter((a) => pair(a)[0]!.prowl?.does === 'sniffs').map((a) => { const at = pair(a)[0]!.at; return p.way.reduce((best, q, k) => (distance(q, at) < distance(p.way[best]!, at) ? k : best), 0) })
      expect(on.at(-1)! - on[0]!).toBeGreaterThan(8)
      on.forEach((k, i) => { if (i > 0) expect(k).toBeGreaterThanOrEqual(on[i - 1]! - 1) })
    }
  }, 60_000)

  it('comes nearer to one who creeps on, or gives him up: never the same sniff behind him at the same faintness (far-7)', () => {
    only('trails')
    const soft = (q: Spot): boolean => shutIn(level, q) === 0 && !['paving', 'planks', 'water', 'gravel'].includes(footingOf(level, q, q.y)) && fitsAt(worldOf(level), q, q.y, 0.5, HEIGHTS.you.stand)
    let seen = 0, came = 0
    for (const r of level.prowl!.rounds) for (const from of [r.home, ...r.places.map((x) => x.at)]) for (let k = 0; k < 16 && seen < 6; k++) {
      const way = Array.from({ length: 46 }, (_, m) => spot({ x: from.x + Math.sin((k * Math.PI) / 8) * m, z: from.z + Math.cos((k * Math.PI) / 8) * m }))
      if (!way.every(soft) || way.some((q, m) => m > 0 && Math.abs(q.y - way[m - 1]!.y) > 0.5)) continue
      // It lost him where he set out; he is fourteen metres on, and creeps on as fast as it comes with its stops.
      let a = lost({ at: way[0]!, way }), told = 0
      const walked = (t: number): number => Math.min(45, 14 + (t * 1.3) / TICK_HZ), gaps: number[] = []
      for (let t = 0; t < 60 * TICK_HZ; t++) {
        const at = way[Math.floor(walked(t))]!
        const act = stepNight({ ...a, breach: { ...a.breach, player: { ...a.breach.player, at: { x: at.x, z: at.z }, feet: at.y, yaw: yawOf(way[0]!, way.at(-1)!) }, trail: way.slice(0, Math.floor(walked(t)) + 1).map((q, seq) => ({ seq, at: { x: q.x, z: q.z } })) } }, { ...IDLE, crouch: true })
        a = act.act
        for (const e of act.events) if (e.kind === 'prowl' && e.pack === pack && e.what === 'sniff') { gaps.push(distance(e.at, at)); told++ }
        if (mind(a).knows !== 'ending') break
      }
      if (told === 0) continue
      seen++
      // Of any three sniffs running, one is nearer than the first by more than a pace or two.
      gaps.forEach((d, n) => { if (n >= 2) expect(Math.min(d, gaps[n - 1]!), gaps.map((g) => g.toFixed(0)).join(' ')).toBeLessThan(gaps[n - 2]! - 2) })
      if (gaps.at(-1)! <= E.comesMetres + 4) came++
    }
    expect(seen).toBeGreaterThan(1)
    expect(came).toBeGreaterThan(0)
  }, 60_000)

  it('one in its pen noses at him outside it a few times and lets him go, and not every four seconds for as long as it sees him (far-7)', () => {
    let seen = 0
    for (const r of level.prowl!.rounds.filter((x) => x.pen !== undefined)) {
      const its = begun.breach.actors.filter((a) => a.pack === r.pack), first = its[0]
      if (first === undefined) continue
      for (const off of [24, 17]) for (let k = 0; k < 12 && seen < 4; k++) {
        // He lies outside its wall, it stands in the pen before him and looks that way.
        const yaw = (k * Math.PI) / 6, at = openNear(level, 'person', spot({ x: r.home.x + Math.sin(yaw) * off, z: r.home.z + Math.cos(yaw) * off }), 3)
        if (at === null) continue
        const b = begun.breach
        let a: BreachAct = { ...begun, breach: { ...b, trail: [], player: { ...b.player, at: { x: at.x, z: at.z }, feet: at.y, stance: 'walk', underground: null, inside: null }, actors: b.actors.map((x) => (x.pack !== r.pack ? { ...x, mode: 'dead' as const, at: { x: 5, z: 5 } } : { ...x, mode: 'prowl' as const, at: { x: r.home.x, z: r.home.z }, feet: r.home.y, facing: yawOf(r.home, at) })), prowl: b.prowl!.map((m) => (m.pack === r.pack ? { pack: m.pack, along: m.along, sure: 0.9, up: true as const, knows: 'curious' as const, since: b.tick, sensed: at, senser: first.id } : m)) } }
        const told: number[] = []
        let saw = 0
        for (let t = 0; t < 60 * TICK_HZ; t++) {
          const n = stepNight(a, IDLE); a = n.act
          if (a.breach.prowl!.find((m) => m.pack === r.pack)!.hadYou === a.breach.tick) saw++
          for (const e of n.events) if (e.kind === 'prowl' && e.pack === r.pack && e.what === 'sniff') told.push(t / TICK_HZ)
        }
        // Only where it has him in its sight a good while as it goes round. (Until 2026-12-27: forty seconds, which only two that stuck in one another at a wall had.)
        if (saw < 14 * TICK_HZ) continue
        seen++
        expect(told.length, told.map((t) => t.toFixed(0)).join(' ')).toBeLessThanOrEqual(3)
      }
    }
    expect(seen).toBeGreaterThan(0)
  }, 60_000)
})
