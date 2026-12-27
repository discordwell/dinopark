/**
 * Unit `breach-animals`. What the motor of his gondola calls (R294; FOLLOWS in src/core/data/ownNight.ts): a pair that goes by the hum, on the
 * ground under the cabin, whoever is in it or nobody. It knows no more of him than its eyes have over the cabin's side (prowl.ts `eyesOn`).
 * `followCables` turns the pairs' minds, after they have thought and before they move; `followOn` moves one of such a pair.
 */
import type { Actor, AnimalTickInput, BreachEvent } from '../../../contract/breach.ts'
import type { PackId, Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { PairMind, Prowling } from '../../../contract/prowl.ts'
import { noseOf } from '../../data/animals.ts'
import { CABLE_HEARD, FOLLOWS as F } from '../../data/ownNight.ts'
import { UNDER } from '../../data/chair.ts'
import { JEEP } from '../../data/journey.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { TICK_HZ } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { add, distance, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { feetOf, groundAt, spotOf } from '../../ground/world.ts'
import { fitOf, HUNTER, openNear, wayBetween } from '../../ground/ways.ts'
import { tickOf } from '../../ids.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { roundOf, yawOf } from './prowlRounds.ts'
import { MOTOR_LINE } from '../../journey/jeepCalls.ts'

/** A cabin whose motor runs, or that hangs dead: where it is, and by which stair whoever is in it comes down. */
export interface Hum {
  readonly line: number
  readonly at: Spot
  /** Toward its door, a unit step. */
  readonly side: Vec2
  readonly moves: boolean
  /** The motor is heard this far off; 0: it is dead. */
  readonly metres: number
  readonly stair: Vec2
  /** He is in it. */
  readonly his: boolean
  /** R402: the high land's, which nothing gets in at however low it hangs (breach/underChair.ts has what it does there); and `lets`: what stood under it has had enough of it, and goes. */
  readonly lift?: true
  readonly lets?: true
}

const EPSILON = 1e-9
type Pairs = ReadonlyMap<PackId, readonly Actor[]>
const near = (pair: readonly Actor[] | undefined, p: Vec2): number => Math.min(Infinity, ...(pair ?? []).map((a) => distance(a.at, p)))
/** What a mind that goes by the hum keeps of what it was about. */
function follows(m: PairMind, tick: Tick, line: number, at: Spot): PairMind {
  const { until: _u, stands: _s, visits: _v, guards: _g, heading: _h, ...rest } = m
  return { ...rest, knows: 'following', since: tick, follows: { line, at }, sure: Math.min(m.sure, 0.9) }
}
function lets(m: PairMind, knows: PairMind['knows'], tick: Tick): PairMind {
  const { follows: _f, ...rest } = m
  return { ...rest, knows, since: tick }
}

/** One tick of who goes by the hum. */
export function followCables(level: BreachLevel, input: Pick<AnimalTickInput, 'tick' | 'player' | 'hums'>, minds: readonly PairMind[], pairs: Pairs, eyes: ReadonlySet<number>, events: BreachEvent[]): readonly PairMind[] {
  const { tick, player } = input, hums = input.hums ?? []
  if (hums.length === 0 && !minds.some((m) => m.follows !== undefined)) return minds
  const say = (m: PairMind, a: Actor | undefined, what: Extract<BreachEvent, { kind: 'prowl' }>['what']): void => { if (a !== undefined) events.push({ kind: 'prowl', pack: m.pack, actor: a.id, at: a.at, what }) }
  const free = (m: PairMind): boolean => roundOf(level, m.pack)!.pen === undefined && (pairs.get(m.pack)?.length ?? 0) > 0 && !pairs.get(m.pack)!.some((a) => a.busy !== undefined || (a.standoff ?? 0) < 0)
  /** Over anything it could come up to: a bound's height over its feet. */
  const outOfReach = (m: PairMind): boolean => hums.some((h) => h.his && h.lift === true) || player.up !== undefined && pairs.get(m.pack)!.every((a) => feetOf(level, player) - feetOf(level, a) > HEIGHTS.bound.most)
  const next = minds.map((m): PairMind => {
    if (m.follows?.line === MOTOR_LINE) return m
    if (m.knows !== 'following') {
      const calm = m.follows === undefined ? m : lets(m, m.knows, m.since)
      // One that comes at him while he hangs over it goes along under him.
      const over = m.knows === 'coming' && free(m) && outOfReach(m) ? hums.find((h) => h.his) : undefined
      return over === undefined ? calm : { ...follows(m, tick, over.line, over.at), follows: { line: over.line, at: over.at, saw: true } }
    }
    const pair = pairs.get(m.pack) ?? [], lead = pair[0]
    const hum = hums.find((h) => h.line === m.follows!.line), sees = pair.some((a) => eyes.has(a.id))
    let f = m.follows!
    if (hum?.lets === true) return { ...lets(m, 'givingUp', tick), ...(lead === undefined ? {} : { senser: lead.id }), wary: tickOf((tick as number) + Math.round(UNDER.leaves * TICK_HZ)) }
    if (hum !== undefined && (hum.moves || hum.metres === 0)) {
      const { waits: _w, until: _t, ...on } = f
      f = { ...on, at: hum.at, side: hum.side }
    } else if (f.waits === undefined) {
      // It has come in, or stopped: by the stair, a little way off, for so long.
      const stair = hum?.stair ?? level.own!.lines![f.line]!.stations.map((s) => s.stair.foot).sort((a, b) => distance(a, f.at) - distance(b, f.at))[0]!
      const off = sub(stair, f.at), l = distance(stair, f.at) || 1, k = f.rank ?? 0, along = (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2) * F.rankMetres
      const to = add(add(stair, scale(off, F.waitsMetres / l)), scale({ x: -off.z, z: off.x }, along / l))
      f = { ...f, waits: openNear(level, fitOf(lead?.kind ?? 'velociraptor'), { ...to, y: groundAt(level, to) }, 6) ?? { ...stair, y: groundAt(level, stair) }, until: tickOf((tick as number) + Math.round((f.saw === true ? F.sawSeconds : F.waitSeconds) * TICK_HZ)) }
    }
    if (sees && m.sure >= 1 - EPSILON) {
      const seer = pair.find((a) => eyes.has(a.id))!
      if (player.up === undefined && !outOfReach(m)) { say(m, seer, 'bark'); return { ...lets(m, 'coming', tick), senser: seer.id, sure: 1 } }
      if (f.saw !== true) { say(m, seer, 'bark'); f = { ...f, saw: true } }
    }
    if (f.until !== undefined && tick >= f.until) { say(m, lead, 'givesUp'); return { ...lets(m, 'givingUp', tick), ...(lead === undefined ? {} : { senser: lead.id }), wary: tickOf((tick as number) + Math.round(PROWLERS.curious.warySeconds * TICK_HZ)) } }
    if (((tick as number) - (m.since as number)) % Math.round(F.callSeconds * TICK_HZ) === Math.round(F.callSeconds * TICK_HZ * 0.4)) say(m, lead, Math.floor(((tick as number) - (m.since as number)) / (F.callSeconds * TICK_HZ)) % 2 === 0 ? 'contact' : 'casts')
    return { ...m, follows: f }
  })
  // Each pair that goes by one cabin keeps a few steps behind those that did before it.
  next.forEach((m, k) => {
    if (m.follows === undefined || m.follows.rank !== undefined) return
    const taken = next.flatMap((o, i) => (i !== k && o.follows?.line === m.follows!.line && o.follows.rank !== undefined ? [o.follows.rank] : []))
    let rank = 0
    while (taken.includes(rank)) rank++
    next[k] = { ...m, follows: { ...m.follows, rank } }
  })
  for (const h of hums) {
    if (h.metres === 0 || !h.moves) continue
    // R402: what has just let the high land's cabin be is not called back to it by a crank wound low.
    const heard = (m: PairMind): boolean => !(h.lift === true && h.metres <= UNDER.heard.quietly && m.wary !== undefined && m.wary > tick) && (m.knows === 'unaware' || m.knows === 'curious' || m.knows === 'searching' || m.knows === 'givingUp') && free(m)
    const after = next.find((m) => m.knows === 'following' && m.follows!.line === h.line && m.follows!.waits === undefined)
    const by = next.map((m, k) => ({ m, k, d: near(pairs.get(m.pack), h.at) })).filter((x) => heard(x.m) && x.d <= h.metres).sort((x, y) => x.d - y.d || x.m.pack - y.m.pack)[0]
    if (after === undefined) {
      if (by === undefined) continue
      say(by.m, pairs.get(by.m.pack)![0], 'huh')
      next[by.k] = follows(by.m, tick, h.line, h.at)
    } else if (h.his && after.follows!.saw === true && after.follows!.second !== true) {
      // It has seen him up there, and said so: the next one goes to where he has to come down.
      const other = next.map((m, k) => ({ m, k, d: near(pairs.get(m.pack), h.stair) })).filter((x) => x.m.knows === 'unaware' && x.m.visits === undefined && free(x.m) && x.d <= CABLE_HEARD.horn).sort((x, y) => x.d - y.d || x.m.pack - y.m.pack)[0]
      const k = next.indexOf(after)
      next[k] = { ...after, follows: { ...after.follows!, second: true } }
      if (other !== undefined) {
        const { stands: _s, ...rest } = other.m, at = openNear(level, fitOf(pairs.get(other.m.pack)![0]!.kind), { ...h.stair, y: groundAt(level, h.stair) }, F.secondMetres) ?? { ...h.stair, y: groundAt(level, h.stair) }
        next[other.k] = { ...rest, visits: { at, by: tickOf((tick as number) + Math.round((other.d / PROWLERS.visits.pace + 60) * TICK_HZ)) } }
      }
    }
  }
  return next
}

/**
 * The places about a jeep that stands, each its own one's, the best first: by its sides, then round it a few metres off. Where there was no room by its side two of different pairs
 * took the same place next to it, one body with two heads (by hand on the road, 2026-12-24).
 */
export function placesAt(level: BreachLevel, a: Pick<Actor, 'kind'>, jeep: Vec2, side: Vec2): readonly Spot[] {
  const long = { x: side.z, z: -side.x }, wide = JEEP.half.wide + noseOf(a.kind) + 0.1, out: Spot[] = []
  const by = [0, 1.6, -1.6].flatMap((along) => [wide, -wide].map((off) => add(jeep, add(scale(side, off), scale(long, along)))))
  const round = [5.5, 7.5].flatMap((metres) => Array.from({ length: 12 }, (_, k) => add(jeep, add(scale(side, exact.cos((k * Math.PI) / 6) * metres), scale(long, exact.sin((k * Math.PI) / 6) * metres)))))
  for (const p of [...by, ...round]) {
    const at = openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 0.5)
    if (at !== null && out.every((o) => distance(o, at) >= 1.4)) out.push(at)
  }
  return out
}

/** One tick of one of a pair that goes by the hum; `walk` takes it a step down a way (prowl.ts `down`). */
export function followOn(level: BreachLevel, a: Actor, mind: PairMind, i: number, tick: Tick, walk: (a: Actor, way: readonly Spot[], pace: number) => { readonly a: Actor; readonly way: readonly Spot[] }, turn: (from: number, to: number) => number): Actor {
  // Drawn in to his window it runs with its head there, level with it, and not somewhere ahead by the bonnet: whoever is bitten has it before his eyes.
  const c = mind.follows!.close
  if (c !== undefined && c.actor === a.id) {
    const d = sub(a.at, c.at), along = d.x * c.ahead.x + d.z * c.ahead.z, right = { x: -c.ahead.z, z: c.ahead.x }, hand = d.x * right.x + d.z * right.z >= 0 ? 1 : -1, off = Math.abs(d.x * right.x + d.z * right.z)
    const want = JEEP.sill.head - noseOf(a.kind), pace = Math.max(Math.min(2, c.pace - 1), Math.min(JEEP.sill.most, c.pace + (want - along) * 2.2)), near = off + Math.max(-0.12, Math.min(0.12, JEEP.sill.near - off))
    const to = add(add(c.at, scale(c.ahead, along + pace / TICK_HZ)), scale(right, hand * near)), y = groundAt(level, to)
    return { ...a, at: { x: to.x, z: to.z }, feet: y, facing: yawOf({ x: 0, z: 0 }, c.ahead), mode: 'prowl', timer: 0, /* its head up, at him */ prowl: { does: 'looks', since: a.prowl?.does === 'looks' ? a.prowl.since : tick, stage: 3 } }
  }
  // At a jeep that has stopped its head is at its side, and not in it: 1.5 m from its middle it stood with its head through to the other door (far-3, 2026-12-23).
  // One of them on each side of the cabin's way, where whoever looks over its side has it under his eyes.
  const f = mind.follows!, beside = f.near === true ? JEEP.half.wide + noseOf(a.kind) + 0.1 : f.pace === undefined ? F.besideMetres : JEEP.calls.beside, to = f.waits ?? (f.side === undefined ? f.at : add(f.at, add(scale(f.side, i % 2 === 0 ? beside : -beside), scale({ x: f.side.z, z: -f.side.x }, (f.rank ?? 0) * (f.pace === undefined ? F.rankMetres : f.near === true ? 1.6 : 0)))))
  const inMode = (x: Actor, prowl: Prowling): Actor => ({ ...x, mode: 'prowl', timer: 0, prowl })
  const since = (does: Prowling['does']): Tick => (a.prowl?.does === does ? a.prowl.since : tick)
  const gap = distance(a.at, to), stops = f.near === true ? 0.4 : f.pace !== undefined ? 0.9 : f.waits === undefined ? F.stopsMetres + i * 2 : 1.2 + i * 2.2
  if (gap <= stops) return inMode({ ...a, facing: turn(a.facing, yawOf(a.at, f.at)) }, { does: 'looks', since: since('looks'), stage: 3 })
  const pace = f.pace ?? (gap > F.pace.farMetres ? F.pace.far : F.pace.near)
  let way = a.prowl?.way ?? []
  // It goes by its ears: where the hum is now, asked once a second. A way it has not got (`[]`) is not asked for again before that: asked
  // every tick, it was 40 ms of each one while a pen lay between them (2026-12-23).
  if (a.prowl?.way === undefined || ((tick as number) + (a.id as number) * 7) % (f.pace === undefined ? TICK_HZ : TICK_HZ / 3) === 0) {
    const own = f.near === true && f.side !== undefined ? placesAt(level, a, f.at, f.side)[(f.rank ?? 0) * 2 + i] : undefined
    const p = own ?? openNear(level, fitOf(a.kind), { x: to.x, z: to.z, y: groundAt(level, to) }, 7)
    way = p === null ? [] : (wayBetween(level, HUNTER(a.kind), spotOf(level, a), p, PROWLERS.looksFor)?.at.slice(1) ?? [])
  }
  if (way.length === 0) return inMode({ ...a, facing: turn(a.facing, yawOf(a.at, to)) }, { does: 'looks', since: since('looks'), stage: 3, way: [] })
  const on = walk(a, way, pace), does = pace > F.pace.near ? 'goes' : 'walks'
  return inMode(on.a, { does, since: since(does), way: on.way })
}
