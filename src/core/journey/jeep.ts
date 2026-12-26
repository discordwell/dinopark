/**
 * A jeep on the road (R340): getting in, the key, the drive, what stands across the way, and the place where it goes no farther. "Driving is
 * generally going to be a fast way to travel although it might be fairly noticeable ... you're going to have to hide fairly quickly once you get
 * out" (the owner). It keeps to the road by itself: ahead is ahead, aside is as far aside as the road is wide, and a fork is taken by the side
 * he keeps to, slowly; so nobody has to be quick with a key. What its motor calls is jeepCalls.ts. One tick at a time, pure.
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { InJeep, JeepEvent, JeepNight, JeepWant, RoadLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ActorId, Tick } from '../../contract/ids.ts'
import type { MadeSound } from '../../contract/prowl.ts'
import { JEEP as J, JEEP_GIFTS, ROAD_LIES } from '../data/journey.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { tickOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { fillsWith, gunRounds } from '../breach/ownHands.ts'
import { stride, wrapAngle } from '../breach/player.ts'
import { topAt } from '../ground/world.ts'
import { openNear } from '../ground/ways.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import type { Motor } from './jeepCalls.ts'
import { asideRoom } from './jeepRoom.ts'
import { metresOf, offLine, pointAlong, yawAlong } from './roadLine.ts'
import { inLampsOf } from './roadJeeps.ts'

/** What lies on the seats of a road's jeeps as he comes upon them (JEEP_GIFTS): by the night's own seed, so that a later road's is not known beforehand. */
function giftOn({ late, seed }: RoadLevel['spec']): { readonly roll: boolean; readonly shells: boolean } {
  if (late <= 0) return JEEP_GIFTS.first
  const deck = [...JEEP_GIFTS.later], rng = createRng(Math.floor(seed / 16)).fork('gifts')
  for (let i = deck.length - 1; i > 0; i--) { const j = rng.int(i + 1); [deck[i], deck[j]] = [deck[j]!, deck[i]!] }
  return deck[(late - 1) % deck.length]!
}
export const startJeeps = (road: Pick<RoadLevel, 'jeeps' | 'spec'>): readonly JeepNight[] => { const gift = giftOn(road.spec); return road.jeeps.map((j) => ({ at: j.at, yaw: j.yaw, runs: false, turned: 0, struck: 0, ...(gift.roll ? {} : { took: true as const }), ...(gift.shells ? {} : { shells: true as const }) })) }

const ahead = (yaw: number): Vec2 => ({ x: -exact.sin(yaw), z: -exact.cos(yaw) })
const right = (d: Vec2): Vec2 => ({ x: -d.z, z: d.x })
/** A point of a jeep's own frame, metres ahead and to the right of its middle, in the world. */
export const onJeep = (j: Pick<JeepNight, 'at' | 'yaw'>, p: { readonly ahead: number; readonly right: number }): Vec2 => { const a = ahead(j.yaw); return add(add(j.at, scale(a, p.ahead)), scale(right(a), p.right)) }
const seconds = (b: Pick<BreachState, 'tick'>, since: number): number => ((b.tick as number) - since) / TICK_HZ
const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }

/** A place in a jeep's own frame, metres ahead and to the right of its middle. */
const inFrame = (n: Pick<JeepNight, 'at' | 'yaw'>, p: Vec2): { readonly ahead: number; readonly right: number } => {
  const a = ahead(n.yaw), r = right(a), [x, z] = [p.x - n.at.x, p.z - n.at.z]
  return { ahead: x * a.x + z * a.z, right: x * r.x + z * r.z }
}
const held = (v: number, most: number): number => Math.max(-most, Math.min(most, v))

/** How deep a place lies in a jeep, metres; less than 0 outside it. */
export function inAJeep(n: Pick<JeepNight, 'at' | 'yaw'>, at: Vec2): number {
  const p = inFrame(n, at)
  return Math.min(J.half.long - Math.abs(p.ahead), J.half.wide - Math.abs(p.right))
}

/** Where he comes to a stop who would walk into a standing jeep: at its side. */
export function byJeeps(b: Pick<BreachState, 'jeeps'>, to: Vec2, body: number = J.body): Vec2 {
  let at = to
  b.jeeps?.forEach((n) => {
    const p = inFrame(n, at), [long, wide] = [J.half.long + body, J.half.wide + body], over = { ahead: long - Math.abs(p.ahead), right: wide - Math.abs(p.right) }
    if (over.ahead <= 0 || over.right <= 0) return
    at = onJeep(n, over.ahead < over.right ? { ahead: Math.sign(p.ahead || 1) * long, right: p.right } : { ahead: p.ahead, right: Math.sign(p.right || 1) * wide })
  })
  return at
}

/** What a jeep still wants, and null when it has all it needs. */
export const wantOf = (road: RoadLevel, n: JeepNight, id: number): JeepWant | null => (n.has === true ? null : (road.jeeps[id]!.wants?.what ?? null))

/** What use does about a jeep from where he is (usable.ts): its door, what it wants lying on the ground, the key and the way out. */
export type JeepUse =
  | { readonly does: 'in' | 'fits' | 'part'; readonly id: number; readonly at: Vec2; readonly high: number }
  | { readonly does: 'key' | 'out'; readonly id: number; readonly at: Vec2; readonly high: number }

export function jeepUses(level: BreachLevel, b: Pick<BreachState, 'player' | 'jeeps' | 'part'>): readonly JeepUse[] {
  const { road } = level
  if (road === undefined || b.jeeps === undefined) return []
  const { player } = b, sits = player.jeep
  if (sits !== undefined) {
    const n = b.jeeps[sits.id]!
    if (sits.leaves !== undefined) return []
    const hand = (p: { readonly ahead: number; readonly right: number }): Vec2 => onJeep(n, p)
    return n.runs || n.dead !== undefined || n.flat !== undefined ? [{ does: 'out', id: sits.id, at: hand({ ahead: 0.1, right: -1.15 }), high: 1.05 }] : [{ does: 'key', id: sits.id, at: hand({ ahead: 0.55, right: -0.1 }), high: 1.12 }]
  }
  // A wreck is none of these (playtest far-5, 149: "wasted": his hand came up at one and it answered as a jeep that might go): it rattles as what is shut does (shutThings.ts).
  return b.jeeps.flatMap((n, id): JeepUse[] => {
    const spec = road.jeeps[id]!, want = wantOf(road, n, id), out: JeepUse[] = []
    // Its door from anywhere beside it, whichever side he comes from: nobody looks for a handle in the rain.
    const his = inFrame(n, player.at), by = { ahead: held(his.ahead, J.half.long * 0.6), right: held(his.right, J.half.wide * 0.95) }
    const side = onJeep(n, by), nose = onJeep(n, { ahead: 2, right: 0 })
    if (spec.wants !== undefined && want !== null && b.part === undefined && distance(player.at, spec.wants.at) <= J.reach) out.push({ does: 'part', id, at: spec.wants.at, high: 0.2 })
    // One that has stopped for good is cover still, its door open as he left it (far-7, 2026-12-26, 1747: "hide IN the jeep, ducked under the wheel ... Bitter: the one clever idea I had, refused").
    if (n.dead !== undefined) { if (distance(player.at, side) <= J.reach) out.push({ does: 'in', id, at: side, high: 1.05 }); return out }
    // A battery goes in under its nose, a wheel on at its side; a key he has with him as he gets in.
    if (want !== null && b.part === want && want !== 'key' && distance(player.at, nose) <= J.reach + 0.9) out.push({ does: 'fits', id, at: nose, high: 1 })
    else if (distance(player.at, side) <= J.reach && want !== 'wheel') out.push({ does: 'in', id, at: side, high: 1.05 })
    return out
  })
}

/** Whether he sits in one that stands as he found it, its key not touched. */
export function jeepWaits(b: Pick<BreachState, 'tick' | 'player' | 'jeeps'>): boolean {
  const s = b.player.jeep, n = s === undefined ? undefined : b.jeeps?.[s.id]
  return s !== undefined && n !== undefined && s.leaves === undefined && seconds(b, s.since as number) >= J.inSeconds && !n.runs && n.dead === undefined && n.over !== true && n.asks !== true && n.turned === 0
}

/** Where his eye is on the way into the seat or out of it: 0 at the door, 1 in it. */
export const seatedShare = (b: Pick<BreachState, 'tick'>, s: InJeep): number => (s.leaves !== undefined ? 1 - smooth(seconds(b, s.leaves as number) / J.outSeconds) : smooth(seconds(b, s.since as number) / J.inSeconds))

/** Whether the wheel and the key have both his hands: no gun. They leave it for one only where he asks for that, and the jeep stands or creeps (R375). */
export const jeepHolds = (b: Pick<BreachState, 'player' | 'jeeps'>, input: Pick<FirstPersonInput, 'use' | 'aim' | 'open' | 'swap'>): boolean => {
  const s = b.player.jeep
  if (s === undefined) return false
  const n = b.jeeps![s.id]!
  return s.leaves !== undefined || Math.abs(n.road?.pace ?? 0) > J.creeps || (input.use && !n.runs) || (input.aim !== true && input.open !== true && input.swap !== true)
}

/** How long what stands across the road looks into the lamps: not for long once the horn has sounded. */
const looksFor = (met: NonNullable<JeepNight['met']>): number => (met.horn === true ? J.horn.looks : J.across.looks)
/** The horn at what stands across the road, or is on its way there: it goes on. */
function hornAt(met: NonNullable<JeepNight['met']>, now: Tick): NonNullable<JeepNight['met']> {
  const looked = Math.round((J.across.comes + J.horn.looks) * TICK_HZ)
  return { ...met, horn: true, at: met.horn !== true && now - met.at > looked ? tickOf(now - looked) : met.at }
}

/** Whether rounds lie on the seat beside his: for whoever has all but none. */
export function shellsOn(b: Pick<BreachState, 'hands' | 'mapNight' | 'rounds'>, n: JeepNight): boolean {
  if (n.shells === true || b.hands === undefined) return false
  const { revolver, rifle } = gunRounds(b)
  return revolver + (rifle ?? 0) + b.hands.loose < J.shells.under
}

/** One tick of the road's jeeps and of him in one, before he moves. */
export function stepJeeps(level: BreachLevel, given: BreachState, asked: FirstPersonInput, works: JeepUse | 'arm' | null, events: GameEvent[]): BreachState {
  const { road } = level
  if (road === undefined || given.jeeps === undefined || given.jeeps.length === 0) return given
  let b = given
  // E held on his own arm is not the key's, nor is it once the dressing is on, until he lets go.
  const at = b.player.jeep?.id, winds = at !== undefined && (works === 'arm' || ((asked.use || b.hands?.binding !== undefined) && b.jeeps![at]!.wound === true)), use = works === 'arm' ? null : works, input = winds ? { ...asked, use: false } : asked
  if (at !== undefined && winds !== (b.jeeps![at]!.wound === true)) { const { wound: _w, ...rest } = b.jeeps![at]!; b = { ...b, jeeps: b.jeeps!.map((n, i) => (i === at ? { ...rest, ...(winds ? { wound: true as const } : {}) } : n)) } }
  const say = (id: number, what: JeepEvent['what'], at = b.jeeps![id]!.at): void => void events.push({ kind: 'jeep', id, at, what })
  const set = (id: number, to: JeepNight): void => { b = { ...b, jeeps: b.jeeps!.map((n, i) => (i === id ? to : n)) } }
  const pressed = input.use && !b.useHeld

  // ---- on his feet
  if (b.player.jeep === undefined) {
    if (!pressed || use === null) return b
    const n = b.jeeps![use.id]!
    if (use.does === 'part') { say(use.id, 'part', use.at); return { ...b, part: road.jeeps[use.id]!.wants!.what } }
    if (use.does === 'fits') {
      const { part: _p, ...rest } = b, { flat: _f, ...mended } = n
      b = rest
      set(use.id, { ...mended, has: true })
      say(use.id, 'fits')
      return b
    }
    if (use.does === 'in') {
      say(use.id, 'in')
      const brings = b.part === 'key' && wantOf(road, n, use.id) === 'key'
      if (brings) { const { part: _p, ...rest } = b; b = rest; set(use.id, { ...n, has: true }) }
      // Into a dead one with a key of his feet still down he is not out of it again at once.
      if (n.dead !== undefined) set(use.id, { ...n, asks: true })
      return { ...b, player: { ...b.player, jeep: { id: use.id, since: b.tick, door: b.player.at } } }
    }
    return b
  }

  // ---- in it
  const s = b.player.jeep
  let n = b.jeeps![s.id]!
  if (s.leaves !== undefined) {
    if (seconds(b, s.leaves as number) < J.outSeconds) return b
    const { jeep: _j, ...player } = b.player
    return { ...b, player: { ...player, at: s.door, feet: topAt(level, s.door) } }
  }
  if (seconds(b, s.since as number) < J.inSeconds) return b
  // R375: a wound got at this wheel would be with him till he found a dressing, and no road had one: there is a roll on the seat, and his hand has it as he sits down.
  if (shellsOn(b, n)) {
    set(s.id, { ...n, shells: true })
    events.push({ kind: 'roundsTaken', what: 'rounds', rounds: J.shells.rounds, at: onJeep(n, J.shells) })
    return fillsWith({ ...b, hands: { ...b.hands!, loose: b.hands!.loose + J.shells.rounds, took: { tick: b.tick, what: 'rounds', rounds: J.shells.rounds } } }, 'rounds')
  }
  if (n.took !== true && b.hands !== undefined && b.hands.roll !== true && (b.hands.took === undefined || seconds(b, b.hands.took.tick) > 1.1)) {
    const at = onJeep(n, J.roll)
    events.push({ kind: 'tried', what: 'aid', at: { x: at.x, y: topAt(level, at) + J.roll.high, z: at.z } })
    set(s.id, { ...n, took: true })
    return { ...b, hands: { ...b.hands, roll: true, took: { tick: b.tick, what: 'roll', rounds: 0 } } }
  }
  if (input.fire && n.flat === undefined && n.struck < J.smash.dark[0] && jeepHolds(b, input)) {
    say(s.id, 'horn', onJeep(n, { ahead: J.half.long, right: 0 }))
    if (n.met !== undefined && n.met.gone !== true) { n = { ...n, met: hornAt(n.met, b.tick) }; set(s.id, n) }
  }
  const leave = (): BreachState => {
    say(s.id, 'out')
    if (!n.runs && n.dead === undefined) { const { over: _o, asks: _a, coughed: _c, lean: _l, ...rest } = n; set(s.id, { ...rest, turned: 0 }) }
    return { ...b, player: { ...b.player, jeep: { ...s, leaves: b.tick, door: downBeside(level, b.jeeps![s.id]!, b.player.yaw) } } }
  }
  const still = (n.road?.pace ?? 0) < 0.4
  // Stopped for good, he gets down when he asks for it: by E, or by a key of his feet pressed anew. One he has held since he drove is none ("he is put out of the seat without pressing anything", far-6, 2724).
  if (n.dead !== undefined) {
    const feet = input.moveX !== 0 || input.moveZ !== 0
    if (pressed || (feet && n.asks !== true)) return leave()
    if (!feet && n.asks === true) { const { asks: _a, ...rest } = n; set(s.id, rest) }
    return b
  }
  if (!n.runs) {
    // Not running: aside and back get him out of it, and ahead turns the key as use does, since whoever sits at a wheel presses that to go.
    const go = input.moveZ > 0, asks = input.use || go, lean = leant(n, input.moveX, J.wheel.stands)
    if (input.moveZ < 0 || (!asks && input.moveX !== 0 && Math.abs(lean) >= 1)) return leave()
    const { over, asks: asked, ...rest } = n, held = { ...rest, lean, ...(asks ? { asks: true as const } : {}) }, want = wantOf(road, n, s.id)
    if (want === 'battery') {
      // One turn is all that is left in it: the starter groans, and the lamps and the bell go with it. From then on the key only clicks, and his hand is for the door.
      if (n.flat !== undefined) { if (pressed) return leave(); if (go && asked !== true) say(s.id, 'dead'); set(s.id, held); return b }
      const goes = over === true || (asks && asked !== true)
      if (goes && over !== true) say(s.id, 'turns')
      const turned = goes ? n.turned + TICK_SECONDS : 0
      if (turned >= J.key.groans) { say(s.id, 'dead'); set(s.id, { ...held, turned: 0, flat: b.tick }); return b }
      set(s.id, { ...held, turned, ...(goes ? { over: true as const } : {}) })
      return b
    }
    if (want !== null) {
      // It has not all it needs: the key clicks, and ahead held on after that gets him down.
      if (asks && asked !== true) say(s.id, 'dead')
      const turned = asks ? n.turned + TICK_SECONDS : 0
      if (go && turned >= J.key.givesUp) return leave()
      set(s.id, { ...held, turned })
      return b
    }
    // "Whether his keys started the jeep or it would have started anyway he does not know" (playtest far-3): each turn of it is one of his, with its own cough.
    const turns = over !== true && asks && (asked !== true || (n.coughed !== undefined && seconds(b, n.coughed as number) >= J.key.again))
    if (turns) say(s.id, 'turns')
    if (over !== true && !turns) { set(s.id, held); return b }
    const turned = n.turned + TICK_SECONDS
    if (n.turned < J.key.cough && turned >= J.key.cough) { say(s.id, 'coughs'); set(s.id, { ...held, turned, coughed: b.tick }); return b }
    if (turned < J.key.seconds) { set(s.id, { ...held, turned, over: true }); return b }
    say(s.id, 'catches')
    const o = nearestArm(road, n.at), { asks: _asks, coughed: _coughed, ...runs } = held
    const draws = road.spec.late === 0 ? { draws: { hand: o.off > 0.5 ? -1 as const : o.off < -0.5 ? 1 as const : ((b.tick as number) & 1) === 0 ? 1 as const : -1 as const, against: 0 } } : {}
    set(s.id, { ...runs, ...draws, runs: true, turned, road: { arm: o.arm, along: o.along, off: o.off, pace: 0 } })
    return b
  }
  if (pressed && still && n.turned >= J.key.seconds + J.key.settles) return leave()
  return drive(level, road, b, s.id, input, say, set, () => b)
}

/** How far he leans on its wheel a tick later, going `rate` of the whole way over a second. */
const leant = (n: JeepNight, to: number, rate: number): number => { const was = n.lean ?? 0, most = rate * TICK_SECONDS; return was + Math.max(-most, Math.min(most, to - was)) }

/** The arm a point lies by, how far along it, and how far to its right. */
function nearestArm(road: RoadLevel, at: Vec2): { readonly arm: number; readonly along: number; readonly off: number } {
  const all = road.lines.map((l, arm) => ({ arm, ...offLine(l, at) })), o = all.reduce((a, c) => (c.d < a.d - 0.01 ? c : a))
  return { arm: o.arm, along: o.along, off: o.d * o.hand }
}

/** The arms from left to right as one comes to the fork. */
export function armsByHand(road: RoadLevel): readonly number[] {
  if (road.fork === null) return [0]
  const s = offLine(road.lines[0]!, road.fork).along, come = yawAlong(pointAlong(road.lines[0]!, s - 8).along)
  // A yaw grows to the left.
  const off = road.lines.map((l) => wrapAngle(yawAlong({ x: pointAlong(l, s + 26).at.x - road.fork!.x, z: pointAlong(l, s + 26).at.z - road.fork!.z }) - come))
  return road.lines.map((_, i) => i).sort((a, b) => off[b]! - off[a]! || a - b)
}
/** The arm a jeep takes that keeps so far to the right of the middle as it comes to the fork. */
function armBySide(road: RoadLevel, off: number): number {
  const hands = armsByHand(road)
  // Of four or five, an arm between the middle and the last on each hand is taken by keeping a little to that side.
  const last = hands.length - 1, most = last > 2 ? J.fork.far : J.fork.lean
  return hands[off <= -most ? 0 : off >= most ? last : off <= -J.fork.lean ? Math.min(1, last) : off >= J.fork.lean ? Math.max(last - 1, 0) : Math.floor(last / 2)]!
}

/**
 * R369 (far-5, 1734: "at the first fork nobody asked me which way; whether A and D were obeyed there I could not tell"): which of the two lamps on its dashboard
 * blinks as it comes to a fork, by the side he keeps to: the way it will go. -1 left, 1 right, 0 straight on; null: no fork near, or well past it.
 */
export function signals(road: RoadLevel, n: JeepNight): -1 | 0 | 1 | null {
  if (road.fork === null || n.road === undefined || !n.runs) return null
  const fork = offLine(road.lines[0]!, road.fork).along, to = fork - n.road.along
  if (to > J.fork.metres + 6 || to < -10) return null
  const hands = armsByHand(road), k = hands.indexOf(to < J.fork.choose ? n.road.arm : armBySide(road, n.road.off))
  return k === 0 ? -1 : k === hands.length - 1 ? 1 : 0
}

function drive(level: BreachLevel, road: RoadLevel, b: BreachState, id: number, input: FirstPersonInput, say: (id: number, what: JeepEvent['what'], at?: Vec2) => void, set: (id: number, to: JeepNight) => void, now: () => BreachState): BreachState {
  const P = J.pace, n = b.jeeps![id]!, was = n.road!
  let arm = was.arm
  const fork = road.fork === null ? Infinity : offLine(road.lines[0]!, road.fork).along
  // Which arm: the side he keeps to as he comes to it; in the middle, the middle one, or the first of two.
  if (road.fork !== null && was.along <= fork && was.along + J.fork.choose > fork) arm = armBySide(road, was.off)
  const line = road.lines[arm]!, block = road.blocks[arm]!
  // How fast it may go: slowly by the fork; no farther than what stops it, nor than what stands across.
  const nearFork = fork - was.along < J.fork.metres && was.along - fork < J.fork.past
  const cruise = nearFork ? P.fork : input.sprint ? P.hurries : P.drives
  const met = n.met, across = road.blocks[arm]!.crosses
  const heldAt = met?.actor != null && met.gone !== true ? across - J.across.short : Infinity
  const stopsAt = Math.min(block.along - J.stop.short, was.along <= heldAt + 1 ? heldAt : Infinity)
  const wants = input.moveZ > 0 ? cruise : input.moveZ < 0 ? (was.pace > 0.2 ? 0 : -P.back) : 0
  const gather = wants > was.pace ? P.gathers : input.moveZ === 0 ? P.coasts : P.brakes
  let pace = was.pace + Math.max(-P.brakes * TICK_SECONDS, Math.min(gather * TICK_SECONDS, wants - was.pace))
  if (wants < was.pace) pace = Math.max(wants, was.pace - gather * TICK_SECONDS)
  // By itself it never runs into anything: it slows for what is ahead as he sees it.
  const room = Math.max(0, stopsAt - was.along)
  const most = Math.sqrt(2 * P.brakes * 0.72 * room)
  const braked = pace > most
  if (braked) pace = most
  let along = Math.max(6, was.along + pace * TICK_SECONDS)
  if (room < 0.06 && pace >= 0) { along = Math.min(along, stopsAt); pace = 0 }
  // Aside as he turns it, no farther than there is room; from farther off, where it stood by the road or where the room ends ahead, it comes back by itself.
  const [left, rightmost] = asideRoom(level, road, arm, along), rolls = Math.min(1, Math.abs(pace) / 3.5) * TICK_SECONDS, back = J.aside.pace * rolls
  // R371: the night's first draws to one side until he has the wheel.
  const D = J.draws, against = n.draws === undefined ? 0 : n.draws.against + (input.moveX * n.draws.hand < 0 ? TICK_SECONDS : 0), draws = n.draws === undefined || against >= D.seconds ? undefined : { ...n.draws, against }
  const drawn = draws !== undefined && pace > D.from && input.moveX === 0 ? draws.hand : 0, goes = input.moveX * J.aside.pace + drawn * D.pace
  const off = was.off > rightmost ? Math.max(rightmost, was.off - back) : was.off < left ? Math.min(left, was.off + back) : Math.max(left, Math.min(rightmost, was.off + goes * rolls))
  if (drawn !== 0 && (off >= rightmost || off <= left) && was.off > left && was.off < rightmost) say(id, 'verge', onJeep(n, { ahead: 1.2, right: 1.6 * drawn }))
  const q = pointAlong(line, along), at = add(q.at, scale(right(q.along), off))
  // Its nose goes round with the road, not at a step, and to the side it is turned to, as far as the wheel is over.
  const lean = leant(n, input.moveX + drawn * D.lean, J.wheel.rolls)
  if (Math.abs(lean) >= J.bites.lean && Math.abs(n.lean ?? 0) < J.bites.lean && pace > J.bites.pace) say(id, 'bites', onJeep(n, { ahead: 1.5, right: lean > 0 ? 1.6 : -1.6 }))
  const wantYaw = yawAlong(pointAlong(line, Math.min(metresOf(line), along + 3)).along) - lean * J.aside.nose * Math.min(1, Math.abs(pace) / 4)
  const turn = wrapAngle(wantYaw - n.yaw) * Math.min(1, (Math.abs(pace) / 3.2) * TICK_SECONDS * J.aside.comes)
  const yaw = wrapAngle(n.yaw + turn)
  const { draws: _d, ...kept } = n
  let next: JeepNight = { ...kept, ...(draws === undefined ? {} : { draws }), turned: Math.min(J.key.seconds + J.key.settles, n.turned + TICK_SECONDS), at, yaw, lean, road: { arm, along, off, pace } }

  // ---- what stands across the road
  if (met === undefined && road.spec.crossed !== true && was.along < across && across - along <= J.across.ahead) { next = { ...next, met: { at: b.tick, ...whoCrosses(b, q.at) } }; say(id, 'held') }
  else if (met !== undefined && met.gone !== true && seconds(b, met.at as number) >= J.across.comes + looksFor(met) + J.across.goes) next = { ...next, met: { ...met, gone: true } }
  // ---- the end of its road
  if (block.along - J.stop.short - along < 0.25 && pace < 0.3) { next = { ...next, dead: b.tick, runs: false, ...(input.moveX !== 0 || input.moveZ !== 0 ? { asks: true as const } : {}), road: { ...next.road!, pace: 0 } }; set(id, next); say(id, 'stops') }
  else { if (braked && was.pace > 3 && most < was.pace - 0.4) say(id, 'brakes'); set(id, next) }
  const moved = now()
  const seat = onJeep(next, J.seat)
  return { ...moved, player: { ...moved.player, at: seat, feet: topAt(level, seat), yaw: wrapAngle(moved.player.yaw + turn) } }
}
/** Who steps out before it: a large one that is alive and out of his sight, one of his own first; nobody, where the road has none left. */
function whoCrosses(b: BreachState, from: Vec2): { readonly actor: ActorId | null; readonly hand: 1 | -1 } {
  const all = b.actors.filter((a) => a.pack === null && a.mode !== 'dead' && a.mode !== 'stunned' && a.mode !== 'charge' && distance(a.at, b.player.at) > 28)
  const a = all.sort((x, y) => (x.pen as number) - (y.pen as number) || x.id - y.id)[0]
  void from
  return { actor: a?.id ?? null, hand: ((b.tick as number) & 1) === 0 ? 1 : -1 }
}

/** The one that crosses, for as long as it does: out of the dark on one hand, a stand in the lamps with its head to them, and off into the dark on the other. */
export function crossing(level: BreachLevel, b: BreachState): BreachState {
  const n = b.jeeps?.find((x) => x.met?.actor != null && x.met.gone !== true && x.road !== undefined), { road } = level
  if (n === undefined || road === undefined) return b
  const X = J.across, met = n.met!, t = seconds(b, met.at as number), q = pointAlong(road.lines[n.road!.arm]!, road.blocks[n.road!.arm]!.crosses), v = scale(right(q.along), met.hand)
  const looks = looksFor(met), share = t < X.comes ? 1 - t / X.comes : t < X.comes + looks ? 0 : -(t - X.comes - looks) / X.goes
  const at = add(q.at, scale(v, X.off * share)), stands = share === 0
  const facing = stands ? yawAlong(scale(v, -1)) + 0.5 * met.hand : yawAlong(scale(v, -1))
  return { ...b, actors: b.actors.map((a) => (a.id === met.actor ? { ...a, at, feet: topAt(level, at), facing, mode: stands ? 'rest' as const : 'wander' as const, timer: 0 } : a)) }
}

/**
 * Where he gets down: on the side he looks to, or at the driver's door where he looks ahead; on the other where only that is on the road (far-6, 207: four minutes lost in black land beside it), or
 * where there is no open ground; or behind.
 */
function downBeside(level: BreachLevel, n: JeepNight, yaw: number): Vec2 {
  const looks = wrapAngle(yaw - n.yaw) < -0.5 ? 1 : -1, out = Math.abs(J.door.right)
  const [at, other, behind] = [{ ahead: J.door.ahead, right: looks * out }, { ahead: J.door.ahead, right: -looks * out }, { ahead: -J.half.long - 0.8, right: 0 }].map((p) => onJeep(n, p)) as [Vec2, Vec2, Vec2]
  const onRoad = (p: Vec2): boolean => level.road?.lines.some((l) => offLine(l, p).d <= ROAD_LIES.half) === true
  const places = !onRoad(at) && onRoad(other) ? [other, at, behind] : [at, other, behind]
  const open = places.map((p) => openNear(level, 'person', { ...p, y: topAt(level, p) }, 1.1)).find((p) => p !== null)
  return open ? { x: open.x, z: open.z } : places[0]!
}

/** His step this tick in a jeep: his eyes are his own, his place is the seat's. Null: he is in none. */
export function jeepStep(level: BreachLevel, b: BreachState, input: FirstPersonInput, dt: number): { readonly player: PlayerState; readonly walkedCells: number } | null {
  const s = b.player.jeep
  if (s === undefined) return null
  const n = b.jeeps![s.id]!, { yaw, pitch, sprintLeft } = stride(b.player, { ...input, moveX: 0, moveZ: 0, sprint: false }, dt)
  const { fell: _f, winded: _w, ...rest } = b.player
  const seat = onJeep(n, J.seat), k = seatedShare(b, s), at = add(scale(s.door, 1 - k), scale(seat, k))
  // As he sits down he comes round to look where it points; from then on his look is his own.
  // And as he gets down, unless he looks back over his shoulder: he stands on the road with the way it goes before him.
  const comes = k < 1 && (s.leaves === undefined || Math.abs(wrapAngle(n.yaw - yaw)) < 2.2) ? 0.15 : 0
  return { player: { ...rest, yaw: wrapAngle(yaw + wrapAngle(n.yaw - yaw) * comes), pitch: pitch * (1 - comes), sprintLeft, at, feet: topAt(level, at), inside: null, stance: input.crouch ? 'crouch' : 'walk' }, walkedCells: 0 }
}

/** The jeep that is heard, for what comes to it (jeepCalls.ts); undefined: none is. */
export function motorOf(level: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'jeeps' | 'player' | 'tick'>): Motor | undefined {
  const id = b.jeeps?.findIndex((n) => n.runs || (n.dead !== undefined && seconds(b, n.dead as number) < J.calls.after)) ?? -1
  if (id < 0) return undefined
  const n = b.jeeps![id]!, pace = n.road?.pace ?? 0
  return { at: n.at, ahead: ahead(n.yaw), pace, metres: J.calls.metres, his: b.player.jeep !== undefined, ...(n.dead === undefined ? {} : { dead: seconds(b, n.dead as number) }), struck: n.struck, left: n.road === undefined ? Infinity : b.jeeps![id]!.dead !== undefined ? 0 : ends(level, n), ...(n.met !== undefined && n.met.gone !== true ? { held: true as const } : {}), ...(level.road!.fork === null || n.road === undefined ? {} : { fork: offLine(level.road!.lines[0]!, level.road!.fork).along - n.road.along }), ...(n.sill === undefined ? {} : { sill: n.sill.actor }) }
}
const ends = (level: Pick<BreachLevel, 'road'>, n: JeepNight): number => level.road!.blocks[n.road!.arm]!.along - n.road!.along

/** The starter and the horn, as far as an animal hears them. */
export const jeepHeard = (events: readonly GameEvent[]): readonly MadeSound[] => events.flatMap((e): readonly MadeSound[] => (e.kind !== 'jeep' ? [] : e.what === 'horn' ? [{ kind: 'horn', at: e.at, metres: J.horn.metres }] : e.what === 'turns' || e.what === 'coughs' ? [{ kind: 'run', at: e.at, metres: J.calls.starter }] : []))

/** Whether he stands in a jeep's lamps or in the glow round it. */
export const inJeepLight = (b: Pick<BreachState, 'jeeps' | 'player'>): boolean => b.jeeps?.some((n) => lampsOf(n) > 0 && inLampsOf(n.at, n.yaw, b.player.at)) ?? false

/** How many of its lamps burn: none once its battery gave out, none before he turns the key but the one that was left on, both once it runs, and those that are left once it is struck. */
export const lampsOf = (n: JeepNight): number => (n.flat !== undefined ? 0 : n.dead === undefined && !n.runs ? 1 : Math.max(0, (n.dark === true ? 1 : 2) - J.smash.dark.filter((at) => n.dead !== undefined && n.struck >= at).length))

/** What came to it strikes it: `by` of them are at it this tick. */
export function struckBy(b: BreachState, by: number, events: GameEvent[]): BreachState {
  if (by === 0 || b.jeeps === undefined) return b
  const id = b.jeeps.findIndex((n) => n.dead !== undefined && n.struck < J.smash.blows)
  const n = b.jeeps[id]
  if (n === undefined || (n.struckAt !== undefined && seconds(b, n.struckAt as number) < J.smash.every)) return b
  const struck = n.struck + 1
  events.push({ kind: 'jeep', id, at: n.at, what: 'struck' })
  if ((J.smash.dark as readonly number[]).includes(struck)) events.push({ kind: 'jeep', id, at: n.at, what: 'dark' })
  return { ...b, jeeps: b.jeeps.map((x, i) => (i === id ? { ...x, struck, struckAt: b.tick } : x)) }
}
