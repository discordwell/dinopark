/** The small ones come in: into his tunnels by a way that stands open behind him, and by no other (animals/comesIn.ts); heard first, growling before they bite, and out again. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type FirstPersonInput } from '../../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../../contract/game.ts'
import type { PackId } from '../../../contract/ids.ts'
import { playIsle } from '../../areas/play.ts'
import { landingZoo } from '../../areas/zoo.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, scale, type Vec2 } from '../../geom/vec2.ts'
import { onwardInTunnel, tunnelMetres, tunnelNet } from '../../ground/tunnelNet.ts'
import { clear } from '../../ground/sight.ts'
import { openNear } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { startJourney } from '../../journey/areas.ts'
import { layLeg } from '../../journey/legs.ts'
import { floorBelow } from '../../land/place/below.ts'
import { firstWith } from '../../testing/isleWith.ts'
import { stepNight } from '../../testing/oneNight.ts'
import { inATunnel } from '../aloft.ts'
import { ANIMAL_UNSEEN } from '../../data/animals.ts'
import { openWays } from './comesIn.ts'

/** Turned about by so much, the short way. */
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** The landing of the first island with two arches, a pair of raptors that walks free, both of them there, and behind the first arch a tunnel that goes on straight for fourteen metres and more, so that who stands in it is seen from its foot, with a door to go out by that is shut behind him. */
const { act: laid, pack } = firstWith(6, (n) => {
  const isle = playIsle(n, landingZoo(n), 'sensible', 14, { keepers: 'tunnel' }).isle, act = layLeg(isle, startJourney(isle)), { level, breach: b } = act, m = level.land?.below?.mouths[0]
  const free = level.prowl?.rounds.find((r) => r.pen === undefined && b.actors.filter((a) => a.pack === r.pack && a.kind === 'velociraptor').length === 2)
  if (free === undefined || m === undefined || level.land!.below!.mouths.length < 2) return null
  const [foot, in14] = [-1.6, -15.6].map((off) => { const p = add(m.at, scale(m.out, off)), y = floorBelow(level.land!.below, p.x, p.z); return y === undefined ? null : { ...p, y: y + 1.2 } })
  const door = level.rooms![0]!.ways.some((w) => foot != null && tunnelMetres(level, foot, w.door.before) < Infinity)
  return foot == null || in14 == null || !door || !clear(level, foot, in14) ? null : { act, pack: free.pack }
}, 24, 'two arches on its landing, a pair of raptors that walks free there, and a straight tunnel with a way out behind the first arch')
const { level } = laid, dug = level.land!.below!, m = dug.mouths[0]!, foot = add(m.at, scale(m.out, -1.6))
const farthest = (is: (p: Vec2) => boolean): Vec2 => tunnelNet(level)!.at.filter((p) => tunnelMetres(level, p, foot) < 60 && is(p)).reduce((a, b) => (tunnelMetres(level, b, foot) > tunnelMetres(level, a, foot) ? b : a))
/** As far in as it goes; and straight on, where whoever comes in after him sees him: round a corner it loses him, and goes. */
const deep = farthest(() => true), straight = farthest((p) => clear(level, { ...foot, y: m.y + 1.2 }, { ...p, y: floorBelow(dug, p.x, p.z)! + 1.2 }))

/** He is just in under an arch, its bars so far up, and a pair is after him, nine metres before the head of the ramp; nothing else is about. */
function chased(bars: number, kind: Actor['kind'] = 'velociraptor'): BreachAct {
  const b = laid.breach, by = add(m.at, scale(m.out, m.long + 9)), at = openNear(level, 'small', { ...by, y: groundAt(level, by) }, 6)!
  let k = 0
  return { ...laid, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...b.headline, phase: 'away' }, rooms: { ...b.rooms!, arches: dug.mouths.map(() => bars) },
    actors: b.actors.map((a) => (a.pack === pack ? { ...a, kind, at: { x: at.x + k++ * 1.2, z: at.z }, feet: at.y, mode: 'stalk' as const } : { ...a, mode: 'dead' as const })),
    prowl: b.prowl!.map((x) => (x.pack === pack ? { ...x, knows: 'coming' as const, since: tickOf(2900), hadYou: tickOf(2999), sure: 1, sensed: { ...m.at, y: m.y } } : x)),
    player: { ...b.player, at: foot, feet: floorBelow(dug, foot.x, foot.z)!, yaw: Math.atan2(m.out.x, m.out.z), pitch: 0, underground: null, inside: null, sprintLeft: 6 } } }
}
interface Told { readonly act: BreachAct; readonly events: readonly { readonly t: number; readonly e: GameEvent }[]; /** The first second one of them is in the tunnel, and all in which one is. */ readonly inAt: number; readonly inFor: number }
/** So many seconds: he goes on as far as `metres` into the tunnel, up to 14 straight on, and stands there, his face to the way he came. */
function goes(from: BreachAct, seconds: number, metres: number, how: Partial<FirstPersonInput> = {}): Told {
  const end = metres > 14 ? deep : straight
  let act = from, inAt = Infinity, inFor = 0
  const events: { t: number; e: GameEvent }[] = []
  for (let k = 0; k < seconds * TICK_HZ; k++) {
    const p = act.breach.player, to = onwardInTunnel(level, p.at, end, 1.5), yaw = Math.atan2(p.at.x - to.x, p.at.z - to.z), there = tunnelMetres(level, p.at, foot) >= metres || distance(p.at, end) < 1.5
    const next = stepNight(act, there ? { ...IDLE_INPUT, yawDelta: turn(yaw + Math.PI - p.yaw) * 0.2 } : { ...IDLE_INPUT, ...how, moveZ: 1, yawDelta: turn(yaw - p.yaw) })
    act = next.act
    events.push(...next.events.map((e) => ({ t: k / TICK_HZ, e })))
    if (below(act).length > 0) { inAt = Math.min(inAt, k / TICK_HZ); inFor += 1 / TICK_HZ }
  }
  return { act, events, inAt, inFor }
}
/** The same till one of them is in there, and a second more: how long that takes is the island's affair, for another one is found whenever what is built there by day changes. */
const oneIn = (from: BreachAct): BreachAct => goes(from, goes(from, 16, 14).inAt + 1, 14).act
const its = (act: BreachAct, of: PackId = pack): readonly Actor[] => act.breach.actors.filter((a) => a.pack === of && a.mode !== 'dead')
const below = (act: BreachAct): readonly Actor[] => its(act).filter((a) => inATunnel(level, a))
const first = (told: Told, is: (e: GameEvent) => boolean): number => told.events.find(({ e }) => is(e))?.t ?? Infinity
const walls = (at: Vec2): number | undefined => floorBelow(dug, at.x, at.z)

describe('a pair is after him, and he is in under an arch', () => {
  it('whose bars he has wound up: one of the two comes in after him, heard before it is seen, and growls before it bites', () => {
    const told = goes(chased(1), 22, 14), nosed = first(told, (e) => e.kind === 'prowl' && e.what === 'sniff'), growl = first(told, (e) => e.kind === 'tell'), hurt = first(told, (e) => e.kind === 'hurt')
    expect(nosed).toBeLessThan(told.inAt - 2)
    expect(told.inAt).toBeLessThan(12)
    expect(growl).toBeGreaterThan(told.inAt)
    // He stood still for it: it has him, and not before its growl has had its seconds.
    expect(hurt).toBeLessThan(22)
    expect(hurt - growl).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlSeenSeconds)
    expect(told.events.filter(({ e }) => e.kind === 'hurt')).toHaveLength(1)
  }, 120_000)

  it('it has done with him, and is out again by the way it came', () => {
    const told = goes(chased(1), 45, 14)
    expect(told.inFor).toBeGreaterThan(3)
    expect(below(told.act)).toEqual([])
    expect(told.act.breach.hits).toEqual(laid.breach.hits)
  }, 120_000)

  it('that are down: nobody comes in', () => {
    const told = goes(chased(0), 25, 14)
    expect(told.inFor).toBe(0)
    expect(first(told, (e) => e.kind === 'hurt')).toBe(Infinity)
  }, 120_000)

  it('who runs is not come up with, and the other of the two stays at the head of the ramp', () => {
    const told = goes(chased(1), 14, 200, { sprint: true })
    expect(told.inAt).toBeLessThan(12)
    expect(first(told, (e) => e.kind === 'hurt')).toBe(Infinity)
    expect(below(told.act).length).toBeLessThan(2)
    const head = openWays(level, told.act.breach.rooms)[0]!.head
    expect(its(told.act).some((a) => distance(a.at, head) < 5)).toBe(true)
  }, 120_000)

  it('gone from the tunnel by a door that is shut behind him, he is followed no farther', () => {
    const half = oneIn(chased(1)), way = level.rooms![0]!.ways[0]!
    expect(below(half)).toHaveLength(1)
    let act: BreachAct = { ...half, breach: { ...half.breach, player: { ...half.breach.player, underground: way.id, at: way.at } } }
    for (let k = 0; k < 30 * TICK_HZ; k++) act = stepNight(act, IDLE_INPUT).act
    expect(below(act)).toEqual([])
    expect(act.breach.hurt).toBeUndefined()
  }, 120_000)

  it('what is too tall for the tunnel does not come in', () => {
    expect(goes(chased(1, 'dilophosaurus'), 20, 14).inFor).toBe(0)
  }, 120_000)
})

it('down there it goes where there is a floor, and never through a wall', () => {
  let act = chased(1), came = 0
  for (let k = 0; k < 16 * TICK_HZ; k++) {
    const next = stepNight(act, IDLE_INPUT)
    act = next.act
    // In the tunnel, or at him from the sill of it.
    came += below(act).length + next.events.filter((e) => e.kind === 'hurt').length
    for (const a of its(act)) if ((a.feet ?? 0) < groundAt(level, a.at) - 1) expect(walls(a.at), `${k}`).toBeDefined()
  }
  expect(came).toBeGreaterThan(0)
}, 120_000)

// 2026-12-31: on the sill it was moved off him by a hand's breadth, was in the tunnel no more, and growled ten times a second.
it('at him who stands right behind the arch it growls once and bites, from the sill', () => {
  const told = goes(chased(1), 12, 0), growls = told.events.filter(({ e }) => e.kind === 'tell')
  expect(growls.length).toBeGreaterThan(0)
  expect(growls.length).toBeLessThan(3)
  expect(first(told, (e) => e.kind === 'hurt') - growls[0]!.t).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlSeenSeconds)
}, 120_000)

it('he can shoot it down there, over it all the fences and walls of the ground above', () => {
  let act = goes(chased(1), 6, 14).act
  // His gun as he has it after the landing's desk: loaded.
  act = { ...act, breach: { ...act.breach, rounds: 5, armed: true, hands: { ...act.breach.hands!, chambers: act.breach.hands!.chambers.map(() => 'live' as const) } } }
  const events: GameEvent[] = []
  for (let k = 0; k < 6 * TICK_HZ && !events.some((e) => e.kind === 'shot' && e.hit !== null); k++) {
    const p = act.breach.player, a = below(act)[0], gap = a === undefined ? Infinity : distance(a.at, p.at)
    const next = stepNight(act, a === undefined || gap > 9 ? IDLE_INPUT : { ...IDLE_INPUT, aim: true, yawDelta: turn(Math.atan2(p.at.x - a.at.x, p.at.z - a.at.z) - p.yaw), pitchDelta: Math.atan2((a.feet ?? 0) + 0.9 - ((p.feet ?? 0) + 1.6), gap) - p.pitch, fire: k % 8 < 3 })
    act = next.act
    events.push(...next.events)
  }
  expect(events.some((e) => e.kind === 'shot' && e.hit !== null)).toBe(true)
  for (const a of act.breach.actors) if (a.pack === pack && a.mode === 'dead') expect(Math.abs((a.feet ?? 0) - walls(a.at)!)).toBeLessThan(0.3)
}, 120_000)

it('it comes in by the round door of a pen whose animal is out, down the stair behind it, as well', () => {
  const at = firstWith(5, (n) => {
    const isle = playIsle(n, landingZoo(n), 'sensible', 14, { keepers: 'tunnel' }).isle, j = startJourney(isle)
    for (const [k, area] of j.areas.entries()) {
      const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }), door = act.level.land?.below?.doors.find((d) => d.open === true)
      const free = act.level.prowl?.rounds.find((r) => r.pen === undefined && act.breach.actors.some((a) => a.pack === r.pack && a.kind === 'velociraptor'))
      if (door !== undefined && free !== undefined) return { act, door, pack: free.pack }
    }
    return null
  }, 24, 'a zone with the round door of an empty pen and raptors that walk free')
  const { level: l, breach: b } = at.act, net = tunnelNet(l)!, way = openWays(l, b.rooms).find((w) => w.key === `below:door:${at.door.pen}`)!, floor = (p: Vec2): number | undefined => floorBelow(l.land!.below, p.x, p.z)
  const by = add(at.door.at, scale(at.door.out, 9)), start = openNear(l, 'small', { ...by, y: groundAt(l, by) }, 6)!, far = net.at.filter((p) => tunnelMetres(l, p, way.inside) < 16).reduce((a, c) => (tunnelMetres(l, c, way.inside) > tunnelMetres(l, a, way.inside) ? c : a))
  let k = 0, told = 0, inside = 0, bitten = false
  let act: BreachAct = { ...at.act, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...b.headline, phase: 'away' }, actors: b.actors.map((a) => (a.pack === at.pack ? { ...a, at: { x: start.x + k++ * 1.2, z: start.z }, feet: start.y, mode: 'stalk' as const } : { ...a, mode: 'dead' as const })),
    prowl: b.prowl!.map((x) => (x.pack === at.pack ? { ...x, knows: 'coming' as const, since: tickOf(2900), hadYou: tickOf(2999), sure: 1, sensed: { ...at.door.at, y: at.door.y } } : x)), player: { ...b.player, at: { x: way.inside.x, z: way.inside.z }, feet: way.inside.y, yaw: 0, pitch: 0, underground: null, inside: null, sprintLeft: 6 } } }
  for (let t = 0; t < 40 * TICK_HZ; t++) {
    const p = act.breach.player, to = onwardInTunnel(l, p.at, far, 1.2), next = stepNight(act, distance(p.at, far) < 1 ? IDLE_INPUT : { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(Math.atan2(p.at.x - to.x, p.at.z - to.z) - p.yaw) })
    act = next.act
    for (const a of act.breach.actors) if (a.pack === at.pack && inATunnel(l, a)) { inside++; expect(floor(a.at)).toBeDefined() }
    if (!bitten) told += next.events.filter((e) => e.kind === 'tell').length
    bitten ||= next.events.some((e) => e.kind === 'hurt')
  }
  expect(inside).toBeGreaterThan(TICK_HZ)
  expect(told).toBeGreaterThan(0)
  expect(bitten).toBe(true)
  expect(act.breach.actors.some((a) => a.pack === at.pack && inATunnel(l, a))).toBe(false)
}, 240_000)

// 2026-12-31: in fourteen whole nights nothing came in, for whoever only heard him in there stopped before an arch that stood open.
it('a pair that hears him in there by an open arch and looks for him goes in to where it heard him; with the bars down it stays outside', () => {
  const looks = (bars: number): Told => { const c = chased(bars), b = c.breach; return goes({ ...c, breach: { ...b, actors: b.actors.map((a) => (a.pack === pack ? { ...a, mode: 'prowl' as const } : a)), prowl: b.prowl!.map((x) => { if (x.pack !== pack) return x; const { hadYou: _h, ...rest } = x; return { ...rest, knows: 'searching' as const, since: tickOf(2990), sure: 0.3, until: tickOf(3600), sensed: { ...foot, y: b.player.feet! } } }) } }, 20, 3) }
  expect(looks(1).inFor).toBeGreaterThan(0.5)
  expect(looks(0).inFor).toBe(0)
}, 120_000)

/**
 * new-1 had two behind him at his work for four and a half seconds, far-1 one for five: "I felt it had been told to wait". It comes on and bites there, after its growl; and where that bite would be the end of him it warns him as ever. The work was a hatch's
 * wheel once, and is the winch of an arch now; till one could come in behind him there was nobody to do it.
 */
it('one that is in there with him bites him at the winch of another arch within some seconds, its growl first; not so soon where it would be his death', () => {
  const other = dug.mouths[1]!, him = add(other.at, scale(other.out, -1.1)), way = openWays(level, { arches: dug.mouths.map((_, i) => (i === 0 ? 1 : 0)) })[0]!, its_ = tunnelNet(level)!.at.reduce((p, q) => (Math.abs(tunnelMetres(level, q, him) - 9) < Math.abs(tunnelMetres(level, p, him) - 9) ? q : p))
  const bitten = (more: Partial<BreachAct['breach']>): { readonly after: number; readonly growled: number } => {
    const c = chased(1), who = its(c)[0]!.id, t = c.breach.tick
    let act: BreachAct = { ...c, breach: { ...c.breach, ...more, rooms: { ...c.breach.rooms!, arches: dug.mouths.map((_, i) => (i === 0 ? 1 : 0)) }, player: { ...c.breach.player, at: him, feet: floorBelow(dug, him.x, him.z)!, yaw: Math.atan2(-other.out.x, -other.out.z) },
      actors: c.breach.actors.map((a) => (a.id === who ? { ...a, at: { x: its_.x, z: its_.z }, feet: its_.y } : a)), prowl: c.breach.prowl!.map((x) => (x.pack === pack ? { ...x, inside: { by: way.key, who, since: t, sets: t, nosed: t, went: t } } : x)) } }
    let growled = -1
    for (let i = 0; i < 12 * TICK_HZ; i++) {
      const next = stepNight(act, { ...IDLE_INPUT, use: true })
      act = next.act
      if (growled < 0 && next.events.some((e) => e.kind === 'tell')) growled = i
      if (next.events.some((e) => e.kind === 'hurt' || e.kind === 'guardSaves' || (e.kind === 'hit' && e.hit.takenBy === 'player'))) return { after: i / TICK_HZ, growled: (i - growled) / TICK_HZ }
    }
    return { after: Infinity, growled: Infinity }
  }
  const well = bitten({}), last = bitten({ hurt: { at: tickOf(2000) } as never, withYou: [] })
  expect(well.after).toBeLessThan(4.5)
  expect(well.growled).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlSeenSeconds)
  expect(last.after).toBeGreaterThan(well.after + 0.8)
}, 120_000)

// 2026-12-31: whatever was in a tunnel with nothing to hunt was sent out of it. Compies get in by themselves, and where every way was shut they stood there like posts in a hunter's pose, metres before him.
it('a compy that is in a tunnel goes about it as anywhere, and is made no hunter of', () => {
  const { act, compy } = firstWith(5, (n) => {
    const isle = playIsle(n, landingZoo(n), 'sensible', 14, { keepers: 'tunnel' }).isle, j = startJourney(isle)
    for (const [k, area] of j.areas.entries()) {
      const there = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }), one = there.breach.actors.find((a) => a.kind === 'compy')
      if (one !== undefined && (tunnelNet(there.level)?.at.length ?? 0) > 60) return { act: there, compy: one }
    }
    return null
  }, 24, 'a zone with compies and some sixty places of tunnel')
  const net = tunnelNet(act.level)!.at, at = net[net.length >> 1]!, by = net.reduce((p, q) => (Math.abs(tunnelMetres(act.level, q, at) - 6) < Math.abs(tunnelMetres(act.level, p, at) - 6) ? q : p)), b = act.breach
  let now: BreachAct = { ...act, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...b.headline, phase: 'away' }, actors: b.actors.map((a) => (a.id === compy.id ? { ...a, at: { x: at.x, z: at.z }, feet: at.y } : { ...a, mode: 'dead' as const })), player: { ...b.player, at: { x: by.x, z: by.z }, feet: by.y, yaw: 0, pitch: 0, underground: null, inside: null } } }
  expect(inATunnel(act.level, now.breach.actors[compy.id]!)).toBe(true)
  for (let k = 0; k < 5 * TICK_HZ; k++) { now = stepNight(now).act; expect(now.breach.actors[compy.id]!.mode, `${k}`).not.toBe('prowl') }
}, 240_000)

it('one he has only hurt down there goes out again by the way that stands open', () => {
  const act = oneIn(chased(1)), one = below(act)[0]!
  let now: BreachAct = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => (a.id === one.id ? { ...a, pack: null, grazed: { where: 'tail' as const, at: act.breach.tick, times: 1, drops: [], away: { pack, does: 'runs' as const, since: act.breach.tick, gun: act.breach.player.at, back: tickOf(90000) } } } as Actor : a)) } }
  for (let k = 0; k < 14 * TICK_HZ; k++) now = stepNight(now).act
  expect(inATunnel(level, now.breach.actors[one.id]!)).toBe(false)
  expect(now.breach.hurt).toBeUndefined()
}, 120_000)
