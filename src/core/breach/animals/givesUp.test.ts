/**
 * What becomes of a pair that followed him into his tunnel and gave him up (comesIn.ts): it goes out by the way that stands open, up the ramp or over the edge of the hole, and off. 2026-12-31: one went round and round at the foot of the ramp for as long as one looked, and its mate came down the ramp and
 * was on the ground over it from one tick to the next, through the side of the cut: their way home took that for the edge of any cut.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor } from '../../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../../contract/game.ts'
import type { PackId } from '../../../contract/ids.ts'
import type { GrateNight } from '../../../contract/room.ts'
import { playIsle } from '../../areas/play.ts'
import { landingZoo } from '../../areas/zoo.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { clear } from '../../ground/sight.ts'
import { onwardInTunnel, tunnelMetres, tunnelNet } from '../../ground/tunnelNet.ts'
import { HUNTER, netOf, openNear, stepsTo, wayBetween } from '../../ground/ways.ts'
import { feetOf, groundAt } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { startJourney } from '../../journey/areas.ts'
import { layLeg } from '../../journey/legs.ts'
import { floorBelow } from '../../land/place/below.ts'
import { firstWith } from '../../testing/isleWith.ts'
import { stepNight } from '../../testing/oneNight.ts'
import { inATunnel } from '../aloft.ts'
import { rimOf } from '../holes.ts'
import { penGround, pensIn, within } from '../roomPlace.ts'
import { openWays, type OpenWay } from './comesIn.ts'

interface Case { readonly laid: BreachAct; readonly pack: PackId; readonly way: OpenWay; readonly rooms: NonNullable<BreachAct['breach']['rooms']>; /** Where he stands. */ readonly stands: Vec2 }
/** A place some twelve metres in by a way that is seen from nowhere one comes to who goes in by that and noses about at its foot. */
function roundACorner(act: BreachAct, way: OpenWay): Vec2 | null {
  const { level } = act, from = [way.outside, { ...way.at, y: way.inside.y }, ...tunnelNet(level)!.at.filter((p) => distance(p, way.inside) < 1.5)]
  return tunnelNet(level)!.at.find((p) => { const off = tunnelMetres(level, p, way.inside); return off > 10 && off < 13.4 && from.every((q) => !clear(level, { ...q, y: q.y + 1.2 }, { ...p, y: p.y + 1.4 })) }) ?? null
}
/** Of the landing of the first island, from that number on, that has such a place behind one of its ways, the pair that walks free, and a way for it to there; `leaves`: where they do not have him within so many seconds, before he is at his place or as he comes to it (on island 7 they do, 2027-01-01). */
const first = (from: number, place: (act: BreachAct, way: OpenWay) => Vec2 | null, ways: (act: BreachAct) => readonly (readonly [key: string, rooms: Case['rooms']])[], what: string, leaves = 0): Case => firstWith(from, (n) => {
  const isle = playIsle(n, landingZoo(n), 'sensible', 14, { keepers: 'tunnel' }).isle, laid = layLeg(isle, startJourney(isle)), { level, breach: b } = laid
  const pack = level.prowl?.rounds.find((r) => r.pen === undefined && b.actors.filter((a) => a.pack === r.pack && a.kind === 'velociraptor').length > 1)?.pack
  if (level.land?.below === undefined || pack === undefined) return null
  return ways(laid).flatMap(([key, rooms]): Case[] => {
    const way = openWays(level, rooms).find((w) => w.key === key), stands = way === undefined ? null : place(laid, way)
    if (way === undefined || stands === null) return []
    const at = before({ laid, way })
    return at !== null && wayBetween(level, HUNTER('velociraptor'), at, way.outside, 60)?.there === true ? [{ laid, pack, way, rooms, stands }] : []
  }).find((c) => !goes(c, leaves).events.some((e) => e.kind === 'leap' || e.kind === 'hurt')) ?? null
}, 24, what)
const cases = {
  arch: first(5, roundACorner, ({ level, breach: b }) => level.land!.below!.mouths.map((m, i, all) => [`below:bars:${m.cell}`, { ...b.rooms!, grates: [], arches: all.map((_, k) => (k === i ? 1 : 0)) }]), 'an arch on its landing with a corner behind it that hides him, and a pair of raptors that comes to it'),
  hole: first(7, ({ level: l }, way) => tunnelNet(l)!.at.find((p) => Math.abs(tunnelMetres(l, p, way.inside) - 11) < 0.6) ?? null, ({ level, breach: b }) => level.land!.below!.grates.filter((g) => !pensIn(level).some((p) => within(g.at, penGround(level, p.h))) && rimOf(level, g).length > 0).map((g) => [`below:hole:${g.cell}`, { ...b.rooms!, grates: [{ cell: g.cell, is: 'broken', at: tickOf(0) }] satisfies readonly GrateNight[] }]), 'a hole over a tunnel of its landing by which a pair of raptors comes in, and does not have him within seven seconds', 7),
}
/** Nine metres before the way. */
function before({ laid, way }: Pick<Case, 'laid' | 'way'>): ReturnType<typeof openNear> {
  const out = scale(sub(way.outside, way.inside), 1 / distance(way.outside, way.inside)), p = add(way.head, scale(out, 9))
  return openNear(laid.level, 'small', { ...p, y: groundAt(laid.level, p) }, 7)
}
/** They lost him at that way and come; he goes from there to his place, and is still from then on, but goes out by a hall's door after so many seconds (`leaves`). Tick by tick what the two do. */
function goes(c: Case, seconds: number, leaves = Infinity): { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly gaveUp: number; readonly highest: number; readonly turned: number } {
  const { level, breach: b } = c.laid, at = before(c)!
  let k = 0, act: BreachAct = { ...c.laid, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...b.headline, phase: 'away' }, rooms: c.rooms,
    actors: b.actors.map((a) => (a.pack === c.pack ? { ...a, at: { x: at.x + k++ * 1.2, z: at.z }, feet: undefined as never, mode: 'stalk' as const } : { ...a, mode: 'dead' as const })),
    prowl: b.prowl!.map((x) => (x.pack === c.pack ? { ...x, knows: 'coming' as const, since: tickOf(2900), hadYou: tickOf(2999), sure: 1, sensed: { ...c.way.at, y: c.way.inside.y } } : x)),
    player: { ...b.player, at: { x: c.way.inside.x, z: c.way.inside.z }, feet: c.way.inside.y, yaw: 0, pitch: 0, underground: null, inside: null, sprintLeft: 6 } } }
  const events: GameEvent[] = [], trail = new Map<number, { readonly at: Vec2; readonly turned: number }[]>()
  let gaveUp = Infinity, highest = 0, turned = 0
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    if (t === leaves * TICK_HZ) { const w = level.rooms![0]!.ways[0]!; act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, underground: w.id, at: w.at } } } }
    const p = act.breach.player, to = onwardInTunnel(level, p.at, c.stands, 1.2, c.rooms), by = Math.atan2(p.at.x - to.x, p.at.z - to.z) - p.yaw
    const next = stepNight(act, distance(p.at, c.stands) < 0.4 || p.underground !== null ? IDLE_INPUT : { ...IDLE_INPUT, moveZ: 1, yawDelta: Math.atan2(Math.sin(by), Math.cos(by)) }), mind = (a: BreachAct): boolean => a.breach.prowl!.some((x) => x.pack === c.pack && x.inside !== undefined)
    if (mind(act) && !mind(next.act)) gaveUp = t / TICK_HZ
    for (const a of two(c, next.act)) {
      const was = act.breach.actors[a.id]!, line = trail.get(a.id) ?? [], d = a.facing - was.facing
      if (t > 5) highest = Math.max(highest, Math.abs(feetOf(level, a) - feetOf(level, was)))
      line.push({ at: a.at, turned: (line.at(-1)?.turned ?? 0) + Math.atan2(Math.sin(d), Math.cos(d)) })
      trail.set(a.id, line)
      const last = line.slice(-5 * TICK_HZ)
      if (last.length === 5 * TICK_HZ && last.every((x) => distance(x.at, a.at) < 1.5)) turned = Math.max(turned, Math.abs(last.at(-1)!.turned - last[0]!.turned))
    }
    act = next.act
    events.push(...next.events)
  }
  return { act, events, gaveUp, highest, turned }
}
function two(c: Case, act: BreachAct): readonly Actor[] { return act.breach.actors.filter((a) => a.pack === c.pack && a.mode !== 'dead') }

describe.each([['the ramp of an arch, and he round a corner, still', cases.arch, Infinity], ['a hole in the ceiling, and he gone from there by a door', cases.hole, 7]] as const)('in by %s', (_name, c, leaves) => {
  const told = goes(c, 42, leaves)
  it('one comes in after him, does not get him, and gives him up', () => {
    expect(told.gaveUp).toBeLessThan(25)
    expect(told.events.filter((e) => e.kind === 'hurt' || e.kind === 'leap')).toEqual([])
  })
  it('both are up on the ground after that, and off', () => {
    for (const a of two(c, told.act)) {
      expect(inATunnel(c.laid.level, a)).toBe(false)
      expect(Math.abs(feetOf(c.laid.level, a) - groundAt(c.laid.level, a.at))).toBeLessThan(0.5)
      expect(distance(a.at, c.way.at)).toBeGreaterThan(6)
    }
  })
  it('neither goes through the side of anything, nor round and round on one spot', () => {
    expect(told.highest).toBeLessThanOrEqual(0.4)
    expect(told.turned).toBeLessThan(4 * Math.PI)
  })
})

// The landing of island 5, 2026-12-31: at two of its four arches one came out through the side of the ramp.
it('by whichever arch of a landing it came in, and whether it had him or not, neither body is ever higher or lower from one tick to the next than a bound has it, and both are off', () => {
  const { laid, pack } = cases.arch, { level, breach: b } = laid, { mouths } = level.land!.below!
  const asked = mouths.flatMap((_, i): Case[] => {
    const rooms = { ...b.rooms!, grates: [], arches: mouths.map((_m, k) => (k === i ? 1 : 0)) }, way = openWays(level, rooms).find((w) => w.key === `below:bars:${mouths[i]!.cell}`)!, stands = tunnelNet(level)!.at.find((p) => Math.abs(tunnelMetres(level, p, way.inside) - 14) < 0.6)
    return stands === undefined || before({ laid, way }) === null ? [] : [{ laid, pack, way, rooms, stands }]
  })
  expect(asked.length).toBeGreaterThan(1)
  for (const c of asked) {
    const told = goes(c, 45)
    expect(told.highest, c.way.key).toBeLessThanOrEqual(0.4)
    expect(told.turned, c.way.key).toBeLessThan(4 * Math.PI)
    for (const a of two(c, told.act)) expect(inATunnel(level, a), c.way.key).toBe(false)
  }
})

it('no way of a hunter goes over the side of a ramp, and one goes up it', () => {
  const { level } = cases.arch.laid, m = level.land!.below!.mouths.find((q) => cases.arch.way.key.endsWith(`:${q.cell}`))!, on = (u: number, v: number): Vec2 => ({ x: m.at.x + m.out.x * u - m.out.z * v, z: m.at.z + m.out.z * u + m.out.x * v })
  const foot = on(1.3, 0), top = on(1.3, 4.5), way = wayBetween(level, HUNTER('velociraptor'), { ...foot, y: groundAt(level, foot) }, { ...top, y: groundAt(level, top) }, 80)
  expect(floorBelow(level.land!.below, foot.x, foot.z)).toBeUndefined()
  if (way?.there === true) expect(way.metres).toBeGreaterThan(m.long)
})

// 2026-12-31, island 5: by its head, where the side is a knee high, the way went out over it and the body did not: up the ramp, down again, and up.
it('nor out over its side by its head, where that is higher than a raptor sets its foot in passing', () => {
  const { level } = cases.arch.laid, net = netOf(level), at = (k: number): number => net.ramp[k]!
  let sides = 0
  for (let k = 0; k < net.cols * net.rows; k++) for (const by of [1, net.cols, net.cols + 1, net.cols - 1]) {
    const m = k + by
    if (m >= net.cols * net.rows || at(k) === at(m) || Math.abs(net.y[k]! - net.y[m]!) < 0.3) continue
    sides++
    expect(stepsTo(net, HUNTER('velociraptor'), k, m) || stepsTo(net, HUNTER('velociraptor'), m, k)).toBe(false)
  }
  expect(sides).toBeGreaterThan(20)
})
