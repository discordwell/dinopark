/**
 * Unit `breach-core`. What comes down the tunnel after him: how it runs at him (R51 to R154, every night's), and how it comes to the door and has its jaws in the gap of it (R374, far-7).
 */
import type { PlayerState, SceneAnimal } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { noseOf } from '../data/animals.ts'
import { OPENING, OPENING_DOOR as D } from '../data/opening.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { openingPoint } from '../geom/planPoint.ts'
import { add, distance, forward, lerp, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { DOOR_EYE_V, MOUTH_V, planPoint, walkable, yawTo } from './openingPlan.ts'
import { wrapAngle } from './player.ts'

const EPSILON = 1e-9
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

// ---------------------------------------------------------------- it comes to the door

/** What the scene's tick hands it: you now, when you reached the door, seconds since the cut. */
export interface DoorTick {
  readonly now: PlayerState
  readonly doorAt: number | undefined
  readonly sinceCut: number
}

/** Seconds it still has to run, as fast as it can, till it is in the doorway. */
export const runsFor = (level: BreachLevel, a: SceneAnimal): number => (distance(a.at, doorway(level)) - OPENING.raptorReachMetres) / OPENING.raptorSpeed

export const atTheDoorway = (level: BreachLevel, a: SceneAnimal): boolean => distance(a.at, doorway(level)) <= OPENING.raptorReachMetres

/** Its jaws in the gap: by the side of it the leaf leaves, at him; and back out of it as he slams the leaf on it. */
export function doorBites(level: BreachLevel, raptor: SceneAnimal, bitten: number, t: DoorTick): SceneAnimal {
  const nose = noseOf(raptor.kind), v = t.sinceCut < bitten + D.biteSeconds ? nose - D.through : nose + 0.3
  return { ...raptor, at: lerp(raptor.at, openingPoint(level, { u: D.gap, v }), 0.3), facing: yawTo(raptor.at, eyeOf(level, t.now)), clipSeconds: raptor.clipSeconds + TICK_SECONDS }
}

/** At the door, in its own time (OPENING_DOOR). */
export function toTheDoor(level: BreachLevel, a: SceneAnimal, t: DoorTick): SceneAnimal {
  const early = t.doorAt! + D.leastSeconds - t.sinceCut - runsFor(level, a)
  if (early > TICK_SECONDS && planPoint(level, a.at).v <= MOUTH_V) return turned(a, yawTo(a.at, doorway(level)), D.turns, 'warn')
  return atTheDoorway(level, a) ? held(a) : runsAtYou(level, a, t.now.at, t.now.yaw, true, 0, false)
}

/** The door swinging to on it: it comes no farther, and snaps. */
const held = (a: SceneAnimal): SceneAnimal => ({ ...a, clip: 'idle', clipSeconds: a.clip === 'idle' ? a.clipSeconds + TICK_SECONDS : 0 })

/** `a` standing, its body come round toward `facing` at so many degrees a second. */
function turned(a: SceneAnimal, facing: number, degrees: number, clip: SceneAnimal['clip']): SceneAnimal {
  const off = wrapAngle(facing - a.facing)
  const most = radians(degrees) * TICK_SECONDS
  return { ...a, facing: wrapAngle(a.facing + Math.max(-most, Math.min(most, off))), clip, clipSeconds: clip === a.clip ? a.clipSeconds + TICK_SECONDS : 0 }
}

/** The eye as it is drawn: at the door you have stepped out and look back in. */
const eyeOf = (level: BreachLevel, p: PlayerState): Vec2 => (planPoint(level, p.at).v < 0 ? openingPoint(level, { u: 0, v: DOOR_EYE_V }) : p.at)
