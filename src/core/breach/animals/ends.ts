/**
 * Unit `breach-animals`. How a pair leaves off that has nothing of him any more (`End`, 2026-12-24, PROWLERS.ends). Until then it was one thing, a snort or the long call and
 * home, and by the third time he knew that it was over. Now it goes round and stands where he comes out, or walks off and is back, or calls the other, lies down, noses along
 * his way, or goes: which, by the place, by what the last one he heard or saw did, and by the night's own chance. Each is heard for what it is by one who listens. They go by
 * where they last had him, the way he was going then, and his scent. `leavesOff` chooses, `thinkEnds` takes it leg by leg, `endOn` moves one of the pair.
 */
import type { Actor, BreachEvent, PlayerState, TrailPoint } from '../../../contract/breach.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { Does, End, EndLeg, PairMind, Prowling } from '../../../contract/prowl.ts'
import { BINDING } from '../../data/ownHands.ts'
import { AGAIN, KNOWS_HIM as K, PROWLERS, TEMPERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { distance, type Bounds, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { fitOf, footingOf, HUNTER, openNear, shutIn, walksRound, wayBetween, type Gait } from '../../ground/ways.ts'
import { feetOf, groundAt, spotOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { createRng } from '../../rng.ts'
import { within } from '../roomPlace.ts'
import type { AfterBite } from './temper.ts'
import { yawOf } from './prowlRounds.ts'

const E = PROWLERS.ends
const DEGREES = Math.PI / 180
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const after = (t: Tick, seconds: number): Tick => tickOf((t as number) + ticks(seconds))
const off = (p: Vec2, yaw: number, metres: number): Vec2 => ({ x: p.x - exact.sin(yaw) * metres, z: p.z - exact.cos(yaw) * metres })
const between = (a: number, b: number): number => Math.abs(exact.atan2(exact.sin(a - b), exact.cos(a - b)))
const ENDS: readonly End[] = ['rounds', 'returns', 'calls', 'lies', 'trails', 'gone']

/** The last end of the night he could hear or see, whichever pair's it was. */
export const lastEnd = (minds: readonly PairMind[]): PairMind['ended'] =>
  minds.reduce<PairMind['ended']>((best, m) => (m.ended !== undefined && (best === undefined || (m.ended.at as number) > (best.at as number)) ? m.ended : best), undefined)

// ---------------------------------------------------------------- his way, as a nose has it

/** His way as he walks on: a point a metre, gone where he goes through water, below, or off the ground. */
/** `bleeds`: a drop of his lies at every other point (R372), and more of it is kept. */
export function trailOf(level: BreachLevel, trail: readonly TrailPoint[], you: PlayerState, bleeds = false): readonly TrailPoint[] {
  const holds = you.underground === null && you.inside === null && you.up === undefined && you.jeep === undefined && footingOf(level, you.at, feetOf(level, you)) !== 'water'
  if (!holds) return trail.length === 0 ? trail : []
  const last = trail.at(-1)
  if (last !== undefined && distance(last.at, you.at) < 1) return trail
  const seq = (last?.seq ?? 0) + 1
  return [...trail, { seq, at: you.at, ...(bleeds && seq % BINDING.drops.every === 0 ? { blood: true as const } : {}) }].slice(-(bleeds || trail.some((p) => p.blood) ? BINDING.drops.points : E.trailPoints))
}

/** What of his way leads on from `from`, over ground that keeps it. */
function scentFrom(level: BreachLevel, trail: readonly TrailPoint[], from: Spot, metres?: number): readonly Spot[] {
  const near = trail.reduce<{ k: number; d: number }>((best, p, k) => { const d = distance(p.at, from); return d <= best.d ? { k, d } : best }, { k: -1, d: 3.5 })
  if (near.k < 0) return []
  const out: Spot[] = [], bled = (k: number): boolean => trail.slice(Math.max(0, k - 2), k + 3).some((p) => p.blood === true)
  for (const [i, p] of trail.slice(near.k, near.k + (metres ?? (bled(near.k) ? E.blood.metres : E.trailMetres))).entries()) {
    const at = { x: p.at.x, z: p.at.z, y: groundAt(level, p.at) }, ground = footingOf(level, p.at, at.y)
    if (((ground === 'paving' || ground === 'planks') && !bled(near.k + i)) || (out.length > 0 && distance(out.at(-1)!, at) > 3)) break
    out.push(at)
  }
  return out
}
/** Up his way from where it stands to so near his last steps; null where that is broken. */
function upHisWay(level: BreachLevel, trail: readonly TrailPoint[], from: Spot): Spot | null {
  const all = scentFrom(level, trail, from, trail.length), last = all.at(-1), his = trail.at(-1)
  return last === undefined || his === undefined || distance(last, his.at) > 1.5 ? null : (all.findLast((p) => distance(p, his.at) >= E.comesMetres) ?? null)
}

// ---------------------------------------------------------------- which

export interface EndNow {
  readonly tick: Tick
  /** The one that leads first. */
  readonly pair: readonly Actor[]
  readonly pen: Bounds | null
  readonly trail: readonly TrailPoint[]
  readonly say: (a: Actor, what: Extract<BreachEvent, { kind: 'prowl' }>['what']) => void
  /** Another calm pair near enough to be called over. */
  readonly other: boolean
  /** R431: the way he looks. */
  readonly look?: number
}

type Order = Omit<EndLeg, 'how' | 'from' | 'lead' | 'leg' | 'since'>
const hunter = (a: Actor): Gait => HUNTER(a.kind)
const stand = (does: readonly Does[], tick: Tick, seconds: number): Order => ({ to: [null, null], does, until: after(tick, seconds) })
/** Beside a place, for the other of the two, and a little behind it (536: side by side they were one drawn over the other). */
const beside = (level: BreachLevel, a: Actor, at: Spot, from: Vec2): Spot => { const p = off(off(at, yawOf(from, at) + Math.PI / 2, E.besideMetres), yawOf(at, from), E.behindMetres); return openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 2) ?? at }

/** Where he comes out, as far as they can think: open ground on the far side of where they lost him, the way he was going, on a way before off it. */
function outBy(level: BreachLevel, a: Actor, from: Spot, heading: Vec2 | undefined): Spot | null {
  const walk = walksRound(level, hunter(a), from, E.outWalkMetres), own = yawOf(from, a.at), goes = heading === undefined ? null : exact.atan2(-heading.x, -heading.z)
  let best: { readonly at: Spot; readonly score: number } | null = null
  for (const metres of E.outMetres) for (let k = 0; k < 24; k++) {
    const p = off(from, (k * Math.PI) / 12, metres), at = openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 1)
    if (at === null || shutIn(level, at) !== shutIn(level, a.at) || walk(at) > E.outWalkMetres || between(yawOf(from, at), own) < E.roundDegrees * DEGREES) continue
    const ground = footingOf(level, at, at.y), score = (goes === null ? 0 : 2 * exact.cos(between(yawOf(from, at), goes))) + (ground === 'paving' || ground === 'gravel' || ground === 'earth' ? 1 : 0) - Math.abs(metres - 13) * 0.1 - (k % 5) * 0.01
    if (best === null || score > best.score) best = { at, score }
  }
  return best?.at ?? null
}

/** A place so far from `from`, some way round from `yaw`, that it can walk to; null: none. */
export function placeOff(level: BreachLevel, a: Actor, from: Spot, metres: number, yaws: readonly number[], most = 6000): Spot | null {
  for (const yaw of yaws) {
    const p = off(from, yaw, metres), at = openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 4)
    if (at !== null && shutIn(level, at) === shutIn(level, a.at) && wayBetween(level, hunter(a), spotOf(level, a), at, most)?.there === true) return at
  }
  return null
}

/** The first leg of an end; null: not from here. */
function begins(level: BreachLevel, how: Exclude<End, 'gone'>, m: PairMind, now: EndNow, from: Spot): Order | null {
  const { tick, pair, pen } = now, lead = pair[0]!, mate = pair[1]
  switch (how) {
    case 'rounds': {
      const at = pen !== null ? null : outBy(level, lead, from, m.heading)
      return at === null ? null : { to: [at, mate === undefined ? null : beside(level, mate, at, from)], does: ['listens', 'listens'], quick: true, wide: true }
    }
    case 'returns': {
      const own = yawOf(from, lead.at), at = pen !== null ? null : placeOff(level, lead, from, E.offMetres, [own, own + 0.6, own - 0.6])
      if (at === null) return null
      now.say(lead, 'givesUp')
      return { ...stand(['calls', 'listens'], tick, PROWLERS.givesUp.callSeconds), along: [at], off: yawOf(from, at) }
    }
    case 'calls':
      if (mate === undefined && !now.other) return null
      now.say(lead, 'calls')
      return stand(['listens', 'listens'], tick, mate === undefined ? E.waitsSeconds : E.answersSeconds)
    case 'lies': {
      now.say(lead, 'lies')
      const [least, most] = E.liesSeconds as [number, number]
      return stand(['lies', 'lies'], tick, least + ((lead.id as number) % 7) * ((most - least) / 6))
    }
    case 'trails': {
      const along = scentFrom(level, now.trail, from)
      return along.length < 6 || (pen !== null && !along.every((p) => within(p, pen))) ? null : { to: [along[0]!, null], does: ['sniffs', 'looks'], along }
    }
  }
}

/** Where he is by what a nose has of him: his own last steps, no farther off than it can have them; else where it last had him. */
const nosed = (level: BreachLevel, m: PairMind, now: EndNow): Spot => { const p = now.trail.at(-1)?.at, lead = now.pair[0]!; return p !== undefined && distance(p, lead.at) < TEMPERS.circle.knowsMetres ? { x: p.x, z: p.z, y: groundAt(level, p) } : (m.sensed ?? spotOf(level, lead)) }
/** A step on round him, always the same way about, its call before it. */
function circled(level: BreachLevel, now: EndNow, from: Spot): Order | null {
  const lead = now.pair[0]!, mate = now.pair[1], C = TEMPERS.circle, side = (lead.id as number) % 2 === 0 ? 1 : -1, own = yawOf(from, lead.at)
  const at = placeOff(level, lead, from, C.metres, [C.step, C.step + 0.45, C.step - 0.45].map((a) => own + side * a))
  if (at === null) return null
  now.say(lead, 'contact')
  return { to: [at, mate === undefined ? null : beside(level, mate, at, from)], does: ['looks', 'looks'], quick: true, wide: true }
}

/** R431: whether a place stands in his picture, he at `him` looking `look`. */
export const inHisPicture = (him: Vec2, look: number, p: Vec2): boolean => between(yawOf(him, p), look) < AGAIN.rings.picture * DEGREES
/** R431: one alone, a step to and fro behind him, out of his reach; its feet are heard, and now and again its call. */
function ringed(level: BreachLevel, now: EndNow, from: Spot, leg: number): Order | null {
  const lead = now.pair[0]!, W = AGAIN.rings, look = now.look ?? 0, side = ((lead.id as number) + leg) % 2 === 0 ? 1 : -1, back = look + Math.PI
  for (const metres of W.metres) for (const by of [side * W.sides[leg % W.sides.length]!, side * W.sides[0]!, -side * W.sides[0]!]) {
    const at = placeOff(level, lead, from, metres, [back + by], 1500)
    if (at === null || distance(at, lead.at) < 1.5) continue
    if (leg % W.calls === 0) now.say(lead, 'contact')
    return { to: [at], does: ['looks'], quick: true, wide: true, look, ...(inHisPicture(from, look, lead.at) ? { flits: true as const } : {}) }
  }
  return null
}
/** R431: it begins to go about behind him, or begins again as he has turned to it. Null: there is no way round him from here. */
export function goesRound(level: BreachLevel, m: PairMind, now: EndNow, him: Spot): PairMind | null {
  const order = ringed(level, now, him, 0)
  return order === null ? null : begun({ ...m, knows: 'ending', since: m.knows === 'ending' ? m.since : now.tick }, 'rings', him, now.pair[0]!, 0, now.tick, order)
}

/** R386: its own way once it has had its blood and run off (temper.ts). Null: from here it goes home. */
export function ownWay(level: BreachLevel, m: PairMind, now: EndNow, how: AfterBite): PairMind | null {
  const from = nosed(level, m, now)
  if (how === 'leaves') return fleesFrom(level, m, now, from)
  const order = how === 'circles' ? circled(level, now, from) : begins(level, how === 'waits' ? 'rounds' : 'returns', { ...m, sensed: from }, now, from)
  return order === null ? null : begun({ ...m, knows: 'ending', since: now.tick }, how, from, now.pair[0]!, 0, now.tick, order)
}

/** R386: one alone, whose other has fallen at `dead`: off out of that gun's way, then back to the one that lies there. `gun`: where it fired. Null: there is no way off. */
export function goesBackTo(level: BreachLevel, m: PairMind, now: EndNow, dead: Vec2, gun: Spot): PairMind | null {
  const lead = now.pair[0]!, S = TEMPERS.stays, away = yawOf(gun, lead.at), off_ = placeOff(level, lead, spotOf(level, lead), S.offMetres, [away, away + 0.7, away - 0.7])
  const p = off(dead, yawOf(gun, dead), S.besideMetres), by = openNear(level, fitOf(lead.kind), { ...p, y: groundAt(level, p) }, 2)
  return off_ === null || by === null ? null : begun({ ...m, knows: 'ending', since: now.tick }, 'mourns', gun, lead, 0, now.tick, { to: [off_, null], does: ['listens', 'listens'], quick: true, along: [by] })
}

/** Where he stands now, for one that goes up to him: his last steps; else where it found him. */
const hisPlace = (level: BreachLevel, m: PairMind, now: EndNow): Spot => { const p = now.trail.at(-1)?.at, was = m.ends?.from; return p !== undefined && (was === undefined || distance(p, was) < 12) ? { x: p.x, z: p.z, y: groundAt(level, p) } : (was ?? spotOf(level, now.pair[0]!)) }
/** Up to him, the other a little off. Null: it does not come to him from where it stands. */
function upToHim(level: BreachLevel, lead: Actor, mate: Actor | undefined, him: Spot): Order | null {
  const by = (a: Actor, metres: number, turn: number): Spot | null => { const p = off(him, yawOf(him, a.at) + turn, metres); return openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 1.8) }
  // Not onto him, and not where something stands between them; straight up to him, or a little round.
  const at = [0, 0.5, -0.5, 1, -1].map((turn) => by(lead, K.comesMetres, turn)).find((p): p is Spot => p !== null && distance(p, him) > 1.7 && distance(p, him) < K.comesMetres + 1.2 && wayBetween(level, hunter(lead), spotOf(level, lead), p, 6000)?.there === true)
  return at === undefined ? null : { to: [at, mate === undefined ? null : by(mate, K.besideMetres, 0.5)], does: ['looks', 'looks'] }
}
/** 266 (knowsHim.ts): it knows him, and comes to look at him. */
export function greets(level: BreachLevel, m: PairMind, now: EndNow, him: Spot): PairMind | null {
  const order = upToHim(level, now.pair[0]!, now.pair[1], him)
  return order === null ? null : begun({ ...m, knows: 'ending', since: now.tick }, 'greets', him, now.pair[0]!, 0, now.tick, order)
}

/** R386: it has had enough, of blood or of that gun: off as far as there is a way. It walked home at its ease, eight metres from him for twenty seconds (2026-12-26). Null: there is no way off. */
export function fleesFrom(level: BreachLevel, m: PairMind, now: EndNow, gun: Spot, far: readonly number[] = TEMPERS.runs.metres): PairMind | null {
  const lead = now.pair[0]!, away = yawOf(gun, lead.at)
  for (const metres of far) {
    const to = placeOff(level, lead, spotOf(level, lead), metres, [0, 0.6, -0.6, 1.2, -1.2].map((a) => away + a)), mate = now.pair[1]
    if (to !== null) return begun({ ...m, knows: 'ending', since: now.tick }, 'flees', gun, lead, 0, now.tick, { to: [to, mate === undefined ? null : beside(level, mate, to, gun)], does: ['listens', 'listens'], quick: true })
  }
  return null
}

/** The next leg of an end; null: it is done, and they go home. */
function goesOn(level: BreachLevel, m: PairMind, now: EndNow): Order | null {
  const e = m.ends!, { tick, pair } = now, lead = pair[0]!, mate = pair[1], next = e.leg + 1
  switch (e.how) {
    case 'rounds':
      return next === 1 ? stand(['listens', 'listens'], tick, E.standSeconds) : null
    case 'returns': {
      if (next === 1) return { to: [e.along![0]!, mate === undefined ? null : beside(level, mate, e.along![0]!, e.from)], does: ['listens', 'listens'], ...(e.off === undefined ? {} : { off: e.off }) }
      if (next === 2) return { ...stand(['listens', 'listens'], tick, E.stillSeconds), off: e.off! }
      if (next === 3) {
        const by = E.backDegrees * DEGREES, side = (lead.id as number) % 2 === 0 ? 1 : -1
        const at = placeOff(level, lead, e.from, E.backMetres, [e.off! + side * (by + 0.3), e.off! - side * (by + 0.3), e.off! + Math.PI])
        return at === null ? null : { to: [at, mate === undefined ? null : beside(level, mate, at, e.from)], does: ['sniffs', 'looks'], quick: true, wide: true }
      }
      if (next === 4) { now.say(lead, 'sniff'); return stand(['sniffs', 'looks'], tick, PROWLERS.search.sniffSeconds) }
      return null
    }
    case 'greets': {
      const him = hisPlace(level, m, now)
      // He has gone on meanwhile: after him, at a walk.
      if (e.until === undefined && distance(him, lead.at) > K.comesMetres + 1.6) return next < K.tries ? upToHim(level, lead, mate, him) : null
      // Its head up and still: 'looks' is drawn as one that looks down at a hatch.
      if (e.until === undefined) { now.say(lead, 'contact'); return stand(['listens', 'listens'], tick, K.looksSeconds) }
      if (e.does[0] === 'listens') { now.say(lead, 'sniff'); return stand(['sniffs', 'looks'], tick, K.sniffsSeconds) }
      now.say(lead, 'contact')
      return null
    }
    case 'waits':
      return next === 1 ? stand(['listens', 'listens'], tick, TEMPERS.waits.seconds) : null
    case 'circles':
      return next < TEMPERS.circle.legs ? circled(level, now, nosed(level, m, now)) : null
    case 'rings':
      return next < AGAIN.rings.most ? ringed(level, now, nosed(level, m, now), next) : null
    case 'mourns': {
      const by = e.along!, S = TEMPERS.stays
      if (next === 1) return { ...stand(['listens', 'listens'], tick, S.listensSeconds), along: by }
      if (next === 2) return { to: [by[0]!, null], does: ['sniffs', 'looks'], along: by }
      if (next === 3) { now.say(lead, 'givesUp'); return { ...stand(['calls', 'looks'], tick, PROWLERS.givesUp.callSeconds), along: by } }
      return next === 4 ? { ...stand(['sniffs', 'looks'], tick, S.bySeconds), along: by } : null
    }
    case 'flees':
      if (next > 1) return null
      now.say(lead, 'givesUp')
      return stand(['calls', 'listens'], tick, PROWLERS.givesUp.callSeconds)
    case 'calls': {
      if (mate === undefined || next > 3) return null
      if (next === 1) { now.say(mate, 'contact'); return { to: [null, beside(level, mate, spotOf(level, lead), e.from)], does: ['listens', 'looks'], quick: true } }
      if (next === 2) return stand(['looks', 'looks'], tick, PROWLERS.search.looksSeconds)
      // Together now, one to either side of where it had him.
      const own = yawOf(e.from, lead.at), sides = pair.map((a, i) => { const p = off(e.from, own + (i === 0 ? 1.4 : -1.4), 5), at = openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 3); return at === null || shutIn(level, at) !== shutIn(level, a.at) || (now.pen !== null && !within(at, now.pen)) ? null : at })
      now.say(lead, 'casts')
      return { to: sides, does: ['looks', 'looks'], quick: true, until: after(tick, 7) }
    }
    case 'lies':
      return null
    case 'trails': {
      const left = e.along!, on = Math.round(E.noseMetres), his = now.trail.at(-1)?.at, gap = his === undefined ? 0 : distance(his, lead.at)
      const runs = (): Order | null => { const to = upHisWay(level, now.trail, spotOf(level, lead)); return to === null ? null : { to: [to, mate === undefined ? null : beside(level, mate, to, e.from)], does: ['sniffs', 'looks'], quick: true, along: [to] } }
      // Come to where he was as it set out, he is on by what he crept in that time: after him again, and its nose down when it is by him.
      const on_ = e.until === undefined && e.quick === true && gap > E.comesMetres + E.gainsMetres && e.leg < E.runs ? runs() : null
      if (on_ !== null) return on_
      if (e.until === undefined) { now.say(lead, 'sniff'); return { ...stand(['sniffs', 'looks'], tick, E.noseSeconds), along: left, ...(e.gap === undefined ? {} : { gap: e.gap }) } }
      // No nearer to him than at its last stop: it runs up to him, or it has lost him.
      if (left.length > 1 && e.gap !== undefined && gap > E.comesMetres + E.gainsMetres && gap > e.gap - E.gainsMetres) {
        const order = runs()
        now.say(lead, order === null ? 'letsGo' : 'casts')
        return order
      }
      if (left.length <= 1) { now.say(lead, 'letsGo'); return null }
      const rest = left.slice(Math.min(on, left.length - 1))
      return { to: [rest[0]!, mate === undefined ? null : left[0]!], does: ['sniffs', 'looks'], along: rest, gap }
    }
  }
}

const begun = (m: PairMind, how: EndLeg['how'], from: Spot, lead: Actor, leg: number, tick: Tick, order: Order): PairMind => ({ ...m, ends: { how, from, lead: lead.id, leg, since: tick, ...order } })

/**
 * It has nothing of him any more: how it leaves off, never as `last` was. Null: it goes, as ever. The night's seed, the pair and the tick draw it, so a night played again, or
 * gone on with from a save, is the same night.
 */
export function leavesOff(level: BreachLevel, m: PairMind, now: EndNow, last: End | undefined): { readonly mind: PairMind; readonly how: Exclude<End, 'gone'> } | null {
  const from = m.sensed ?? spotOf(level, now.pair[0]!), rng = createRng(level.seed).fork(`ends:${m.pack}:${now.tick}`)
  let open = ENDS.filter((how) => how !== last)
  while (open.length > 0) {
    const bleeds = now.trail.some((p) => p.blood === true && distance(p.at, from) < 4), weight = (how: End): number => (how === 'trails' && bleeds ? E.blood.weight : E.weights[how])
    const all = open.reduce((t, how) => t + weight(how), 0)
    let at = rng.next() * all
    const how = open.find((x) => (at -= weight(x)) < 0) ?? open.at(-1)!
    if (how === 'gone') return null
    const order = begins(level, how, m, now, from)
    if (order !== null) return { how, mind: begun({ ...m, knows: 'ending', since: now.tick }, how, from, now.pair[0]!, 0, now.tick, order) }
    open = open.filter((x) => x !== how)
  }
  return null
}

/** Whether one has come to where this leg sends it, or as near as it gets. */
const there = (e: EndLeg, a: Actor, i: number): boolean => (e.to[i] ?? null) === null || (a.prowl?.stage === e.leg && a.prowl.way === undefined)

/** The one that leads is there, and has given the other its time: that one stood caught between two things, and at each stop of a trail the first waited out the leg's 24 seconds for it, one sniff to each (2026-12-26). */
const waited = (e: EndLeg, pair: readonly Actor[], tick: Tick): boolean => {
  const lead = pair[0]!
  return lead.id === e.lead && (e.to[0] ?? null) !== null && there(e, lead, 0) && (tick as number) - (lead.prowl!.since as number) >= (e.how === 'trails' ? 1 : ticks(E.otherSeconds))
}

/** One tick of a pair that leaves off; null: it is done, and goes home. */
export function thinkEnds(level: BreachLevel, m: PairMind, now: EndNow): PairMind | null {
  const e = m.ends!, spent = (now.tick as number) - (e.since as number)
  const done = e.until === undefined ? spent > 0 && (now.pair.every((a, i) => there(e, a, i)) || waited(e, now.pair, now.tick)) : now.tick >= e.until
  if (!done && spent < ticks(e.until === undefined ? E.legSeconds : 60)) return m
  const order = goesOn(level, m, now)
  return order === null ? null : begun(m, e.how, e.how === 'greets' ? hisPlace(level, m, now) : e.how === 'rings' ? nosed(level, m, now) : e.from, now.pair[0]!, e.leg + 1, now.tick, order)
}

/** One tick of one of it; `walk` takes it a step down a way (prowl.ts `down`), `turn` turns it at its ease. */
export function endOn(level: BreachLevel, a: Actor, mind: PairMind, tick: Tick, pace: number, walk: (a: Actor, way: readonly Spot[], pace: number) => { readonly a: Actor; readonly way: readonly Spot[] }, turn: (from: number, to: number) => number, inMode: (a: Actor, prowl: Prowling) => Actor): Actor {
  const e = mind.ends!, i = a.id === e.lead ? 0 : 1, to = e.to[i] ?? null, does = e.does[i] ?? 'listens', was = a.prowl?.stage === e.leg ? a.prowl : undefined
  if (to !== null && (was === undefined || was.way !== undefined)) {
    const seen = (p: Spot): number => (e.look !== undefined && distance(p, e.from) < 18 && inHisPicture(e.from, e.look, p) ? 5 : 0), keeps = e.how === 'rings' ? AGAIN.rings.metres[0]! - 1.5 : E.wideMetres
    const price = e.wide === true ? (p: Spot): number => (distance(p, e.from) < keeps ? 4 : 0) + seen(p) : undefined
    const way = was?.way ?? wayBetween(level, HUNTER(a.kind), spotOf(level, a), to, PROWLERS.gun.looksFor, price)?.at.slice(1) ?? []
    const on = walk(a, way, e.flits === true ? AGAIN.rings.flits : e.quick === true ? PROWLERS.search.pace : pace), goes: Does = e.quick === true ? 'goes' : 'walks'
    if (on.way.length > 0) return inMode(on.a, { does: goes, since: was?.does === goes ? was.since : tick, stage: e.leg, way: on.way })
    return inMode(on.a, { does, since: tick, stage: e.leg })
  }
  const into = ((tick as number) - (e.since as number)) / TICK_HZ, look = yawOf(a.at, e.from)
  // Standing it looks out and to either side, as on its round; let down it lies as it was.
  const face = does === 'lies' || does === 'calls' ? a.facing : does === 'listens' && e.how === 'greets' ? look : does === 'listens' ? look + [0, 0.8, 0, -0.8][Math.floor(into / 2.4 + i) % 4]! : does === 'sniffs' ? look + (into % 1.6 < 0.8 ? 0.4 : -0.4) : look
  return inMode({ ...a, facing: turn(a.facing, face) }, { does, since: was?.does === does ? was.since : tick, stage: e.leg })
}
