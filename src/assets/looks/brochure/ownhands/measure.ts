/**
 * What the eye cannot judge of the loading, measured on the skin as it is drawn: how far his thumb and fingers are off the round they hold, and how deep any part of his hand is in the gun. For the test beside
 * this (loading.test.ts) and for whoever is bending a hand (tools/look/grip.ts); the game has no use for it.
 */
import { Matrix4, Vector3 } from 'three'
import type { OwnHands } from '../../../../contract/ownHands.ts'
import { GRIP, RIM_TO_MIDDLE, ROUND_SIZE, type Grip } from './grip.ts'
import { DIGITS, HAND, jointsOf, type HandMesh } from './hand.ts'
import { frameOf, hangOpen, leftAtCylinder, rodAt, type AtCylinder } from './loading.ts'
import { CRANE, CYLINDER, OPENS, ROD } from './revolver.ts'

export type Now = Pick<OwnHands, 'open' | 'loading' | 'palm' | 'turn' | 'shuts'>
const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
export interface At { readonly h: Now; readonly c: AtCylinder; readonly toGun: Matrix4; readonly swung: number }
export function at(h: Now, after = false, swung = OPENS, grip: Grip = GRIP): At {
  const hang = hangOpen(h), gun = new Matrix4().compose(hang.at, hang.turn, v(1, 1, 1))
  return { h, c: leftAtCylinder(h, gun, hang.turn, swung, after, grip), toGun: gun.clone().invert(), swung }
}
export const rest: Now = { open: 1, loading: null, palm: 0, turn: 0 }

// ---------------------------------------------------------------- the gun as solids, in its own frame: how far a point is outside each, metres
type Solid = (p: Vector3) => number
const rod = (x: number, y: number, a: number, z: number, r: number): Solid => (p) => { const out = Math.hypot(p.x - x, p.y - y) - r, end = Math.max(a - p.z, p.z - z); return out > 0 && end > 0 ? Math.hypot(out, end) : Math.max(out, end) }
const box = (x: number, y: number, z: number, w: number, h: number, d: number): Solid => (p) => {
  const [a, b, c] = [Math.abs(p.x - x) - w / 2, Math.abs(p.y - y) - h / 2, Math.abs(p.z - z) - d / 2]
  return Math.max(a, b, c) > 0 ? Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) : Math.max(a, b, c)
}
/** The right hand round the grip (rig.ts RIGHT.pistol). */
const rightBones = ((): readonly (readonly [Vector3, Vector3, number])[] => {
  const turn = frameOf(v(-0.06, -0.12, -1), v(-1, 0.02, 0.1)), wrist = v(0.0245, -0.0405, 0.0925)
  return jointsOf(HAND.grip, 1).slice(1, 4).flatMap(({ at: j, thick }) => [0, 1, 2].map((k) => [j[k]!.clone().applyQuaternion(turn).add(wrist), j[k + 1]!.clone().applyQuaternion(turn).add(wrist), thick[k + 1]!] as const))
})()
const bone = ([a, b, r]: readonly [Vector3, Vector3, number]): Solid => (p) => { const ab = b.clone().sub(a), k = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, k)) - r }
export function gunAt(swung: number, push: number): Readonly<Record<string, Solid>> {
  const middle = v(CYLINDER.at[0] - CRANE.x, CYLINDER.at[1] - CRANE.y, 0).applyAxisAngle(v(0, 0, 1), swung).add(v(CRANE.x, CRANE.y, 0)), [front, back] = [CYLINDER.at[2] - CYLINDER.half, CYLINDER.at[2] + CYLINDER.half]
  return {
    cylinder: rod(middle.x, middle.y, front, back, CYLINDER.radius), rod: rod(middle.x, middle.y, front - ROD.long + ROD.stroke * push, front, 0.0045),
    barrel: rod(0, 0.063, -0.276, -0.09, 0.0148), shroud: rod(0, 0.0405, -0.183, -0.09, 0.0115), strap: box(0, 0.0795, -0.058, 0.0205, 0.0115, 0.086), belly: box(0, 0.0085, -0.05, 0.0265, 0.0125, 0.1),
    shield: box(0, 0.04, -0.012, 0.05, 0.064, 0.025), guard: box(0, -0.012, -0.05, 0.0105, 0.034, 0.066),
    'his right hand': (p) => Math.min(...rightBones.map((b) => bone(b)(p))),
  }
}

/** The deepest any part of his left hand's skin is in any part of the gun or of his other hand, metres, and which. */
export function deepest(hand: HandMesh, of: readonly At[]): { readonly metres: number; readonly what: string } {
  const skin = hand.mesh.geometry.getAttribute('position'), p = new Vector3()
  let worst = { metres: 0, what: 'none' }
  for (const a of of) {
    const gun = Object.entries(gunAt(a.swung, rodAt(a.h)))
    hand.write(a.c.wrist.pose)
    const to = new Matrix4().compose(a.c.wrist.at, a.c.wrist.turn, v(1, 1, 1)).premultiply(a.toGun)
    for (let i = 0; i < skin.count; i++) {
      p.fromBufferAttribute(skin, i).applyMatrix4(to)
      for (const [part, solid] of gun) {
        const deep = -solid(p)
        if (deep > worst.metres) worst = { metres: deep, what: `${DIGITS.find((d) => i >= hand.digits[d][0] && i < hand.digits[d][1]) ?? 'palm'} in ${part}, ${JSON.stringify({ ...a.h.loading, open: a.h.open, turn: a.h.turn, palm: a.h.palm })}` }
      }
    }
  }
  return worst
}

// ---------------------------------------------------------------- skin against brass

/** How thick a round is `behind` the back of its rim, metres, as it is drawn in the fingers (rounds.ts cutRound); null past its point. */
export function thickAt(behind: number): number | null {
  const z = 0.0211 - behind / ROUND_SIZE, rings = [[0.0072, 0.0211], [0.0072, 0.0178], [0.0059, 0.0175], [0.0058, 0.006], [0.0058, -0.0075], [0.0042, -0.0165], [0.0012, -0.0215]] as const
  for (let i = 1; i < rings.length; i++) {
    const [[r0, z0], [r1, z1]] = [rings[i - 1]!, rings[i]!]
    if (z <= z0 && z >= z1) return (r0 + ((r1 - r0) * (z0 - z)) / Math.max(1e-9, z0 - z1)) * ROUND_SIZE
  }
  return null
}

/** One digit's skin against the brass: how far off it is at the nearest, metres (below 0: into it), so far behind the rim's back, and on which side of the round, radians about it. */
export interface Touch { readonly gap: number; readonly behind: number; readonly side: number }
/** The nearest of a digit's skin to the round's side, `from` to `to` behind the back of the rim. `hand` as it is bent now; `round` in the hand's frame. */
export function touchOf(hand: HandMesh, digit: 'index' | 'middle' | 'ring' | 'little' | 'thumb', round: Matrix4, from: number, to: number): Touch {
  const [a, z] = hand.digits[digit], at = hand.mesh.geometry.getAttribute('position'), back = round.clone().invert(), corner = [new Vector3(), new Vector3(), new Vector3()], p = new Vector3()
  let best: Touch = { gap: Infinity, behind: 0, side: 0 }
  const N = 8
  for (let i = a; i < z; i += 3) {
    corner.forEach((c, k) => c.fromBufferAttribute(at, i + k).applyMatrix4(back))
    for (let u = 0; u <= N; u++) for (let w = 0; w <= N - u; w++) {
      p.set(0, 0, 0).addScaledVector(corner[0]!, u / N).addScaledVector(corner[1]!, w / N).addScaledVector(corner[2]!, 1 - (u + w) / N)
      const behind = RIM_TO_MIDDLE - p.z
      if (behind < from || behind > to) continue
      const gap = Math.hypot(p.x, p.y) - (thickAt(behind) ?? 0)
      if (gap < best.gap) best = { gap, behind, side: Math.atan2(p.x, p.y) }
    }
  }
  return best
}
/** How far the thumb's skin stands off the flat of the rim's back, metres (below 0: into it), within the rim. */
export function pressOf(hand: HandMesh, round: Matrix4): number {
  const [a, z] = hand.digits.thumb, at = hand.mesh.geometry.getAttribute('position'), back = round.clone().invert(), corner = [new Vector3(), new Vector3(), new Vector3()], p = new Vector3()
  let off = Infinity
  for (let i = a; i < z; i += 3) {
    corner.forEach((c, k) => c.fromBufferAttribute(at, i + k).applyMatrix4(back))
    for (let u = 0; u <= 8; u++) for (let w = 0; w <= 8 - u; w++) {
      p.set(0, 0, 0).addScaledVector(corner[0]!, u / 8).addScaledVector(corner[1]!, w / 8).addScaledVector(corner[2]!, 1 - (u + w) / 8)
      if (Math.hypot(p.x, p.y) < 0.0072 * ROUND_SIZE) off = Math.min(off, p.z - RIM_TO_MIDDLE)
    }
  }
  return off
}
