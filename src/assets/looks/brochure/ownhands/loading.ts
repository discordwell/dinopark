import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { OwnHands } from '../../../../contract/ownHands.ts'
import { LOOK_IN } from '../../../../core/data/ownHands.ts'
import { PI } from '../ink.ts'
import { blend, HAND, handFrame, type HandPose } from './hand.ts'
import { chamberAt, CRANE, CYLINDER, OPENS, ROD } from './revolver.ts'

/**
 * The owner, 2026-12-27: "loading bullets into the revolver being off ... the FPS needs to be a polished game that works as a standalone". The revolver loaded as a man does it with a swing-out
 * magnum, posed from what the rules say (`OwnHands`, src/core/breach/cylinder.ts): the cylinder swung out to the left with the muzzle down and its chambers to the eye; the muzzle up, his palm on
 * the rod once, the fired cases out; the muzzle down again, and round after round held by its rim, let into the chamber before his thumb and pressed home with it, the cylinder turned on by one.
 * A round between his fingers is where his fingers are, and on the chamber's own line before it goes in: the one is worked out from the other (`wristOf`).
 */
export interface Hang {
  readonly at: Vector3
  readonly turn: Quaternion
}
export interface Wrist {
  readonly at: Vector3
  readonly turn: Quaternion
  readonly pose: HandPose
}

export const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
export const clamp = (x: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, x))
export const smooth = (x: number): number => { const k = clamp(x); return k * k * (3 - 2 * k) }
/** `x` from `a` to `b` as 0 to 1, eased. */
export const between = (x: number, a: number, b: number): number => smooth((x - a) / (b - a))
export const turnOf = (pitch: number, yaw: number, roll: number): Quaternion => new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
export const frameOf = (along: Vector3, palm: Vector3): Quaternion => new Quaternion().setFromRotationMatrix(handFrame(v(0, 0, 0), along, palm))
export const held = (at: Vector3, along: Vector3, palm: Vector3, pose: HandPose): Wrist => ({ at, turn: frameOf(along, palm), pose })
export const mixed = (a: Wrist, b: Wrist, k: number): Wrist => (k <= 0 ? a : k >= 1 ? b : { at: a.at.clone().lerp(b.at, k), turn: a.turn.clone().slerp(b.turn, k), pose: blend(a.pose, b.pose, k) })
const ONE = v(1, 1, 1), AXIS = v(0, 0, 1)

/** How the gun is held with its cylinder out: its turn, and where the middle of the cylinder's back comes to, eye space. Muzzle down for the rounds, muzzle up for the rod. */
const DOWNWARD = { turn: turnOf(-0.9, 0.38, 0.36), back: v(-0.012, -0.052, -0.228) } as const
const UPWARD = { turn: turnOf(1.12, 0.28, 0.08), back: v(-0.048, -0.082, -0.3) } as const

/** Shares of LOOK_IN.casesSeconds: the muzzle up, the palm over the rod, on it (`strikes`, the rules' own moment), off it, the muzzle down, the hand gone to the coat and back with a palm of rounds. */
const STRIKES = LOOK_IN.strikeAt / LOOK_IN.casesSeconds
const CASES = { up: [0, STRIKES - 0.08], over: [0.03, STRIKES - 0.12], falls: [STRIKES - 0.09, STRIKES], off: [STRIKES + 0.06, STRIKES + 0.18], down: [STRIKES + 0.14, 0.88], coat: [STRIKES + 0.07, 0.72], back: [0.72, 1] } as const
/** Shares of a round: out of the palm between his fingers, over its chamber, let in, his fingers off it and the thumb on its rim, home. */
const ROUND = { picked: 0.24, over: 0.44, in: 0.64, thumb: 0.8, letIn: 0.6 } as const

/** A place of the open cylinder in the gun's frame: `x`, `y` off the cylinder's middle and `z` behind its back, with the crane at `swung`. */
const onCylinder = (x: number, y: number, z: number, swung: number): Vector3 =>
  v(CYLINDER.at[0] - CRANE.x + x, CYLINDER.at[1] - CRANE.y + y, CYLINDER.at[2] + CYLINDER.half + z).applyAxisAngle(AXIS, swung).add(v(CRANE.x, CRANE.y, 0))
/** A round's middle, or a case's, in chamber `k`, the gun's frame: `out` metres back out of it. */
export const inChamber = (k: number, swung: number, turn: number, out: number): Vector3 => {
  const a = chamberAt(k) - chamberAt(0) * turn
  return onCylinder(Math.sin(a) * CYLINDER.ring, Math.cos(a) * CYLINDER.ring, HOME + out, swung)
}
/** A round is home with its middle so far behind the cylinder's back, its rim on it. */
const HOME = -0.0185
const MOUTH = 0.0425

/** How far the muzzle is up for the rod, 0 to 1. */
export function muzzleUp(h: Pick<OwnHands, 'loading'>): number {
  const u = h.loading?.of === 'cases' ? h.loading.share : 0
  return between(u, ...CASES.up) * (1 - between(u, ...CASES.down))
}
/** Where the gun hangs with its cylinder out, eye space, the muzzle up so far. */
export function hangOpen(h: Pick<OwnHands, 'loading'>, k = muzzleUp(h)): Hang {
  const u = h.loading?.of === 'cases' ? h.loading.share : 0
  const turn = DOWNWARD.turn.clone().slerp(UPWARD.turn, k), back = DOWNWARD.back.clone().lerp(UPWARD.back, k)
  // His hand gives a little under the blow.
  const blow = h.loading?.of === 'cases' ? Math.max(0, 1 - Math.abs(u - STRIKES - 0.02) / 0.06) : 0
  back.y -= 0.014 * smooth(blow)
  return { at: back.sub(onCylinder(0, 0, 0, OPENS).applyQuaternion(turn)), turn }
}
/** How far the rod is pushed, 0 to 1, and with it the star that lifts what stands in the chambers. */
export function rodAt(h: Pick<OwnHands, 'loading'>): number {
  if (h.loading?.of !== 'cases') return 0
  const u = h.loading.share
  return between(u, STRIKES - 0.035, STRIKES) * (1 - between(u, ...CASES.off))
}

// ---------------------------------------------------------------- a round and the hand that has it

/** The left hand's grip on a round (hand.ts HAND.hold): where the middle of its rim is in the hand's frame, and the end of the thumb. Found by search over the joints (2026-12-27): the finger's end and the thumb's stand a rim apart there. */
const RIM = v(-0.0317, 0.1415, 0.0447), THUMB_END = v(-0.0312, 0.1261, 0.0447)
/** From a round's middle to the middle of its rim, as large as it is drawn in the fingers. */
const TO_RIM = 0.0204
export const ROUND_SIZE = 1.05
/** The hand leans over about the line between the two that hold the round, radians, so that the other three are off the cylinder. */
const LEANS = 0.2
/** A round in the hand's frame, its point out of the palm. */
const IN_FINGERS = new Matrix4().compose(v(RIM.x - TO_RIM * Math.sin(LEANS), RIM.y, RIM.z + TO_RIM * Math.cos(LEANS)), new Quaternion().setFromAxisAngle(v(0, 1, 0), PI - LEANS), ONE)
/** Which way his fingers come to the cylinder, in the gun's frame: from its left at its own distance from the eye, so that the hand is beside it and not before it. */
const COMES = v(Math.cos(-0.75), Math.sin(-0.75), 0)

/** The wrist, in the gun's frame, with the rim of the round it has (or the end of its thumb) at `rim`, the round on the line of the chambers. */
function wristOf(rim: Vector3, by: Vector3): { readonly at: Vector3; readonly turn: Quaternion } {
  const point = v(0, 0, -1), turn = frameOf(COMES, point.clone().multiplyScalar(Math.cos(LEANS)).addScaledVector(COMES.clone().cross(point), Math.sin(LEANS)))
  return { at: rim.clone().sub(by.clone().applyQuaternion(turn)), turn }
}

/** Where up to six rounds lie in the open palm, side by side across it, to be counted; and shut in the hand under three fingers, while the first finger and the thumb have another. The right hand's x; the left's is negated. */
const LIE_OPEN = [[0.066, 0.0275], [0.05, 0.029], [0.082, 0.0255], [0.034, 0.0295], [0.098, 0.0255], [0.114, 0.031]] as const
const LIE_SHUT = [[0.064, 0.029], [0.048, 0.03], [0.08, 0.0275], [0.056, 0.0415], [0.073, 0.0375], [0.088, 0.0385]] as const
/** Round `i` in the left hand's frame, the hand `shut` so far, 0 to 1. */
function inPalm(i: number, shut: number): Matrix4 {
  const [y0, z0] = LIE_OPEN[i]!, [y1, z1] = LIE_SHUT[i]!
  return new Matrix4().compose(
    v(0.003 + 0.009 * shut + 0.002 * Math.sin(i * 2.6), y0 + (y1 - y0) * shut, z0 + (z1 - z0) * shut),
    new Quaternion().setFromEuler(new Euler(0, PI / 2 + 0.07 * Math.sin(i * 3.1), 0.06 * Math.sin(i * 1.7))), v(1.06, 1.06, 1.06),
  )
}
function mixedAt(a: Matrix4, b: Matrix4, k: number): Matrix4 {
  const [p, q, s, p2, q2, s2] = [v(0, 0, 0), new Quaternion(), v(1, 1, 1), v(0, 0, 0), new Quaternion(), v(1, 1, 1)]
  a.decompose(p, q, s)
  b.decompose(p2, q2, s2)
  return new Matrix4().compose(p.lerp(p2, k), q.slerp(q2, k), s.lerp(s2, k))
}

// ---------------------------------------------------------------- the left hand

/** By the coat, out of the frame; with the rounds before his eyes; beside the cylinder with the next one coming. Eye space. */
export const DOWN = held(v(-0.24, -0.42, -0.2), v(0.25, 0.55, -0.8), v(0.8, 0.1, 0.3), HAND.rest)
const SHOWS = held(v(-0.168, -0.128, -0.272), v(0.52, 0.3, -0.7), v(0.26, 0.8, 0.62), HAND.cup)
const BESIDE = held(v(-0.198, -0.098, -0.25), v(0.86, 0.3, -0.36), v(0.3, 0.05, 0.95), HAND.keeps)

/** Coming to the cylinder and going from it his hand keeps so far behind its back and out to the left, the gun's frame. */
const AWAY_FROM = v(-0.036, 0.004, 0.024)

/** On the cylinder's outer side with the crane at `swung`: under it as it is looked at, and pressing it home. */
function onDrum(gun: Matrix4, gunTurn: Quaternion, swung: number, off: number): Wrist {
  // Shut, the barrel stands where his fingers were.
  const out = swung / OPENS, middle = onCylinder(0, 0, -0.03, swung), turn = frameOf(v(-0.16 + 0.3 * out, -0.2 * out, -1), v(1, 0.25 * out, 0.1))
  const at = middle.add(v(-CYLINDER.radius - off, -0.004 * out, 0)).sub(v(0, 0.074, 0.019).applyQuaternion(turn))
  return { at: at.applyMatrix4(gun), turn: turn.premultiply(gunTurn), pose: HAND.lays }
}

export interface AtCylinder {
  readonly wrist: Wrist
  /** What he is at: where it changes the hand goes over from where it was, and never jumps (rig.ts). */
  readonly at: 'drum' | 'cases' | 'shows' | 'round' | 'turns' | 'presses'
  /** Rounds in the palm and how far the hand is shut on them; the one between his fingers, in the hand's frame, or where it stands in the gun's. */
  readonly palm: number
  readonly shut: number
  readonly fingers: { readonly inHand: Matrix4 } | { readonly inGun: Matrix4 } | null
}

/** The left hand at the open cylinder. `gun` and `gunTurn`: the gun's frame in eye space; `swung`: the crane; `after`: what is turned now is turned after a round. */
export function leftAtCylinder(h: Pick<OwnHands, 'open' | 'loading' | 'palm' | 'turn' | 'shuts'>, gun: Matrix4, gunTurn: Quaternion, swung: number, after: boolean): AtCylinder {
  const inEye = (w: { readonly at: Vector3; readonly turn: Quaternion }, pose: HandPose): Wrist => ({ at: w.at.applyMatrix4(gun), turn: w.turn.premultiply(gunTurn), pose })
  const none = { palm: h.palm, shut: 0, fingers: null } as const
  if (h.shuts === true) {
    const w = onDrum(gun, gunTurn, swung, 0.0065), gone = 1 - between(h.open, 0, 0.14)
    return { ...none, wrist: mixed({ ...w, pose: h.palm > 0 ? HAND.fist : w.pose }, DOWN, 0.4 * gone), at: 'presses', shut: 1 }
  }
  if (h.loading?.of === 'cases') {
    const u = h.loading.share, push = rodAt(h)
    // The heel of the hand over the rod, his fingers away and behind the barrel, his arm from the left.
    const tip = onCylinder(0, 0, -2 * CYLINDER.half - ROD.long + ROD.stroke * push, swung), turn = frameOf(v(0.62, -0.78, 0.06), v(0, 0, 1))
    const high = 0.075 * (1 - between(u, ...CASES.falls)) + 0.06 * between(u, ...CASES.off)
    const over = inEye({ at: tip.add(v(0, 0, -high)).sub(v(-0.022, 0.056, 0.02).applyQuaternion(turn)), turn }, HAND.flat)
    const drum = onDrum(gun, gunTurn, swung, 0.004)
    if (u < CASES.coat[0]) {
      // Round the outside of the barrel.
      const k = between(u, ...CASES.over), w = mixed(drum, over, k)
      w.at.add(v(-0.07, 0.01, -0.05).multiplyScalar(Math.sin(PI * k)).applyQuaternion(gunTurn))
      return { ...none, palm: 0, wrist: w, at: 'cases' }
    }
    if (u < CASES.back[0]) {
      const k = between(u, ...CASES.coat), w = mixed(over, DOWN, k)
      w.at.add(v(-0.1, 0.03, 0.03).multiplyScalar(Math.sin(PI * k)))
      return { ...none, palm: 0, wrist: w, at: 'cases' }
    }
    return { ...none, wrist: mixed({ ...DOWN, pose: HAND.keeps }, SHOWS, between(u, ...CASES.back)), at: 'cases', shut: 1 - between(u, 0.76, 1) }
  }
  if (h.loading?.of === 'round') {
    const u = h.loading.share, i = Math.max(0, h.palm - 1)
    const seat = ROUND.letIn * between(u, ROUND.over, ROUND.in) + (1 - ROUND.letIn) * between(u, ROUND.thumb, 1)
    // It comes to the mouth of its chamber from a little behind it, on the chamber's line.
    const lead = 0.026 * (1 - between(u, ROUND.picked, ROUND.over)), middle = inChamber(0, swung, h.turn, MOUTH * (1 - seat) + lead)
    const has = inEye(wristOf(middle.clone().add(v(0, 0, TO_RIM)), RIM), HAND.hold), go = between(u, 0.04, ROUND.over)
    if (u <= ROUND.in) {
      const fingers = u >= ROUND.over ? { inGun: new Matrix4().compose(middle, new Quaternion(), ONE) } : { inHand: mixedAt(inPalm(i, 1), IN_FINGERS, between(u, 0, ROUND.picked)) }
      const w = mixed(BESIDE, has, go)
      w.at.add(AWAY_FROM.clone().multiplyScalar(Math.sin(PI * go)).applyQuaternion(gunTurn))
      return { wrist: { ...w, pose: blend(HAND.keeps, HAND.hold, between(u, 0, ROUND.picked)) }, at: 'round', palm: i, shut: 1, fingers }
    }
    const thumb = inEye(wristOf(middle.clone().add(v(0, 0, TO_RIM + 0.0075)), THUMB_END), HAND.press)
    // Off it, back and over, and on to its rim.
    const w = mixed(has, thumb, between(u, ROUND.in, ROUND.thumb))
    w.at.add(v(0, 0, 0.006 * Math.sin(PI * between(u, ROUND.in, ROUND.thumb))).applyQuaternion(gunTurn))
    return { wrist: w, at: 'round', palm: i, shut: 1, fingers: { inGun: new Matrix4().compose(middle, new Quaternion(), ONE) } }
  }
  if (h.turn !== 0) {
    // From the rim down the cylinder's outer side, which goes with his fingers, and back for the next.
    const home = inChamber(0, swung, after ? h.turn : 0, TO_RIM + 0.0075)
    // Drawn between two ticks it may be a little short of the chamber it has just come to.
    const k = after ? between(h.turn < 0 ? 1 + h.turn : h.turn, 0.08, 1) : 1, w = mixed(inEye(wristOf(home, THUMB_END), HAND.press), BESIDE, k)
    return { ...none, wrist: { ...w, at: w.at.clone().add(AWAY_FROM.clone().multiplyScalar(Math.sqrt(Math.max(0, Math.sin(PI * k)))).applyQuaternion(gunTurn)), pose: blend(w.pose, HAND.keeps, between(k, 0.3, 1)) }, at: 'turns', shut: 1 }
  }
  const comes = between(h.open, 0.3, 1)
  return h.palm > 0 ? { ...none, wrist: mixed(DOWN, SHOWS, comes), at: 'shows' } : { ...none, wrist: mixed(DOWN, onDrum(gun, gunTurn, swung, 0.004), comes), at: 'drum' }
}

/** The rounds in the palm, the left hand's own frame. */
export const palmed = (n: number, shut: number): Matrix4[] => Array.from({ length: Math.min(6, Math.max(0, n)) }, (_, i) => inPalm(i, shut))
