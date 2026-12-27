/**
 * Unit `breach-core`. The raptor that drops into the command center: how it runs at you (R51 to R154, every night's), and on
 * the one night what it knows of you before it does (R334, OPENING_HUNT) and the guard who comes between (the owner's, R140).
 */
import type { BreachEvent, BreachState, Hit, OpeningHunter, OpeningState, PlayerState, SceneAnimal } from '../../contract/breach.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { STRIKE_WARNING, noseOf } from '../data/animals.ts'
import { SAVE } from '../data/breach.ts'
import { OPENING, OPENING_HUNT as H, OPENING_PLAN } from '../data/opening.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { openingPoint } from '../geom/planPoint.ts'
import { add, distance, forward, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { guardDown, guardSceneOf, guardSceneSeconds, saveDownAt } from '../guardScene.ts'
import { tickOf } from '../ids.ts'
import { DOOR_EYE_V, MOUTH_V, atConsole, inTheFrame, planAir, planPoint, planSees, walkable, yawTo } from './openingPlan.ts'
import { wrapAngle } from './player.ts'
import { detailAtDoor } from './party.ts'

const EPSILON = 1e-9
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const radians = (degrees: number): number => (degrees * Math.PI) / 180

/** The doorway's middle, where the raptor must reach to have you once you are through it (R64). */
export const doorway = (level: BreachLevel): Vec2 => openingPoint(level, { u: 0, v: 0 })

// ---------------------------------------------------------------- it runs at you

export function runsAtYou(level: BreachLevel, raptor: SceneAnimal, player: Vec2, yaw: number, seen: boolean, graceLeft: number, still: boolean): SceneAnimal {
  const r = planPoint(level, raptor.at)
  const p = planPoint(level, player)
  // In the dome with you in the tunnel, it makes for a point just inside the tunnel's mouth first;
  // with you out through the doorway, for the doorway (R64).
  const toDoor = p.v < 0
  const mouth = r.v > MOUTH_V && p.v <= MOUTH_V ? openingPoint(level, { u: 0, v: MOUTH_V - 1 }) : null
  // R154: come up on you unseen (or standing on you, where you cannot see it), it runs past into your frame and comes from there.
  const onYou = distance(raptor.at, player) < OPENING.raptorReachMetres / 2
  const cutIn = mouth === null && !toDoor && (!seen || onYou) && !still && distance(raptor.at, player) <= OPENING.cutInMetres + OPENING.raptorReachMetres ? aheadOf(level, player, yaw) : null
  const target = mouth ?? cutIn ?? (toDoor ? doorway(level) : player)
  const gap = distance(raptor.at, target)
  // Round ten (OPENING.doorGraceSeconds): you at the door, it reaches the doorway no sooner than the grace allows.
  const toGo = gap + (mouth === null ? 0 : distance(mouth, doorway(level)))
  const speed = toDoor && graceLeft > 0 ? Math.min(OPENING.raptorSpeed, Math.max(0, toGo - OPENING.raptorReachMetres - 0.05) / graceLeft) : OPENING.raptorSpeed
  // R154: seen, it comes to the edge of its reach in front of you, not onto you (where it would leave your frame).
  const room = still && mouth === null && !toDoor ? OPENING.stillHoldMetres : seen && target === player ? OPENING.raptorReachMetres / 2 : 0
  const step = Math.max(0, Math.min(gap - room, speed * TICK_SECONDS))
  const at = gap <= EPSILON ? raptor.at : add(raptor.at, scale(sub(target, raptor.at), step / gap))
  const clip = step > EPSILON ? 'run' : 'idle'
  return { ...raptor, at, facing: gap <= EPSILON ? raptor.facing : yawTo(raptor.at, target), clip, clipSeconds: clip === raptor.clip ? raptor.clipSeconds + TICK_SECONDS : 0 }
}

/** R154: the spot `OPENING.cutInMetres` ahead of you along your look, or the farthest of it the floor holds; you, when none. */
function aheadOf(level: BreachLevel, player: Vec2, yaw: number): Vec2 {
  const look = forward(yaw)
  for (let k = 1; k >= 0.25; k -= 0.25) {
    const spot = add(player, scale(look, OPENING.cutInMetres * k))
    if (walkable(planPoint(level, spot))) return spot
  }
  return player
}

// ---------------------------------------------------------------- what it knows of you (R334)

/** Whether this night's opening is R334's. */
export const huntsTheDome = (level: Pick<BreachLevel, 'prowl'>): boolean => H.on && level.prowl !== undefined

/** What the scene's tick hands it: you as the tick began and now, whether use is held at the door, when you reached it, seconds since the cut. */
export interface DomeTick {
  readonly was: PlayerState
  readonly now: PlayerState
  readonly shutting: boolean
  readonly doorAt: number | undefined
  /** How far the door is shut as the tick ends. */
  readonly doorShut: number
  readonly sinceCut: number
  readonly dropAt: number
}
type Kept = Pick<OpeningState, 'raptor' | 'hunter' | 'fallen' | 'raptorFramed' | 'thrown' | 'bitten'>
/** The scene's raptors after a tick, and the night's state where a man was lost in it or he was hurt. */
export interface DomeStep {
  readonly o: Kept
  readonly lost: Pick<BreachState, 'hits' | 'dead' | 'waiting'> | Pick<BreachState, 'hurt' | 'hurtTold'> | null
}

/** Seconds it still has to run, as fast as it can, till it is in the doorway. */
export const runsFor = (level: BreachLevel, a: SceneAnimal): number => (distance(a.at, doorway(level)) - OPENING.raptorReachMetres) / OPENING.raptorSpeed

/** Its jaws in the gap: by the side of it the leaf leaves, at him; and back out of it as he slams the leaf on it. */
export function doorBites(level: BreachLevel, raptor: SceneAnimal, bitten: number, t: DomeTick): SceneAnimal {
  const nose = noseOf(raptor.kind), v = t.sinceCut < bitten + H.door.biteSeconds ? nose - H.door.through : nose + 0.3
  return { ...raptor, at: lerp(raptor.at, openingPoint(level, { u: H.door.gap, v }), 0.3), facing: yawTo(raptor.at, eyeOf(level, t.now).at), clipSeconds: raptor.clipSeconds + TICK_SECONDS }
}

/** At the door, in its own time (OPENING_HUNT.door). */
export function toTheDoor(level: BreachLevel, a: SceneAnimal, t: DomeTick): SceneAnimal {
  const early = t.doorAt! + H.door.leastSeconds - t.sinceCut - runsFor(level, a)
  if (early > TICK_SECONDS && planPoint(level, a.at).v <= MOUTH_V) return turned(a, yawTo(a.at, doorway(level)), H.turn.quick, 'warn')
  return atTheDoorway(level, a) ? held(a) : runsAtYou(level, a, t.now.at, t.now.yaw, true, 0, false)
}

/** The jaws in the gap: he is hurt as by any bite. */
function bites(b: BreachState, a: SceneAnimal, t: DomeTick, kept: Kept, events: BreachEvent[]): DomeStep {
  events.push({ kind: 'doorBites', at: a.at })
  return { o: { ...kept, raptor: { ...a, clip: 'attack', clipSeconds: 0 }, bitten: t.sinceCut }, lost: { hurt: { at: b.tick, by: 'door' }, hurtTold: b.hurtTold ?? b.tick } }
}

/** While its blow has you down: where you are, thrown and then on your back; null otherwise. Your feet are not your own till then. */
export function thrownTo(o: OpeningState, sinceCut: number): Vec2 | null {
  if (o.thrown === undefined || sinceCut >= o.thrown.at + H.blow.seconds + H.blow.upAfter) return null
  const k = Math.min(1, (sinceCut - o.thrown.at) / H.blow.seconds)
  return lerp(o.thrown.from, o.thrown.to, 1 - exact.square(1 - k))
}

export function stepDome(level: BreachLevel, b: BreachState, o: OpeningState, t: DomeTick, events: BreachEvent[]): DomeStep {
  const hole = openingPoint(level, OPENING_PLAN.hole)
  const dropsIn = (): SceneAnimal => {
    events.push({ kind: 'raptorDrop', at: hole })
    return { kind: 'velociraptor', at: hole, facing: yawTo(hole, openingPoint(level, OPENING_PLAN.console)), clip: 'sniff', clipSeconds: 0 }
  }
  // A glance away does not begin its second in your frame again (one who went to and fro before it was never reached): it runs back half as fast.
  // Out by the door the eye has turned to face back in, as it is drawn: with the look he walked out by he was held never to have seen it, and it never had him (far-7).
  const eyes = (p: PlayerState): PlayerState => ({ ...p, ...eyeOf(level, p) })
  const inFrame = o.raptor !== null && inTheFrame(level, eyes(t.was), o.raptor.at) ?(o.raptorFramed ?? 0) + TICK_SECONDS : (o.raptorFramed ?? 0) - TICK_SECONDS / 2
  const framed = inFrame > 0 ? { raptorFramed: inFrame } : {}
  // Whether what is in the doorway now has him: the leaf not far enough shut to hold it, or not pushed.
  const late = (a: SceneAnimal): boolean => atTheDoorway(level, a) && !(t.shutting && t.doorShut >= H.door.holdsShare) && inFrame >= STRIKE_WARNING.framedSeconds - EPSILON
  if (o.bitten !== undefined && o.raptor !== null) {
    // By the side of the gap the leaf leaves, at him; and back out of it as he slams the leaf on it.
    const { raptor, fallen, bitten, hunter } = o, nose = noseOf('velociraptor'), v = t.sinceCut < bitten + H.door.biteSeconds ? nose - H.door.through : nose + 0.3
    return { o: { raptor: { ...raptor, at: lerp(raptor.at, openingPoint(level, { u: H.door.gap, v }), 0.3), facing: yawTo(raptor.at, eyeOf(level, t.now).at), clipSeconds: raptor.clipSeconds + TICK_SECONDS }, ...(fallen === undefined ? {} : { fallen }), ...(hunter === undefined ? {} : { hunter }), bitten, ...framed }, lost: null }
  }
  // His killer's mate: in once you are at the door, down the tunnel behind you, and shut out by it.
  if (o.fallen !== undefined) {
    const { fallen } = o
    const { thrown } = o
    if (o.raptor === null) return { o: { ...(thrown === undefined ? {} : { thrown }), raptor: t.doorAt !== undefined && t.sinceCut >= Math.max(t.doorAt, fallen.at + H.mateSeconds) ? dropsIn() : null, fallen }, lost: null }
    const mate = toTheDoor(level, o.raptor, t)
    return late(mate) ? bites(b, mate, t, { raptor: mate, fallen, ...framed }, events) : { o: { raptor: mate, fallen, ...framed }, lost: null }
  }
  if (o.raptor === null) return { o: { raptor: t.sinceCut >= t.dropAt - EPSILON ? dropsIn() : null, ...(t.sinceCut >= t.dropAt - EPSILON ? { hunter: { does: 'sniffs', since: t.sinceCut, sure: 0, place: -1, still: 0 } } : {}) }, lost: null }
  const hunter = o.hunter!
  if (hunter.does !== 'comes') return { o: { ...minds(level, o.raptor, hunter, t, events), ...framed }, lost: null }

  // It comes. In the tunnel with your back to it, it is at your heels and heard; it takes nobody who has not seen it.
  const seen = o.raptorFramed !== undefined
  const heels = planPoint(level, t.now.at).v <= MOUTH_V && !seen
  const member = detailAtDoor(level, b.waiting).withYou[0]
  const barks = t.sinceCut < hunter.since + H.barkSeconds
  // From the desk it leaps down to the floor before it.
  if (!barks && hunter.place < 0) return { o: { raptor: { ...o.raptor, at: landing(level, t.now.at) }, hunter: { ...hunter, place: 0 }, ...framed }, lost: null }
  if (!barks && planPoint(level, t.now.at).v < 0) {
    const a = toTheDoor(level, o.raptor, t)
    if (!late(a)) return { o: { raptor: a, hunter, ...framed }, lost: null }
    if (member === undefined) return bites(b, a, t, { raptor: a, hunter, ...framed }, events)
    const shot = guardRunsIn(level, b, a, t, member, events)
    return { ...shot, o: { ...shot.o, fallen: { ...shot.o.fallen!, door: true } } }
  }
  const inRoom = planPoint(level, t.now.at).v > MOUTH_V
  const raptor = barks ? turned(o.raptor, yawTo(o.raptor.at, t.now.at), H.turn.quick, 'warn') : inRoom ? comesBefore(level, o.raptor, t.now) : runsAtYou(level, o.raptor, t.now.at, t.now.yaw, seen, 0, heels || member === undefined)
  if (o.thrown !== undefined && member !== undefined) {
    // Over you as you land; and there is the shot.
    if (t.sinceCut >= o.thrown.at + H.blow.seconds - EPSILON) {
      const shot = guardRunsIn(level, b, o.raptor, t, member, events)
      return { ...shot, o: { ...shot.o, thrown: o.thrown } }
    }
    const over = add(o.thrown.to, scale(sub(o.raptor.at, o.thrown.to), Math.min(1, H.beforeMetres / Math.max(EPSILON, distance(o.raptor.at, o.thrown.to)))))
    return { o: { raptor: { ...o.raptor, at: lerp(o.raptor.at, over, 0.15), facing: yawTo(o.raptor.at, t.now.at), clip: 'attack', clipSeconds: t.sinceCut - o.thrown.at }, hunter, thrown: o.thrown, ...framed }, lost: null }
  }
  const before = inRoom
    ? raptor.clip === 'idle' && raptor.clipSeconds >= H.rearsSeconds && !barks
    : distance(raptor.at, t.now.at) <= OPENING.raptorReachMetres + EPSILON && (framed.raptorFramed ?? 0) >= STRIKE_WARNING.framedSeconds - EPSILON
  const has = member !== undefined && !t.shutting && before && inTheFrame(level, t.now, raptor.at)
  if (!has) return { o: { raptor, hunter, ...framed }, lost: null }
  events.push({ kind: 'domeBlow', at: raptor.at })
  return { o: { raptor, hunter, thrown: { from: t.now.at, to: thrownBack(level, t.now), at: t.sinceCut }, ...framed }, lost: null }
}

/** In the room: to the spot before your face, round you where you stand between, and there it feints at you (view/opening.ts `waiting`). */
function comesBefore(level: BreachLevel, a: SceneAnimal, you: PlayerState): SceneAnimal {
  const look = forward(you.yaw)
  let spot = you.at
  for (let m: number = H.beforeMetres; m >= H.asideMetres; m -= 0.1) {
    const p = add(you.at, scale(look, m))
    if (walkable(planPoint(level, p))) { spot = p; break }
  }
  // Nowhere to stand there (your nose to a wall): beside you, on the side it is on.
  if (spot === you.at) spot = add(you.at, scale(sub(a.at, you.at), H.asideMetres / Math.max(EPSILON, distance(a.at, you.at))))
  const gap = distance(a.at, spot)
  // Reared, it goes from side to side with you.
  const rears = gap <= (a.clip === 'idle' ? H.beforeMetres : 0.35)
  if (gap <= EPSILON) return turned(a, yawTo(a.at, you.at), H.turn.quick * 2, 'idle')
  const at = roundYou(level, a.at, add(a.at, scale(sub(spot, a.at), Math.min(gap, OPENING.raptorSpeed * TICK_SECONDS) / gap)), you.at)
  return rears ? { ...turned(a, yawTo(at, you.at), H.turn.quick * 2, 'idle'), at } : { ...turned(a, yawTo(a.at, at), H.turn.quick * 3, 'run'), at }
}

/** A step from `from` to `to`, kept off you: round you, never through you. */
function roundYou(level: BreachLevel, from: Vec2, to: Vec2, you: Vec2): Vec2 {
  const off = sub(to, you)
  const by = exact.hypot2(off.x, off.z)
  if (by >= H.asideMetres || by <= EPSILON) return to
  // On round the way it was going.
  const across = { x: -off.z / by, z: off.x / by }
  const way = across.x * (to.x - from.x) + across.z * (to.z - from.z) >= 0 ? 1 : -1
  const on = add(scale(off, 1 / by), scale(across, way * (distance(from, to) / H.asideMetres)))
  const at = add(you, scale(on, H.asideMetres / exact.hypot2(on.x, on.z)))
  return walkable(planPoint(level, at)) ? at : to
}

/** Metres of open floor from `at` toward `dir`: to the walls and the desk. */
function openFloor(level: BreachLevel, at: Vec2, dir: Vec2): number {
  let m = 0
  for (;;) {
    const p = planPoint(level, add(at, scale(dir, m + SAVE.clearStepMetres)))
    if (m >= SAVE.clearCapMetres || !planAir(p) || atConsole(p, 0)) return m
    m += SAVE.clearStepMetres
  }
}

/** Where its blow lays you: back along your look, as far as leaves room before you (OPENING_HUNT.blow) and the floor allows. */
function thrownBack(level: BreachLevel, you: PlayerState): Vec2 {
  const back = scale(forward(you.yaw), -1)
  const [least, most] = H.blow.metres
  const want = Math.max(least!, Math.min(most!, H.blow.roomMetres - openFloor(level, you.at, forward(you.yaw))))
  let to = you.at
  for (let m = 0.2; m <= want; m += 0.2) {
    const at = add(you.at, scale(back, m))
    if (!walkable(planPoint(level, at))) break
    to = at
  }
  return to
}

/** Where it comes down off the desk: on one side of you, or the other where you stand on that. */
function landing(level: BreachLevel, you: Vec2): Vec2 {
  const near = openingPoint(level, H.lands)
  return distance(near, you) >= H.asideMetres ? near : openingPoint(level, { u: -H.lands.u, v: H.lands.v })
}

/** The door swinging to on it: it comes no farther, and snaps. */
const held = (a: SceneAnimal): SceneAnimal => ({ ...a, clip: 'idle', clipSeconds: a.clip === 'idle' ? a.clipSeconds + TICK_SECONDS : 0 })

export const atTheDoorway = (level: BreachLevel, a: SceneAnimal): boolean => distance(a.at, doorway(level)) <= OPENING.raptorReachMetres

/** `a` standing, its body come round toward `facing` at so many degrees a second. */
function turned(a: SceneAnimal, facing: number, degrees: number, clip: SceneAnimal['clip']): SceneAnimal {
  const off = wrapAngle(facing - a.facing)
  const most = radians(degrees) * TICK_SECONDS
  return { ...a, facing: wrapAngle(a.facing + Math.max(-most, Math.min(most, off))), clip, clipSeconds: clip === a.clip ? a.clipSeconds + TICK_SECONDS : 0 }
}

/** How sure it gets of you this tick, a second: by how you move, where it looks, how far off; less than nothing while you are still or out of its senses. */
function suresAt(level: BreachLevel, raptor: SceneAnimal, t: DomeTick): number {
  const moved = distance(t.was.at, t.now.at) > EPSILON
  if (!moved) return -H.sure.fades
  const gap = distance(raptor.at, t.now.at)
  const off = (Math.abs(wrapAngle(yawTo(raptor.at, t.now.at) - raptor.facing)) * 180) / Math.PI
  const E = H.eyes
  const eye = off <= E.wideDegrees ? 1 : off >= E.blindDegrees ? 0 : 1 - ((1 - E.edgeShare) * (off - E.wideDegrees)) / (E.blindDegrees - E.wideDegrees)
  const sees = eye > 0 && planSees(planPoint(level, raptor.at), planPoint(level, t.now.at)) ? eye * Math.max(E.farShare, 1 - gap / E.farMetres) : 0
  const run = t.now.stance === 'sprint'
  const seen = sees * (run ? H.sure.run : t.now.stance === 'crouch' ? H.sure.creep : H.sure.walk)
  const heard = run ? H.sure.hearsRun : t.now.stance === 'walk' && gap <= H.sure.stepsMetres ? H.sure.hearsWalk : 0
  const most = Math.max(seen, heard)
  return most > 0 ? most : -H.sure.fades
}

/** One tick of its round, its nose, its ears and its eyes, until it is sure of you. */
function minds(level: BreachLevel, a: SceneAnimal, h: OpeningHunter, t: DomeTick, events: BreachEvent[]): Pick<OpeningState, 'raptor' | 'hunter'> {
  const now = t.sinceCut
  const say = (what: Extract<BreachEvent, { kind: 'domeHunter' }>['what']): void => void events.push({ kind: 'domeHunter', at: a.at, what })
  const rate = suresAt(level, a, t)
  const sure = Math.max(0, Math.min(1, h.sure + rate * TICK_SECONDS))
  const saw = rate > 0 ? t.now.at : (h.saw ?? t.now.at)
  // The door's wheel groans the length of the tunnel: it knows where you are.
  if (t.doorAt !== undefined || (h.does === 'looks' && sure >= 1 - EPSILON && now >= h.since + H.leastSeconds)) {
    say('bark')
    return { raptor: turned(a, yawTo(a.at, t.now.at), H.turn.quick, 'warn'), hunter: { does: 'comes', since: now, sure: 1, place: h.place, still: 0 } }
  }
  if (h.does === 'looks') {
    const still = rate > 0 ? 0 : h.still + TICK_SECONDS
    const raptor = turned(a, yawTo(a.at, saw), H.turn.quick, 'guardHatch')
    if (still < H.letsGoSeconds) return { raptor, hunter: { ...h, sure: Math.max(sure, H.sure.notices / 2), still, saw } }
    // Nothing. It goes on, to the place of its round farthest from you.
    say('letsGo')
    const far = H.round.map((p, i) => ({ i, gap: i < H.again ? -1 : distance(openingPoint(level, p), t.now.at) })).reduce((x, y) => (y.gap > x.gap ? y : x))
    return { raptor, hunter: { does: 'walks', since: now, sure: 0, place: far.i, still: 0 } }
  }
  if (sure >= H.sure.notices) {
    say('huh')
    return { raptor: turned(a, yawTo(a.at, saw), H.turn.quick, 'guardHatch'), hunter: { does: 'looks', since: now, sure, place: h.place, still: 0, saw } }
  }
  const goes = (place: number, from = a): Pick<OpeningState, 'raptor' | 'hunter'> => ({ raptor: from, hunter: { does: 'walks', since: now, sure, place, still: 0 } })
  // Dropped in: its nose at the set that spoke; then its head up, over the room, past you.
  if (h.place < 0) {
    const you = yawTo(a.at, t.now.at)
    if (h.does === 'sniffs') {
      if (crossed(h, now, 0.5)) say('sniff')
      if (now < h.since + H.sniffsSeconds) return { raptor: turned(a, a.facing, 0, 'sniff'), hunter: { ...h, sure } }
      return { raptor: a, hunter: { ...h, does: 'listens', since: now, sure } }
    }
    // Down off the desk on your side of it, clear of you.
    if (now >= h.since + H.listensSeconds) return goes(0, { ...a, at: landing(level, t.now.at) })
    // From one side of you to the other, slowly: what is still, it looks past.
    return { raptor: turned(a, you + radians(50) * exact.cos((Math.PI * (now - h.since)) / H.listensSeconds), H.turn.easy, 'listen'), hunter: { ...h, sure } }
  }
  const place = H.round[h.place]!
  const next = h.place + 1 < H.round.length ? h.place + 1 : H.again
  if (h.does === 'walks') {
    const to = openingPoint(level, place)
    const gap = distance(a.at, to)
    if (gap <= 0.25) {
      if (place.does === 'listens') say(place.faces === 'you' ? 'sniff' : 'contact')
      return { raptor: a, hunter: { does: place.does, since: now, sure, place: h.place, still: 0 } }
    }
    const step = add(a.at, scale(sub(to, a.at), Math.min(gap, H.pace * TICK_SECONDS) / gap))
    const at = roundYou(level, a.at, step, t.now.at)
    // Somebody stands on the place itself: it goes on to the next.
    if (distance(to, t.now.at) < H.asideMetres && gap < H.asideMetres * 2) return goes(next)
    return { raptor: { ...turned(a, yawTo(a.at, at), H.turn.easy * 2, 'walk'), at }, hunter: { ...h, sure } }
  }
  if (h.does === 'sniffs' && (crossed(h, now, 0.4) || crossed(h, now, 2.6))) say('sniff')
  if (now >= h.since + place.seconds) return goes(next)
  // Before your face its own goes a little to one side of you and the other.
  const faces = place.faces === 'you' ? yawTo(a.at, t.now.at) + radians(14) * exact.cos((Math.PI * 2 * (now - h.since)) / place.seconds) : wrapAngle(level.opening.outward + radians(place.faces))
  return { raptor: turned(a, faces, H.turn.easy, h.does === 'listens' ? 'listen' : 'sniff'), hunter: { ...h, sure } }
}

/** Whether `seconds` into what it does fall in this tick. */
const crossed = (h: OpeningHunter, now: number, seconds: number): boolean => now >= h.since + seconds - EPSILON && now - TICK_SECONDS < h.since + seconds - EPSILON

// ---------------------------------------------------------------- the guard who comes between (R140, R334)

/** The eye as it is drawn, for his scene to stand by: at the door you have stepped out and look back in. */
const eyeOf = (level: BreachLevel, p: PlayerState): { readonly at: Vec2; readonly yaw: number } =>
  planPoint(level, p.at).v < 0 ? { at: openingPoint(level, { u: 0, v: DOOR_EYE_V }), yaw: wrapAngle(p.yaw + Math.PI) } : { at: p.at, yaw: p.yaw }

/** As it has you: his shot, his run, and both of them down (guardScene.ts, as anywhere in the night). He comes by the tunnel, from the door. */
function guardRunsIn(level: BreachLevel, b: BreachState, raptor: SceneAnimal, t: DomeTick, member: MemberId, events: BreachEvent[]): DomeStep {
  const you = eyeOf(level, t.now)
  const look = forward(you.yaw)
  const side = right(you.yaw)
  const open = (dir: Vec2): number => openFloor(level, you.at, dir)
  const comes = sub(planPoint(level, you.at).v > MOUTH_V ? openingPoint(level, { u: 0, v: MOUTH_V }) : doorway(level), you.at)
  const across = comes.x * side.x + comes.z * side.z
  const ahead = comes.x * look.x + comes.z * look.z
  const from = planPoint(level, you.at).v < 0 || ahead < -Math.abs(across) ? 'behind' : across > 0 ? 'right' : 'left'
  const ground = { left: open(scale(side, -1)), right: open(side), ahead: open(look), behind: open(scale(look, -1)) }
  // The scenes from a side are chosen by the ground (guardSceneOf); a side he does not come from is told as shut.
  const shut = 3
  const clear = { ...ground, left: from === 'left' ? ground.left : Math.min(shut, ground.left), right: from === 'right' ? ground.right : Math.min(shut, ground.right) }
  const scene = guardSceneOf({ member, from, clear }, 'animal.velociraptor')
  if (scene?.kind !== 'pack') throw new Error('a raptor has its scenes')
  const laid = saveDownAt(scene, you.at, you.yaw)
  const down = guardDown(scene)
  // He goes down before your eyes, and is seen down whether or not you look at him lying: the card named the claw's man alone to one who walked on (by hand, 2026-12-23).
  const downAt = tickOf(b.tick + ticks(down))
  const hit: Hit = {
    tick: b.tick, cause: { kind: 'opening' }, takenBy: member, died: true, fell: { at: laid.man.at, yaw: laid.man.facing },
    downAt, seenAt: downAt, scene: { clip: scene.clip, mirror: scene.mirror, hunter: scene.hunter },
  }
  events.push({
    kind: 'guardSaves', member, by: 'opening', at: laid.man.at, from, shotFrom: add(you.at, scale(comes, Math.min(1, SAVE.runMetres / Math.max(EPSILON, exact.hypot2(comes.x, comes.z))))),
    clear, downInSeconds: down, sceneSeconds: guardSceneSeconds(scene), striker: { at: raptor.at, bearingDegrees: (wrapAngle(you.yaw - yawTo(you.at, raptor.at)) * 180) / Math.PI },
  })
  return {
    o: { raptor: null, fallen: { raptor: { ...raptor, at: laid.animal.at, facing: laid.animal.facing, clip: scene.clip, clipSeconds: 0 }, at: t.sinceCut + guardSceneSeconds(scene), member } },
    lost: { hits: [...b.hits, hit], dead: [...b.dead, member], waiting: b.waiting.map((w) => ({ ...w, members: w.members.filter((m) => m !== member) })) },
  }
}
