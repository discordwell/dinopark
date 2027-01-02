/**
 * A jeep on the road (R340): getting in, the key, the drive, what stands across the way, and the place where it goes no farther. It is
 * mostly the quick way to get about, but it may well draw notice, and who gets down from it has to hide soon
 * (the owner). It keeps to the road by itself, and goes where he steers it (jeepDrive.ts); a fork is taken by the key he
 * presses before it, slowly; so nobody has to be quick with one. What its motor calls is jeepCalls.ts. One tick at a time, pure.
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { InJeep, JeepEvent, JeepNight, JeepWant, RoadLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ActorId, Tick } from '../../contract/ids.ts'
import type { MadeSound } from '../../contract/prowl.ts'
import { CARS, JEEP as J, JEEP_GIFTS, ROAD_LIES } from '../data/journey.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { tickOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { packOf } from '../breach/animals/spawn.ts'
import { fillsWith, gunRounds } from '../breach/ownHands.ts'
import { stride, wrapAngle } from '../breach/player.ts'
import { youSee } from '../ground/sight.ts'
import { topAt } from '../ground/world.ts'
import { openNear } from '../ground/ways.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { carOf } from './carScenes.ts'
import type { Motor } from './jeepCalls.ts'
import { drivesInto, goesOnFrom, inTheWay, standsBefore } from './inTheRoad.ts'
import { byArm, paceFor, rolls, steers } from './jeepDrive.ts'
import { asideRoom } from './jeepRoom.ts'
import { doorShare, goesNoMore, hidesHim, holdsOut, pullsDoor, startles, stepDoor } from './shutCar.ts'
import { SHUT_CAR } from '../data/shutCar.ts'
import { tookFor } from '../data/ownHands.ts'
export { signals } from './jeepDrive.ts'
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
export const inFrame = (n: Pick<JeepNight, 'at' | 'yaw'>, p: Vec2): { readonly ahead: number; readonly right: number } => {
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
  | { readonly does: 'in' | 'fits' | 'part'; readonly id: number; readonly at: Vec2; readonly high: number; /** What else of it he looks at who looks at it: its corners and its open door. */ readonly seen?: readonly Vec2[] }
  | { readonly does: 'key' | 'out' | /** R430: the open door beside him, in one that does not go. */ 'shut'; readonly id: number; readonly at: Vec2; readonly high: number }

export function jeepUses(level: BreachLevel, b: Pick<BreachState, 'player' | 'jeeps' | 'part'>): readonly JeepUse[] {
  const { road } = level
  if (road === undefined || b.jeeps === undefined) return []
  const { player } = b, sits = player.jeep
  if (sits !== undefined) {
    const n = b.jeeps[sits.id]!
    if (sits.leaves !== undefined) return []
    const hand = (p: { readonly ahead: number; readonly right: number }): Vec2 => onJeep(n, p)
    if (pullsDoor(n, player.stance === 'crouch')) { const { hand: open, handle } = SHUT_CAR.door, k = doorShare(n), at = { ahead: open.ahead + (handle.ahead - open.ahead) * k, right: open.right + (handle.right - open.right) * k }; return [{ does: 'shut', id: sits.id, at: hand(at), high: open.high + (handle.high - open.high) * k }] }
    if (goesNoMore(n) && doorShare(n) >= 1) return [{ does: 'out', id: sits.id, at: hand(SHUT_CAR.door.handle), high: SHUT_CAR.door.handle.high }]
    return n.runs || n.dead !== undefined || n.flat !== undefined ? [{ does: 'out', id: sits.id, at: hand({ ahead: 0.1, right: -1.15 }), high: 1.05 }] : [{ does: 'key', id: sits.id, at: hand({ ahead: 0.55, right: -0.1 }), high: 1.12 }]
  }
  // A wreck is none of these (playtest far-5, 149: "wasted": his hand came up at one and it answered as a jeep that might go): it rattles as what is shut does (shutThings.ts).
  return b.jeeps.flatMap((n, id): JeepUse[] => {
    const spec = road.jeeps[id]!, want = wantOf(road, n, id), out: JeepUse[] = []
    // Its door from anywhere beside it, whichever side he comes from: nobody looks for a handle in the rain.
    const his = inFrame(n, player.at), by = { ahead: held(his.ahead, J.half.long * 0.6), right: held(his.right, J.half.wide * 0.95) }
    const side = onJeep(n, by), nose = onJeep(n, { ahead: 2, right: 0 }), seen = [SHUT_CAR.door.hand, ...[-J.half.long, J.half.long].flatMap((ahead) => [-J.half.wide, J.half.wide].map((right) => ({ ahead, right })))].map((p) => onJeep(n, p))
    if (spec.wants !== undefined && want !== null && b.part === undefined && distance(player.at, spec.wants.at) <= (spec.wants.under === undefined ? J.reach : J.bonnet.reach)) out.push({ does: 'part', id, at: spec.wants.at, high: spec.wants.under?.high ?? 0.2 })
    // One that has stopped for good is cover still, its door open as he left it (far-7, 2026-12-26, 1747: "hide IN the jeep, ducked under the wheel ... Bitter: the one clever idea I had, refused").
    if (n.dead !== undefined) { if (distance(player.at, side) <= J.reach) out.push({ does: 'in', id, at: side, high: 1.05, seen }); return out }
    // A battery goes in under its nose, a wheel on at its side; a key he has with him as he gets in.
    if (want !== null && b.part === want && want !== 'key' && distance(player.at, nose) <= J.reach + 0.9) out.push({ does: 'fits', id, at: nose, high: 1 })
    else if (distance(player.at, side) <= J.reach && want !== 'wheel') out.push({ does: 'in', id, at: side, high: 1.05, seen })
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

/** Whether the wheel and the key have both his hands: no gun. They leave it for one only where he asks for that, and the jeep stands or creeps (R375); and an open
 * cylinder keeps them till it is shut (568, far-11, 2026-12-27: "R in the car does nothing and said nothing": the wheel had them back as soon as his finger was off the key, before it was open). */
export const jeepHolds = (b: Pick<BreachState, 'player' | 'jeeps' | 'hands'>, input: Pick<FirstPersonInput, 'use' | 'aim' | 'open' | 'swap'>): boolean => {
  const s = b.player.jeep
  if (s === undefined) return false
  const n = b.jeeps![s.id]!
  return s.leaves !== undefined || Math.abs(n.road?.pace ?? 0) > J.creeps || (input.use && !n.runs) || (input.aim !== true && input.open !== true && input.swap !== true && (b.hands?.open ?? 0) === 0)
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
    if (use.does === 'part') { say(use.id, 'part', use.at); return { ...b, part: road.jeeps[use.id]!.wants!.what, partAt: b.tick } }
    if (use.does === 'fits') {
      const { part: _p, partAt: _at, ...rest } = b, { flat: _f, ...mended } = n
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
      return { ...b, player: { ...b.player, jeep: { id: use.id, since: b.tick, door: b.player.at, ...(input.crouch ? { sits: true as const } : {}), holds: true } } }
    }
    return b
  }

  // ---- in it
  if (b.player.jeep.sits === true && !input.crouch) { const { sits: _s, ...seat } = b.player.jeep; b = { ...b, player: { ...b.player, jeep: seat } } }
  let s = b.player.jeep!
  let n = b.jeeps![s.id]!
  if (s.leaves !== undefined) {
    if (seconds(b, s.leaves as number) < J.outSeconds) return b
    const { jeep: _j, ...player } = b.player
    return { ...b, player: { ...player, at: s.door, feet: topAt(level, s.door) } }
  }
  // The E that got him in, held on, has the door before he sits; let go of, it is a key like any other.
  if (s.holds === true && !input.use) { const { holds: _h, ...seat } = s; b = { ...b, player: { ...b.player, jeep: seat } }; s = seat }
  if (seconds(b, s.since as number) < J.inSeconds) {
    if (s.holds === true && seconds(b, s.since as number) >= J.pullsAfter) { const door = stepDoor(b, n, s.id, input, say); if (door !== n) { set(s.id, door); if (doorShare(door) >= 1) return { ...b, useDone: true } } }
    return b
  }
  // 568: as it goes R brings his right hand to the gun, and back to the wheel: once for each press.
  const goes = Math.abs(n.road?.pace ?? 0) > J.creeps
  if (s.feels === undefined ? goes && input.open === true : input.open !== true && seconds(b, s.feels as number) >= J.feels) {
    const { feels: _f, ...seat } = s
    b = { ...b, player: { ...b.player, jeep: s.feels === undefined ? { ...seat, feels: b.tick } : seat } }
  }
  // R375: a wound got at this wheel would be with him till he found a dressing, and no road had one: there is a roll on the seat, and his hand has it as he sits down.
  if (shellsOn(b, n)) {
    set(s.id, { ...n, shells: true })
    events.push({ kind: 'roundsTaken', what: 'rounds', rounds: J.shells.rounds, at: onJeep(n, J.shells) })
    return fillsWith(level, { ...b, hands: { ...b.hands!, loose: b.hands!.loose + J.shells.rounds, took: { tick: b.tick, what: 'rounds', rounds: J.shells.rounds } } }, 'rounds')
  }
  if (n.took !== true && b.hands !== undefined && b.hands.roll !== true && (b.hands.took === undefined || seconds(b, b.hands.took.tick) > tookFor(b.hands.took.what))) {
    const at = onJeep(n, J.roll)
    events.push({ kind: 'tried', what: 'aid', at: { x: at.x, y: topAt(level, at) + J.roll.high, z: at.z } })
    set(s.id, { ...n, took: true })
    return { ...b, hands: { ...b.hands, roll: true, took: { tick: b.tick, what: 'roll', rounds: 0 } } }
  }
  if (input.fire && n.flat === undefined && n.struck < J.smash.dark[0] && jeepHolds(b, input)) {
    say(s.id, 'horn', onJeep(n, { ahead: J.half.long, right: 0 }))
    if (n.met !== undefined && n.met.gone !== true) { n = { ...n, met: hornAt(n.met, b.tick) }; set(s.id, n) }
    if (n.before !== undefined && n.before.horn !== true) { const looked = Math.round(J.horn.looks * TICK_HZ); n = { ...n, before: { ...n.before, horn: true, at: b.tick - n.before.at > looked ? tickOf(b.tick - looked) : n.before.at } }; set(s.id, n) }
  }
  // R430: the door beside him in one that does not go, and how still he sits behind it (shutCar.ts).
  const wasShut = doorShare(n) >= 1, door = stepDoor(b, n, s.id, input, say)
  if (door !== n) { n = door; set(s.id, n) }
  const pulls = doorShare(n) < 1 ? n.door !== undefined && n.door.shut > 0 : !wasShut
  const leave = (): BreachState => {
    say(s.id, 'out')
    if (goesNoMore(n)) { const { comes: _w, stir: _s, holdsOut: _h, ...rest } = n; n = { ...rest, door: { shut: 0, at: b.tick } }; set(s.id, n) }
    if (!n.runs && n.dead === undefined) { const { over: _o, asks: _a, coughed: _c, lean: _l, ...rest } = n; set(s.id, { ...rest, turned: 0 }) }
    return { ...b, player: { ...b.player, jeep: { ...s, leaves: b.tick, door: downBeside(level, b, b.jeeps![s.id]!, b.player.yaw) } } }
  }
  const still = (n.road?.pace ?? 0) < 0.4
  // Shut, the key that shut it does nothing more till he lets go of it: held on it would open it again to what is at the glass.
  if (!wasShut && doorShare(n) >= 1 && input.use) return { ...b, useDone: true }
  if (pulls) return b
  if (goesNoMore(n) && doorShare(n) >= 1) {
    // Both his hands off everything: his gun coming up, the horn and the key are none of that.
    const asks = input.use || input.moveX !== 0 || input.moveZ < 0 || (n.dead !== undefined && input.moveZ !== 0), held = holdsOut(n)
    if (input.aim === true || input.fire || input.open === true || input.swap === true) { n = startles(n); set(s.id, n) }
    // A tap at the key is a click, and they look; only held on does it groan (below), and then they have him.
    if (n.flat !== undefined && input.moveZ > 0 && n.asks !== true) { n = startles(n, (n.stir ?? 0) + SHUT_CAR.stir.starts); set(s.id, n) }
    // With one of them at the glass it is no slip of a finger that opens the door to it.
    if (held !== null) {
      if (!asks) { if (n.holdsOut !== undefined) { const { holdsOut: _h, ...rest } = n; n = rest; set(s.id, n) } }
      else if (held >= SHUT_CAR.out) return leave()
      else { if (held === 0) { say(s.id, 'grips'); n = startles(n, (n.stir ?? 0) + SHUT_CAR.stir.starts) } n = { ...n, holdsOut: held + TICK_SECONDS }; set(s.id, n); return b }
    }
  }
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
      if (n.flat !== undefined) {
        if (pressed) return leave()
        if (go && asked !== true) say(s.id, 'dead')
        const turned = go ? n.turned + TICK_SECONDS : 0, groans = turned >= SHUT_CAR.out && n.turned < SHUT_CAR.out
        if (groans) say(s.id, 'groans')
        set(s.id, { ...(groans ? startles(held) : held), turned })
        return b
      }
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
    // R418: it coughs once in a night, under the first he drives; every other starts at the first turn.
    const turned = n.turned + TICK_SECONDS, first = carOf(road) === 0, starts = first ? J.key.seconds : CARS.once
    if (first && n.turned < J.key.cough && turned >= J.key.cough) { say(s.id, 'coughs'); set(s.id, { ...held, turned, coughed: b.tick }); return b }
    if (turned < starts) { set(s.id, { ...held, turned, over: true }); return b }
    say(s.id, 'catches')
    const o = nearestArm(road, n.at), { asks: _asks, coughed: _coughed, ...runs } = held
    const draws = (road.spec.cars?.drove ?? road.spec.late) === 0 ? { draws: { hand: o.off > 0.5 ? -1 as const : o.off < -0.5 ? 1 as const : ((b.tick as number) & 1) === 0 ? 1 as const : -1 as const, against: 0 } } : {}
    set(s.id, { ...runs, ...draws, ...(first ? {} : { caught: b.tick }), runs: true, turned: J.key.seconds, road: { arm: o.arm, along: o.along, off: o.off, pace: 0 } })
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
function drive(level: BreachLevel, road: RoadLevel, b: BreachState, id: number, input: FirstPersonInput, say: (id: number, what: JeepEvent['what'], at?: Vec2) => void, set: (id: number, to: JeepNight) => void, now: () => BreachState): BreachState {
  const P = J.pace, n = b.jeeps![id]!, was = byArm(road, steers(level, road, n, input), n.at), arm = was.arm, on = was.back !== true && was.goes === undefined
  const line = road.lines[arm]!, block = road.blocks[arm]!
  // How fast it may go: slowly by the fork and round a bend; no farther than what stops it, nor than what stands across.
  const cruise = paceFor(road, was, n, input.sprint)
  const met = n.met, across = road.blocks[arm]!.crosses
  const heldAt = met?.actor != null && met.gone !== true ? across - J.across.short : Infinity
  // And any other large one that stands in its way.
  const inWay = was.goes === undefined ? inTheWay(b, road, n, was) : null
  const stopsAt = was.back === true ? Math.max(6, inWay?.stop ?? 6) : Math.min(block.along - J.stop.short, was.along <= heldAt + 1 ? heldAt : Infinity, inWay?.stop ?? Infinity)
  const wants = input.moveZ > 0 ? cruise : input.moveZ < 0 ? (was.pace > 0.2 ? 0 : -P.back) : 0
  const leaps = input.sprint && was.pace < P.leapsTo, gather = wants > was.pace ? (was.pace < 0 ? P.brakes : leaps ? P.leaps : P.gathers) : input.moveZ === 0 ? P.coasts : P.brakes
  let pace = was.pace + Math.max(-P.brakes * TICK_SECONDS, Math.min(gather * TICK_SECONDS, wants - was.pace))
  if (wants < was.pace) pace = Math.max(wants, was.pace - gather * TICK_SECONDS)
  // By itself it never runs into anything: it slows for what is ahead as he sees it.
  const room = Math.max(0, (stopsAt - was.along) * (was.back === true ? -1 : 1))
  const most = Math.sqrt(2 * P.brakes * 0.72 * room)
  const braked = pace > most
  if (braked) pace = most
  if (room < 0.06 && pace >= 0) pace = 0
  // R371: the night's first draws to one side until he has the wheel.
  const D = J.draws, against = n.draws === undefined ? 0 : n.draws.against + (input.moveX * n.draws.hand < 0 ? TICK_SECONDS : 0), draws = n.draws === undefined || against >= D.seconds ? undefined : { ...n.draws, against }
  const drawn = draws !== undefined && pace > D.from && input.moveX === 0 ? draws.hand : 0, lean = leant(n, input.moveX + drawn * D.lean, J.wheel.rolls)
  const rolled = rolls(level, road, { ...n, road: was }, input, pace, lean, drawn, stopsAt), into = drivesInto(b, n, rolled.at, rolled.yaw)
  const { at, yaw, turn, road: now_ } = into ? { at: n.at, yaw: n.yaw, turn: 0, road: { ...was, pace: 0 } } : rolled, { along, off } = now_
  if (drawn !== 0 && on) { const [left, rightmost] = asideRoom(level, road, arm, along); if ((off >= rightmost || off <= left) && was.off > left && was.off < rightmost) say(id, 'verge', onJeep(n, { ahead: 1.2, right: 1.6 * drawn })) }
  if (Math.abs(lean) >= J.bites.lean && Math.abs(n.lean ?? 0) < J.bites.lean && pace > J.bites.pace) say(id, 'bites', onJeep(n, { ahead: 1.5, right: lean > 0 ? 1.6 : -1.6 }))
  const { draws: _d, ...kept } = n
  let next: JeepNight = { ...kept, ...(draws === undefined ? {} : { draws }), turned: Math.min(J.key.seconds + J.key.settles, n.turned + TICK_SECONDS), at, yaw, lean, road: now_ }

  /** Who has just gone across before it. */
  let crossed: ActorId | null = null
  // ---- what stands in its way, or goes along it before him: as he comes up to it at a walk
  if (n.before === undefined && inWay !== null && Math.abs(now_.pace) < J.inTheWay.slow && (inWay.stop - along) * (was.back === true ? -1 : 1) < J.inTheWay.at) { next = { ...next, before: standsBefore(b, road, arm, inWay.actor) }; say(id, 'held') }
  // ---- what stands across the road
  if (met === undefined && on && carOf(road) === 0 && road.spec.crossed !== true && was.along < across && across - along <= J.across.ahead) { next = { ...next, met: { at: b.tick, ...whoCrosses(level, b) } }; say(id, 'held') }
  else if (met !== undefined && met.gone !== true && seconds(b, met.at as number) >= J.across.comes + looksFor(met) + J.across.goes) { next = { ...next, met: { ...met, gone: true } }; crossed = met.actor }
  // ---- the end of its road
  if (on && now_.back !== true && now_.goes === undefined && block.along - J.stop.short - along < 0.25 && pace < 0.3) { next = { ...next, dead: b.tick, runs: false, door: { shut: 1 }, ...(input.moveX !== 0 || input.moveZ !== 0 ? { asks: true as const } : {}), road: { ...next.road!, pace: 0 } }; set(id, next); say(id, block.what === 'feeds' ? 'brakes' : 'stops') }
  else { if (braked && was.pace > 3 && most < was.pace - 0.4) say(id, 'brakes'); set(id, next) }
  const moved = crossed === null ? now() : goesOnFrom(now(), road, crossed)
  const seat = onJeep(next, J.seat)
  return { ...moved, player: { ...moved.player, at: seat, feet: topAt(level, seat), yaw: wrapAngle(moved.player.yaw + turn) } }
}
/** Who steps out before it: a large one that is alive and out of his sight, for it is taken from where it stands; one of his own first; nobody, where the road has none left. */
function whoCrosses(level: BreachLevel, b: BreachState): { readonly actor: ActorId | null; readonly hand: 1 | -1 } {
  const all = b.actors.filter((a) => packOf(a) === null && a.mode !== 'dead' && a.mode !== 'stunned' && a.mode !== 'charge' && distance(a.at, b.player.at) > 28 && !(Math.abs(wrapAngle(yawAlong(sub(a.at, b.player.at)) - b.player.yaw)) < J.across.looksAt && youSee(level, b.player, a)))
  const a = all.sort((x, y) => (x.pen as number) - (y.pen as number) || x.id - y.id)[0]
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
 * where there is no open ground; or behind. 468: and by none where something stands with its head at that door, if another is free of it.
 */
function downBeside(level: BreachLevel, b: Pick<BreachState, 'actors'>, n: JeepNight, yaw: number): Vec2 {
  const looks = wrapAngle(yaw - n.yaw) < -0.5 ? 1 : -1, out = Math.abs(J.door.right)
  const [at, other, behind] = [{ ahead: J.door.ahead, right: looks * out }, { ahead: J.door.ahead, right: -looks * out }, { ahead: -J.half.long - 0.8, right: 0 }].map((p) => onJeep(n, p)) as [Vec2, Vec2, Vec2]
  const onRoad = (p: Vec2): boolean => level.road?.lines.some((l) => offLine(l, p).d <= ROAD_LIES.half) === true
  const taken = (p: Vec2): boolean => b.actors.some((a) => a.mode !== 'dead' && a.kind !== 'compy' && distance(a.at, p) < J.sits.clear && distance(a.at, p) < distance(a.at, n.at))
  const all = !onRoad(at) && onRoad(other) ? [other, at, behind] : [at, other, behind], places = [...all.filter((p) => !taken(p)), ...all.filter(taken)]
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
  return { player: { ...rest, yaw: wrapAngle(yaw + wrapAngle(n.yaw - yaw) * comes), pitch: pitch * (1 - comes), sprintLeft, at, feet: topAt(level, at), inside: null, stance: input.crouch && s.sits !== true ? 'crouch' : 'walk' }, walkedCells: 0 }
}

/** The jeep that is heard, for what comes to it (jeepCalls.ts); undefined: none is. */
export function motorOf(level: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'jeeps' | 'player' | 'tick'>): Motor | undefined {
  const id = b.jeeps?.findIndex((n) => n.runs || (n.dead !== undefined && seconds(b, n.dead as number) < J.calls.after)) ?? -1
  if (id < 0) return undefined
  const n = b.jeeps![id]!, pace = n.road?.pace ?? 0
  return { at: n.at, ahead: ahead(n.yaw), pace, metres: J.calls.metres, his: b.player.jeep !== undefined, ...(n.dead === undefined ? {} : { dead: seconds(b, n.dead as number) }), struck: n.struck, left: n.road === undefined ? Infinity : b.jeeps![id]!.dead !== undefined ? 0 : ends(level, n), ...((n.met !== undefined && n.met.gone !== true) || n.before !== undefined ? { held: true as const } : {}), ...(level.road!.fork === null || n.road === undefined || n.road.back === true ? {} : { fork: offLine(level.road!.lines[0]!, level.road!.fork).along - n.road.along }), ...(n.sill === undefined ? {} : { sill: n.sill.actor }), ...(level.road !== undefined && carOf(level.road) !== 0 ? { quiet: true as const } : {}) }
}
/** Metres to what stops it; going back the way it came, nothing does. */
const ends = (level: Pick<BreachLevel, 'road'>, n: JeepNight): number => (n.road!.back === true ? Infinity : level.road!.blocks[n.road!.arm]!.along - n.road!.along)

/** The starter and the horn, as far as an animal hears them. */
export const jeepHeard = (events: readonly GameEvent[], road: RoadLevel | undefined, jeeps: readonly JeepNight[] | undefined): readonly MadeSound[] => events.flatMap((e): readonly MadeSound[] => {
  if (e.kind !== 'jeep') return []
  if (e.what === 'horn') return [{ kind: 'horn', at: e.at, metres: J.horn.metres }]
  // R418: what hunts takes up the starter of none but the first; but R430: that of one with its battery all but flat, which only groans, is a sound like any other.
  const first = road === undefined || carOf(road) === 0, n = jeeps?.[e.id], groans = e.what === 'groans' || (e.what === 'turns' && road !== undefined && n !== undefined && wantOf(road, n, e.id) === 'battery')
  return groans || (first && (e.what === 'turns' || e.what === 'coughs')) ? [{ kind: 'run', at: e.at, metres: J.calls.starter }] : []
})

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
  // R430: he sits still in there behind its door: once its lamps are out it is dark and still, and they look for him (atTheGlass.ts). Struck on it was torn open over his head, and he had done nothing.
  if (n.struck >= Math.max(...J.smash.dark) && hidesHim(b)) return b
  const struck = n.struck + 1
  events.push({ kind: 'jeep', id, at: n.at, what: 'struck' })
  if ((J.smash.dark as readonly number[]).includes(struck)) events.push({ kind: 'jeep', id, at: n.at, what: 'dark' })
  return { ...b, jeeps: b.jeeps.map((x, i) => (i === id ? { ...x, struck, struckAt: b.tick } : x)) }
}
