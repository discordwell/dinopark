import { Matrix4, Quaternion, Vector3 } from 'three'
import type { OwnHands, Reach } from '../../../../contract/ownHands.ts'
import { PI, tau } from '../ink.ts'
import { framesOf } from './bones.ts'
import { blend, HAND, type HandPose } from './hand.ts'
import { hold, mirrored, opened, turnedSo, wristAt, type HoldName } from './hold.ts'
import { clamp, DOWN, held, smooth, v, type Wrist } from './loading.ts'

/**
 * His hand gone out to a thing of the world (`Reach`), and his two hands on a bar or a wheel. Eye space. Round a bar it closes by how thick that is and which way it runs, in a hold found on a bar as thick (hold.ts); what
 * strains is the arm behind it (`strains`), for a hand that trembled on a bar would be in it.
 */

/** The holds round a bar, by half its thickness, metres. */
const BARS: readonly (readonly [number, HoldName])[] = [[0.013, 'bar13'], [0.017, 'rimJeep'], [0.0225, 'bar22'], [0.0245, 'rimDoor'], [0.028, 'bar28'], [0.0375, 'bar37'], [0.039, 'bar39'], [0.046, 'bar46'], [0.054, 'bar54'], [0.079, 'bar79'], [0.125, 'relay']]
const barHold = (half: number): HoldName => BARS.reduce((best, b) => (Math.abs(b[0] - half) < Math.abs(best[0] - half) ? b : best))[1]

/** A hand shut round a bar through `at` along `line`, half as thick as `half`: its wrist on the side of `from`, its thumb to the middle of him, up on an upright one, to him on one that points at him; round a wheel (`goes`) always along `line`, however steep that is where he has it. */
export function roundBar(at: Vector3, line: Vector3, half: number, from: Vector3, side: 1 | -1 = -1, goes = false): Wrist {
  const thumb = line.clone().normalize(), up = Math.abs(thumb.y) > 0.75, toHim = Math.abs(thumb.z) > 0.75
  if (!goes && (up ? thumb.y : toHim ? thumb.z : -side * thumb.x) < 0) thumb.negate()
  const found = hold(barHold(half)), turn = turnedSo(v(1, 0, 0), v(0, 0, 1), thumb.multiplyScalar(-side), from)
  return wristAt(side < 0 ? found : mirrored(found), new Matrix4().compose(at, turn, v(1, 1, 1)))
}
/** The way out of a plane two ways lie in, to him: the side of a bar he stands on, by the line it runs along and the world's up. A bar has edges, and the hold was found as they lie. */
const toHim = (line: Vector3, up: Vector3): Vector3 => { const out = line.clone().cross(up).normalize(); return out.z < 0 ? out.negate() : out }
const upOf = (x: { readonly up?: { readonly x: number; readonly y: number; readonly z: number } }): Vector3 => (x.up === undefined ? v(0, 1, 0) : v(x.up.x, x.up.y, x.up.z))

/** The end of his forefinger, held out: the left hand's frame. */
const POINTS = ((): Vector3 => { const p = framesOf(HAND.point).index.tip; return v(-p.x, p.y, p.z) })()
/** Between the ends of thumb and forefinger, and how both are bent. */
const PINCHES = ((): { readonly pose: HandPose; readonly at: Vector3 } => { const pose = hold('pen').pose, F = framesOf(pose), p = F.index.tip.clone().add(F.thumb.tip).multiplyScalar(0.5); return { pose, at: v(-p.x, p.y, p.z) } })()

export interface Reaches { readonly wrist: Wrist; /** How hard his arm shakes with it. */ readonly strains: number }

/** R340: his hands on a jeep's wheel or a bar across him, or the right one at the key, between finger and thumb. */
export function onWheel(w: NonNullable<OwnHands['wheel']>, side: 1 | -1, s: number, hurt: boolean): Wrist {
  const at = side < 0 ? w.left : w.right, p = v(at.x, at.y, at.z)
  if (side > 0 && w.key) {
    const shake = hurt ? 0.0022 : 0.0009, h = held(p, v(-0.2, 0.18, -1), v(-0.75, -0.5, -0.2), PINCHES.pose)
    return { ...h, at: p.add(v(shake * Math.sin(s * 31), shake * Math.sin(s * 37), 0)).sub(v(-PINCHES.at.x, PINCHES.at.y, PINCHES.at.z).applyQuaternion(h.turn)) }
  }
  const way = w.ways === undefined ? v(w.right.x - w.left.x, w.right.y - w.left.y, w.right.z - w.left.z) : side < 0 ? v(w.ways.left.x, w.ways.left.y, w.ways.left.z) : v(w.ways.right.x, w.ways.right.y, w.ways.right.z)
  if (w.ways === undefined) return roundBar(p, way, w.half, toHim(way, upOf(w)), side)
  // The left thumb goes on round the rim to the right, the right one to the left.
  return roundBar(p, way.multiplyScalar(-side), w.half, toHim(v(w.ways.left.x, w.ways.left.y, w.ways.left.z), v(w.ways.right.x, w.ways.right.y, w.ways.right.z)), side, true)
}

/** R372: the free hand on his other forearm, where it bleeds: laid there while it only waits, shut on it as it presses. */
export function onHisArm(r: Reach, right: Wrist | null, s: number, low: number): Wrist {
  const presses = r.done !== null
  // Across before him to the right arm's wrist, over the top of it, all of the hand in the frame: it is the sign that E does something. The arm itself hangs below the frame.
  // Beside the gun, which that arm holds: laid farther over, his fingers were in its cylinder (2026-12-27); and `low`, with the gun laid over to the left, farther from it.
  const at = v(-0.045, -0.075 - (presses ? 0.012 : 0) + 0.002 * Math.sin(s * 5), -0.36).add(right === null ? v(0, 0, 0) : v(0, Math.min(0, right.at.y + 0.2) * 0.3, 0)).add(v(-0.085, -0.02, 0.035).multiplyScalar(right === null ? 0 : low)), out = held(at, v(0.9, -0.3, -0.3), v(-0.2, -0.86, -0.46), presses ? HAND.hook : HAND.open), k = clamp(r.share)
  return { at: DOWN.at.clone().lerp(out.at, k), turn: DOWN.turn.clone().slerp(out.turn, k), pose: blend(HAND.rest, out.pose, k) }
}

/** The share of a sixth of a turn a hand goes round with a wheel before it lets go of it. */
const HOLDS_FOR = 0.7
/** An arm's length, wrist from the eye, at most. */
const ARM = 0.52
/** How far under the look a waiting hand's wrist may lie, for each metre before the eye: its fingers are in the frame. */
const SEEN_DOWN = 0.38
/** The same for the hand he leans on: its back is seen, and his weight on it. */
const LEAN_DOWN = 0.4
/** The free hand gone out to a thing it can use (OwnHands.reach): open and a little unsure while it waits; closed on it and straining while it works it. */
export function reaching(r: Reach, s: number, hurt: boolean): Reaches {
  const at = v(r.at.x, r.at.y, r.at.z)
  // Behind the eye or under the feet it is reached for only so far down. (R447: but an arm that is in behind something stays there, whichever way he looks.)
  const stays = r.behind !== undefined && r.done !== null
  if (at.z > -0.18 && !stays) at.z = -0.18
  // 592: tapped at and not held, it has hold of it as when it works it, and slides off.
  const working = r.done !== null || r.tries !== undefined, T = r.tries, has = T === undefined ? 1 : T.grip
  const up = upOf(r), far = at.length(), dir = at.clone().normalize(), line = r.across === undefined ? v(1, 0, 0) : v(r.across.x, r.across.y, r.across.z)
  /** Whether it is shut round what is there: then it is exactly there. */
  let shut = false
  /** Round a bar: shut on it; or, while it only waits, before it with the palm held up and out to it, so that it is seen to be a hand. */
  const bar = (on: Vector3, way: Vector3, half: number, from: Vector3, goes = false): Wrist => {
    shut = working
    return working ? roundBar(on, way, half, from, -1, goes) : held(on.clone().add(v(-0.035, -0.09, 0.13)), v(dir.x * 0.4 + 0.2, 0.75, -0.8), v(0.1, -0.75, -0.75), HAND.open)
  }
  let out: Wrist
  switch (r.grip) {
    case 'lever':
      out = bar(at, line, r.half ?? 0.028, toHim(line, up))
      break
    case 'crank':
      // A handle that points at him he takes from over it, his forearm from below and the left; a rail that stands up as it stands before him; and round with it.
      out = bar(at, line, r.half ?? 0.028, Math.abs(line.dot(up)) > 0.8 * line.length() ? at.clone().negate() : Math.abs(line.z) > 0.75 * line.length() ? v(-0.85, -0.5, 0.1) : toHim(line, up))
      break
    case 'wheel': {
      // Its rim taken a little to the right of its top and brought round, a new hold every sixth of a turn.
      // By himself (445) he has it, draws it round as far as it comes, and slides off it down and toward him, his fingers opening.
      const f = r.done === null ? 0 : (r.done * 6) % 1, back = clamp((f - HOLDS_FOR) / (1 - HOLDS_FOR)), rim = r.rim ?? 0.175
      // Round with it as long as he has it; then off it, and back to where he takes it anew.
      const a = 0.28 - (f < HOLDS_FOR ? f : HOLDS_FOR * (1 - smooth((back - 0.36) / 0.4))) * (tau / 6) - 0.5 * (T?.pull ?? 0)
      const over = line.clone().multiplyScalar(Math.sin(a)).addScaledVector(up, Math.cos(a)), way = line.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, -Math.sin(a))
      out = bar(at.clone().addScaledVector(over, rim), way, r.half ?? 0.0245, toHim(line, up), true)
      // Letting go to take it anew: off it toward him, open, and back.
      if (back > 0) { const opens = smooth(back / 0.3) * (1 - smooth((back - 0.82) / 0.18)), lets = smooth((back - 0.24) / 0.22) * (1 - smooth((back - 0.66) / 0.2)); out = { at: out.at.addScaledVector(v(0, -1, 0).applyQuaternion(out.turn), 0.13 * lets), turn: out.turn, pose: blend(out.pose, opened(out.pose), opens) } }
      break
    }
    case 'offer':
      // R389: the open palm, up, held out low before him as far as his arm goes, and still.
      out = held(v(Math.max(-0.24, Math.min(0.02, at.x * 0.3 - 0.06)), working ? -0.2 : -0.27, working ? -0.5 : -0.36), v(dir.x * 0.5 + 0.12, 0.02, -1), v(0.06, 1, 0.1), hold('treat').pose)
      break
    case 'lean': {
      // 555: flat on the edge, its fingers over it, his weight behind it. Up against a thing its edge lies under the frame: the hand is then in the frame's foot, over where it lies.
      const flat = hold('plate')
      out = wristAt(flat, new Matrix4().compose(at.clone().add(v(-0.01, 0, 0.02)), turnedSo(v(0, 1, 0), v(0, 0, 1), v(dir.x * 0.3 + 0.1, 0.02, -1), v(0, 1, 0)), v(1, 1, 1)))
      out.at.z = Math.min(out.at.z, -0.4)
      out.at.y = Math.max(out.at.y, LEAN_DOWN * out.at.z)
      break
    }
    case 'push': {
      // R447: the flat of it on the plate, the fingers up, his arm behind it.
      const flat = hold('plate')
      shut = working
      out = wristAt(flat, new Matrix4().compose(at.clone().add(v(0, 0, working ? 0 : 0.09)), new Quaternion(), v(1, 1, 1)))
      break
    }
    case 'behind': {
      // R447: in along the casing's side, and round behind it, the fingers after whatever is there.
      const B = r.behind ?? { in: 0, into: { x: 0, y: 0, z: -1 } }, into = v(B.into.x, B.into.y, B.into.z)
      const along = into.clone().multiplyScalar(1 - 0.8 * B.in).add(line.clone().multiplyScalar(0.18 + 0.85 * B.in)).add(v(0, working ? 0.05 : 0.2, 0))
      out = held(at.clone(), along, line.clone().multiplyScalar(0.95 - 0.7 * B.in).add(into.clone().multiplyScalar(-0.85 * B.in)).add(v(0, -0.25, 0)), working ? blend(HAND.open, hold('bar13').pose, clamp((r.strain - 0.15) / 0.5)) : HAND.open)
      break
    }
    case 'press': {
      const h = held(v(0, 0, 0), dir.clone().add(v(0.2, 0.42, 0)), v(0.35, -0.8, -0.35), HAND.point)
      out = { ...h, at: at.clone().addScaledVector(dir, working ? 0 : -0.045).sub(POINTS.clone().applyQuaternion(h.turn)) }
      break
    }
    default: {
      // Down and out to something small, the palm under, the fingers about to close.
      const h = held(v(0, 0, 0), dir.clone().add(v(0.18, 0.5, -0.1)), v(0.35, -0.8, -0.4), working ? PINCHES.pose : HAND.open)
      out = { ...h, at: at.clone().addScaledVector(dir, working ? 0 : -0.03).sub(PINCHES.at.clone().applyQuaternion(h.turn)) }
    }
  }
  const wrist = out.at
  let pose = out.pose
  if (T !== undefined) {
    // His fingers open first; then it is off it, back along itself, and down.
    const [back, down] = [smooth(clamp((T.slip - 0.28) / 0.45)), smooth(clamp((T.slip - 0.74) / 0.26))]
    wrist.addScaledVector(v(0, -1, 0).applyQuaternion(out.turn), 0.17 * back).add(v(-0.03 * down, -0.13 * down, 0))
    pose = blend(blend(opened(pose), HAND.open, down), pose, smooth(clamp((has - 0.72) / 0.28)))
  }
  const reach = wrist.length(), most = working ? ARM + 0.16 : ARM + 0.16 * (T?.grip ?? 0)
  // What it has hold of it reaches: he leans to it, and his arm is straight.
  if (reach > most && !stays && !shut) wrist.multiplyScalar(most / reach)
  // R369: the hand gone out is how he knows that E does something (far-5, 769 and 788), so it is seen to be out: to what lies at his feet it points down from the
  // frame's lower edge, and is not itself below it.
  if (!working && r.grip !== 'lean' && wrist.y < SEEN_DOWN * wrist.z) { wrist.z = Math.min(wrist.z, -0.42); wrist.y = SEEN_DOWN * wrist.z }
  // Too near the eye it would fill the picture: a hand is never held against the face.
  if (far < 0.35 && !stays) wrist.z = Math.min(wrist.z, -0.24)
  // What it holds holds it: what shakes then is the arm.
  const shake = (hurt ? 1.6 : 1) * (T !== undefined ? 0.002 + 0.0062 * r.strain : working ? 0.0016 + 0.0052 * r.strain : 0.0011), still = shut && (T?.slip ?? 0) < 0.3
  wrist.add(v(Math.sin(s * 41) + Math.sin(s * 27 + 2), Math.sin(s * 47 + 1) + Math.sin(s * 23), 0).multiplyScalar(still ? 0.00008 : shake))
  const k = clamp(r.share)
  return { wrist: { at: DOWN.at.clone().lerp(wrist, k), turn: DOWN.turn.clone().slerp(out.turn, k), pose: blend(HAND.rest, pose, k) }, strains: still ? shake * k : 0 }
}
