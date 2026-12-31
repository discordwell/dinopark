import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { OwnHands } from '../../../../contract/ownHands.ts'
import { LOOK_IN } from '../../../../core/data/ownHands.ts'
import { PI } from '../ink.ts'
import { LAID } from './found.ts'
import { blend, HAND, handFrame, type HandPose } from './hand.ts'
import { hold, inHand, opened, type Hold } from './hold.ts'
import { chamberAt, CRANE, CYLINDER, OPENS, ROD } from './revolver.ts'

/**
 * The owner, 2026-12-27: "loading bullets into the revolver being off ... the FPS needs to be a polished game that works as a standalone". The revolver loaded as a man does it with a swing-out
 * magnum, posed from what the rules say (`OwnHands`, src/core/breach/cylinder.ts): the cylinder swung out to the left with the muzzle down and its chambers to the eye; the muzzle up, his palm on
 * the rod once, the fired cases out; the muzzle down again, and round after round held by its rim, let into the chamber before his thumb and pressed home with it, the cylinder turned on by one.
 * A round between his fingers is where his fingers are, and on the chamber's own line before it goes in: how his hand has it there was found on the drawn gun (hold.ts), and it is moved with the round.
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

/**
 * Not nearer to his eye than so: at 16 cm his forearm was cut off by the edge of what is drawn, and his hands hid what they did (fresh lookers, 2026-12-31). 
 * How the gun is held with its cylinder out: its turn, and where the middle of the cylinder's back comes to, eye space. Muzzle down for the rounds, muzzle up for the rod. */
const DOWNWARD = { turn: turnOf(-0.9, 0.38, 0.36), back: v(-0.014, -0.058, -0.288) } as const
const UPWARD = { turn: turnOf(1.12, 0.28, 0.08), back: v(-0.048, -0.082, -0.3) } as const

/** Shares of LOOK_IN.casesSeconds: the muzzle up, the palm over the rod, on it (`strikes`, the rules' own moment), off it, the muzzle down, the hand gone to the coat and back with a palm of rounds. */
const STRIKES = LOOK_IN.strikeAt / LOOK_IN.casesSeconds
const CASES = { up: [0, STRIKES - 0.08], over: [0.03, STRIKES - 0.12], falls: [STRIKES - 0.09, STRIKES], off: [STRIKES + 0.06, STRIKES + 0.18], down: [STRIKES + 0.14, 0.88], coat: [STRIKES + 0.07, 0.69], back: [0.69, 0.87] } as const
/** Shares of a round: out of the palm between his fingers, over its chamber, let in, his fingers off it and the thumb on its rim, home. */
export const ROUND = { picked: 0.24, over: 0.42, in: 0.66, thumb: 0.8, letIn: 0.67 } as const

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

/** A round as large as it is drawn in his fingers, and lying in his palm. */
export const ROUND_SIZE = 1.05
const LOOSE = 1.06
/** The middle of the round in the chamber before his thumb, `seat` of the way in, the gun's frame. */
const seated = (swung: number, turn: number, seat: number): Vector3 => inChamber(0, swung, turn, MOUTH * (1 - seat))
/** The hold `h`, found with a round there, with that round `now`: the gun's frame. */
const with_ = (h: Hold, was: Vector3, now: Vector3): { readonly at: Vector3; readonly turn: Quaternion } => ({ at: h.at.clone().add(now).sub(was), turn: h.turn.clone() })
/** Shut on what he has left, thumb and forefinger free for the next one; and of six the last is between those. */
const keeps = (n: number): HandPose => (n > 5 ? hold('pinch').pose : hold('spares').pose)
const KEEPS = keeps(0)
/** The round between thumb and forefinger, the hand's own frame. */
const PINCHED = inHand(hold('pinch')).multiply(new Matrix4().makeTranslation(seated(OPENS, 0, ROUND.letIn)))

/** How far each of them lies along itself, metres, and how askew, radians. */
const ASKEW = [[0.003, 0.07], [-0.004, -0.05], [0.001, -0.02], [0.005, 0.1], [-0.003, 0.05], [0, -0.08]] as const
/** Loose rounds lie across the hand: open, side by side to be counted, and shut in his three fingers. Round `i` in the left hand's frame, the hand `shut` so far, 0 to 1. */
function inPalm(i: number, shut: number): Matrix4 {
  // Open they lie as they came out of his coat, none quite like the next.
  const [x0, y0, z0] = LAID.counted[i]!, k = shut, lies = new Matrix4().compose(v(-x0 + ASKEW[i]![0], y0, z0), new Quaternion().setFromEuler(new Euler(0, -PI / 2, 0)).premultiply(new Quaternion().setFromAxisAngle(AXIS, ASKEW[i]![1])), v(LOOSE, LOOSE, LOOSE)), last = LAID.spare[i]
  if (last === undefined) return mixedAt(lies, PINCHED, k)
  return mixedAt(lies, new Matrix4().compose(v(-last[0], last[1], last[2]), new Quaternion().setFromEuler(new Euler(0, -PI / 2, 0)), v(LOOSE, LOOSE, LOOSE)), k)
}
function mixedAt(a: Matrix4, b: Matrix4, k: number): Matrix4 {
  const [p, q, s, p2, q2, s2] = [v(0, 0, 0), new Quaternion(), v(1, 1, 1), v(0, 0, 0), new Quaternion(), v(1, 1, 1)]
  a.decompose(p, q, s)
  b.decompose(p2, q2, s2)
  return new Matrix4().compose(p.lerp(p2, k), q.slerp(q2, k), s.lerp(s2, k))
}

/** The thumb lifted `k` out of the way of the round that comes. */
const thumbUp = (p: HandPose, k: number): HandPose => ({ ...p, thumb: [p.thumb[0] + 0.42 * k, p.thumb[1] - 0.75 * k, p.thumb[2], p.thumb[3], p.thumb[4]] })
/** Thumb and forefinger a little apart, `k` of it: off the round between them. */
const lets = (p: HandPose, k: number): HandPose => ({ ...p, index: [p.index[0], p.index[1] - 0.14 * k, p.index[2] - 0.2 * k, p.index[3] - 0.1 * k], thumb: [p.thumb[0] + 0.12 * k, p.thumb[1], p.thumb[2] - 0.2 * k, p.thumb[3] - 0.15 * k, p.thumb[4]] })
/** Round `i` on its way out of his three fingers: along itself past the forefinger's side of them, and then between that and the thumb. */
function outOfPalm(i: number, k: number): Matrix4 {
  const lies = inPalm(i, 1), out = new Matrix4().makeTranslation(-0.044, 0.012, 0.014).multiply(lies)
  return k < 0.5 ? mixedAt(lies, out, 2 * k) : mixedAt(out, PINCHED, 2 * k - 1)
}

// ---------------------------------------------------------------- the left hand

/** By the coat, out of the frame; with the rounds before his eyes; beside the cylinder with the next one coming. Eye space. */
export const DOWN = held(v(-0.24, -0.42, -0.2), v(0.25, 0.55, -0.8), v(0.8, 0.1, 0.3), HAND.rest)
const SHOWS = held(v(-0.178, -0.138, -0.33), v(0.52, 0.3, -0.7), v(0.26, 0.8, 0.62), HAND.cup)
const BESIDE = held(v(-0.208, -0.106, -0.31), v(0.86, 0.3, -0.36), v(0.3, 0.05, 0.95), KEEPS)

/** Coming to the cylinder and going from it his hand keeps so far behind its back and out to the left, the gun's frame. */
const AWAY_FROM = v(-0.036, 0.004, 0.024)

/** On the cylinder's outer side with the crane at `swung`, `off` metres from it: his fingers round it as it is looked at, the flat of them on it as he presses it home. */
function onDrum(gun: Matrix4, gunTurn: Quaternion, swung: number, off: number): Wrist {
  const [open, shut] = [hold('drum'), hold('drumShut')], out = between(swung / OPENS, 0.05, 1), middle = onCylinder(0, 0, 0, swung)
  // Each as it lies to the cylinder's own middle, which comes in with the crane.
  const at = shut.at.clone().sub(onCylinder(0, 0, 0, 0)).lerp(open.at.clone().sub(onCylinder(0, 0, 0, OPENS)), out).add(middle)
  at.add(v(-1, -0.2, 0).normalize().multiplyScalar(off + 0.012 * Math.sin(PI * out)))
  return { at: at.applyMatrix4(gun), turn: shut.turn.clone().slerp(open.turn, out).premultiply(gunTurn), pose: blend(shut.pose, open.pose, out) }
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
  const none = { palm: h.palm, shut: 0, fingers: null } as const, [pinch, presses] = [hold('pinch'), hold('presses')]
  /** With the ball of the thumb on the rim of the round whose middle is there. */
  const pressing = (middle: Vector3): Wrist => inEye(with_(presses, seated(OPENS, 0, 1), middle), presses.pose)
  if (h.shuts === true) {
    // With rounds left in it his hand is shut, and it is the backs of its bent fingers that press.
    const w = onDrum(gun, gunTurn, swung, h.palm > 0 ? 0.052 : 0), gone = 1 - between(h.open, 0, 0.14)
    return { ...none, wrist: mixed({ ...w, pose: h.palm > 0 ? keeps(h.palm) : w.pose }, DOWN, 0.4 * gone), at: 'presses', shut: 1 }
  }
  if (h.loading?.of === 'cases') {
    const u = h.loading.share, push = rodAt(h), strikes = hold('strikes')
    // The heel of the hand over the rod, his fingers away and behind the barrel, his arm from the left; and with the rod as far as that goes.
    const high = 0.075 * (1 - between(u, ...CASES.falls)) + 0.06 * between(u, ...CASES.off) + ROD.stroke * (1 - push) * (u < STRIKES ? 1 : 0)
    const over = inEye({ at: strikes.at.clone().add(v(0, 0, -high)), turn: strikes.turn.clone() }, strikes.pose)
    const drum = onDrum(gun, gunTurn, swung, 0)
    if (u < CASES.coat[0]) {
      // Round the outside of the barrel.
      const k = between(u, ...CASES.over), w = mixed(drum, over, clamp((k - 0.08) / 0.92))
      w.at.add(v(-0.09, 0.01, -0.06).multiplyScalar(Math.sin(PI * k) ** 3).applyQuaternion(gunTurn)).add(v(0, -1, 0).applyQuaternion(drum.turn).multiplyScalar(0.09 * Math.sin(PI * Math.sqrt(clamp((k - 0.06) / 0.94)))))
      return { ...none, palm: 0, wrist: { ...w, pose: blend(w.pose, opened(w.pose), smooth(k * 30) * (1 - between(k, 0.7, 1))) }, at: 'cases' }
    }
    if (u < CASES.back[0]) {
      const k = between(u, ...CASES.coat), w = mixed(over, DOWN, k)
      w.at.add(v(-0.1, 0.03, 0.03).multiplyScalar(Math.sin(PI * k)))
      return { ...none, palm: 0, wrist: w, at: 'cases' }
    }
    const shut = 1 - between(u, 0.71, 0.83)
    return { ...none, wrist: { ...mixed(DOWN, SHOWS, between(u, ...CASES.back)), pose: blend(HAND.cup, keeps(h.palm), shut) }, at: 'cases', shut }
  }
  if (h.loading?.of === 'round') {
    const u = h.loading.share, i = Math.max(0, h.palm - 1)
    const seat = ROUND.letIn * between(u, ROUND.over, ROUND.in) + (1 - ROUND.letIn) * between(u, ROUND.thumb, 1)
    // It comes to the mouth of its chamber from a little behind it, on the chamber's line.
    const lead = 0.026 * (1 - between(u, ROUND.picked, ROUND.over)), middle = seated(swung, h.turn, seat).add(v(0, 0, lead))
    const has = inEye(with_(pinch, seated(OPENS, 0, ROUND.letIn), middle), pinch.pose), go = between(u, 0.04, ROUND.over)
    if (u <= ROUND.in) {
      const fingers = u >= ROUND.over ? { inGun: new Matrix4().compose(middle, new Quaternion(), ONE) } : { inHand: outOfPalm(i, between(u, 0, ROUND.picked)) }
      const w = mixed({ ...BESIDE }, has, go)
      w.at.add(AWAY_FROM.clone().multiplyScalar(Math.sin(PI * go)).applyQuaternion(gunTurn))
      return { wrist: { ...w, pose: thumbUp(blend(KEEPS, pinch.pose, between(u, 0, ROUND.picked)), Math.sin(PI * between(u, 0, ROUND.picked))) }, at: 'round', palm: i, shut: 1, fingers }
    }
    // Off it, back and over, and on to its rim.
    const k = between(u, ROUND.in, ROUND.thumb), w = mixed(has, pressing(middle), k), off = Math.sin(PI * k)
    w.at.add(v(-0.008, 0.004, 0.028).multiplyScalar(off).applyQuaternion(gunTurn))
    return { wrist: { ...w, pose: lets(w.pose, Math.sqrt(off)) }, at: 'round', palm: i, shut: 1, fingers: { inGun: new Matrix4().compose(middle, new Quaternion(), ONE) } }
  }
  if (h.turn !== 0) {
    // From the rim down the cylinder's outer side, which goes with his fingers, and back for the next.
    // Drawn between two ticks it may be a little short of the chamber it has just come to.
    const k = after ? between(h.turn < 0 ? 1 + h.turn : h.turn, 0.08, 1) : 1, w = mixed(pressing(seated(swung, after ? h.turn : 0, 1)), BESIDE, k)
    return { ...none, wrist: { ...w, at: w.at.clone().add(AWAY_FROM.clone().multiplyScalar(Math.sqrt(Math.max(0, Math.sin(PI * k)))).applyQuaternion(gunTurn)), pose: blend(w.pose, KEEPS, between(k, 0.3, 1)) }, at: 'turns', shut: 1 }
  }
  const comes = between(h.open, 0.3, 1)
  if (h.palm > 0) return { ...none, wrist: mixed(DOWN, SHOWS, comes), at: 'shows' }
  // The cylinder swings out to meet him: he comes to it the way his fingers point, and shuts them when he is there.
  const on = onDrum(gun, gunTurn, swung, 0), drum = mixed(DOWN, on, comes)
  drum.at.add(v(0, -1, 0).applyQuaternion(on.turn).multiplyScalar(0.12 * Math.sin(PI * clamp(comes / 0.92) ** 1.6)))
  return { ...none, wrist: { ...drum, pose: blend(opened(on.pose), on.pose, smooth((comes - 0.9) / 0.1)) }, at: 'drum' }
}

/** The rounds in the palm, the left hand's own frame. */
export const palmed = (n: number, shut: number): Matrix4[] => Array.from({ length: Math.min(6, Math.max(0, n)) }, (_, i) => inPalm(i, shut))
