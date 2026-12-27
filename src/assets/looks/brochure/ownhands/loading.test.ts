/**
 * The owner, 2026-12-27: "Some minor things I noticed, like clipping and loading bullets into the revolver being off." What the eye cannot judge of the loading (loading.ts) is measured here: a
 * round is where the fingers that hold it are, meets its chamber on the chamber's line, and nothing of his hands goes through the gun, the brass or one another.
 */
import { Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { OwnHands } from '../../../../contract/ownHands.ts'
import { HAND, jointsOf } from './hand.ts'
import { DOWN, frameOf, hangOpen, inChamber, leftAtCylinder, palmed, rodAt, type AtCylinder } from './loading.ts'
import { CRANE, CYLINDER, OPENS, ROD } from './revolver.ts'

type Now = Pick<OwnHands, 'open' | 'loading' | 'palm' | 'turn' | 'shuts'>
const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
interface At { readonly h: Now; readonly c: AtCylinder; readonly toGun: Matrix4; readonly swung: number }
function at(h: Now, after = false, swung = OPENS): At {
  const hang = hangOpen(h), gun = new Matrix4().compose(hang.at, hang.turn, v(1, 1, 1))
  return { h, c: leftAtCylinder(h, gun, hang.turn, swung, after), toGun: gun.clone().invert(), swung }
}
const rest: Now = { open: 1, loading: null, palm: 0, turn: 0 }
const N = 60, shares = Array.from({ length: N + 1 }, (_, i) => i / N)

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
function gunAt(swung: number, push: number): Readonly<Record<string, Solid>> {
  const middle = v(CYLINDER.at[0] - CRANE.x, CYLINDER.at[1] - CRANE.y, 0).applyAxisAngle(v(0, 0, 1), swung).add(v(CRANE.x, CRANE.y, 0)), [front, back] = [CYLINDER.at[2] - CYLINDER.half, CYLINDER.at[2] + CYLINDER.half]
  return {
    cylinder: rod(middle.x, middle.y, front, back, CYLINDER.radius), rod: rod(middle.x, middle.y, front - ROD.long + ROD.stroke * push, front, 0.0045),
    barrel: rod(0, 0.063, -0.276, -0.09, 0.0148), shroud: rod(0, 0.0405, -0.183, -0.09, 0.0115), strap: box(0, 0.0795, -0.058, 0.0205, 0.0115, 0.086), belly: box(0, 0.0085, -0.05, 0.0265, 0.0125, 0.1),
    shield: box(0, 0.04, -0.012, 0.05, 0.064, 0.025), guard: box(0, -0.012, -0.05, 0.0105, 0.034, 0.066),
    'his right hand': (p) => Math.min(...rightBones.map((b) => bone(b)(p))),
  }
}

/** The left hand's bones in the gun's frame: each a line from joint to joint, points along it, and how thick it is there. */
function fingersIn({ c, toGun }: At): { readonly p: Vector3; readonly r: number; readonly finger: number; readonly end: boolean }[] {
  return jointsOf(c.wrist.pose, -1).flatMap(({ at: j, thick }, finger) => [0, 1, 2].flatMap((k) => [0, 0.5, 1].map((s) => ({
    p: j[k]!.clone().lerp(j[k + 1]!, s).applyQuaternion(c.wrist.turn).add(c.wrist.at).applyMatrix4(toGun), r: thick[k]! + (thick[k + 1]! - thick[k]!) * s, finger, end: k === 2 && s === 1,
  }))))
}
const FINGER = ['the first finger', 'the middle finger', 'the ring finger', 'the little finger', 'the thumb']
/** The deepest that any finger is in any part of the gun, metres, and which. */
function deepest(of: readonly At[]): { readonly metres: number; readonly what: string } {
  let worst = { metres: 0, what: 'none' }
  for (const a of of) {
    const gun = gunAt(a.swung, rodAt(a.h))
    for (const { p, r, finger, end } of fingersIn(a)) for (const [part, solid] of Object.entries(gun)) {
      const deep = (end ? r * 0.45 : r) - solid(p)
      if (deep > worst.metres) worst = { metres: deep, what: `${FINGER[finger]} in ${part}, ${JSON.stringify({ ...a.h.loading, open: a.h.open, turn: a.h.turn, palm: a.h.palm })}` }
    }
  }
  return worst
}
/** The round between his fingers in the gun's frame. */
const roundIn = ({ c, toGun }: At): Matrix4 | null => (c.fingers === null ? null : 'inGun' in c.fingers ? c.fingers.inGun : toGun.clone().multiply(new Matrix4().compose(c.wrist.at, c.wrist.turn, v(1, 1, 1))).multiply(c.fingers.inHand))
const middleOf = (m: Matrix4): Vector3 => new Vector3().setFromMatrixPosition(m)

const rounds = (palm: number): At[] => shares.map((share) => at({ ...rest, palm, loading: { of: 'round', share } }))
const cases = shares.map((share) => at({ ...rest, palm: share > 0.42 ? 6 : 0, loading: { of: 'cases', share } }))
const turns = shares.slice(1).map((turn) => at({ ...rest, palm: 5, turn }, true))

describe('a round and the hand that has it', () => {
  it('is never anywhere by itself: it goes from the palm to the chamber without a jump, and between his fingers till it is let in', () => {
    const path = rounds(6), mid = path.map((a) => middleOf(roundIn(a)!))
    // 0.56 s in 60 steps: 2.5 cm in one of them would be 2.7 metres a second.
    for (let i = 1; i <= N; i++) expect(mid[i]!.distanceTo(mid[i - 1]!), `at ${i / N}`).toBeLessThan(0.025)
    for (const a of path.filter((x) => x.h.loading!.share >= 0.26 && x.h.loading!.share <= 0.64)) {
      const m = roundIn(a)!, rim = v(0, 0, 0.0204).applyMatrix4(m), ends = fingersIn(a).filter((f) => f.end)
      for (const f of [ends[0]!, ends[4]!]) expect(f.p.distanceTo(rim), `${FINGER[f.finger]} at ${a.h.loading!.share.toFixed(2)}`).toBeLessThan(0.0072 * 1.05 + 0.0085)
    }
  })
  it('goes in on the chamber’s own line, always the one before his thumb, and home', () => {
    const line = inChamber(0, OPENS, 0, 0)
    for (const a of rounds(3).filter((x) => x.h.loading!.share >= 0.45)) {
      const m = roundIn(a)!, p = middleOf(m)
      expect(Math.hypot(p.x - line.x, p.y - line.y)).toBeLessThan(1e-6)
      expect(new Quaternion().setFromRotationMatrix(m).angleTo(new Quaternion())).toBeLessThan(1e-6)
    }
    expect(middleOf(roundIn(rounds(3).at(-1)!)!).distanceTo(line)).toBeLessThan(1e-6)
  })
  it('no finger goes through a round that lies in the shut hand', () => {
    for (const pose of [HAND.hold, HAND.press, HAND.keeps]) for (const m of palmed(pose === HAND.keeps ? 6 : 5, 1)) for (const { at: j, thick } of jointsOf(pose, -1)) for (let k = 0; k < 3; k++) for (const s of [0, 0.5, 1]) {
      const p = j[k]!.clone().lerp(j[k + 1]!, s).applyMatrix4(m.clone().invert()), off = Math.hypot(p.x, p.y, Math.max(0, Math.abs(p.z) - 0.02))
      expect(thick[k + 1]! + 0.0062 - off, JSON.stringify([middleOf(m).toArray().map((x) => x.toFixed(3)), k, s])).toBeLessThan(0.005)
    }
  })
  it('as many lie in the palm as are left, no two in one place, open or shut', () => {
    for (const shut of [0, 1]) for (let n = 0; n <= 6; n++) {
      const lie = palmed(n, shut).map(middleOf)
      expect(lie).toHaveLength(n)
      for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) expect(Math.hypot(lie[a]!.y - lie[b]!.y, lie[a]!.z - lie[b]!.z), `${a} and ${b}, ${shut}`).toBeGreaterThan(0.0118)
    }
  })
})

describe('nothing of his hand goes through the gun', () => {
  // A finger gives as it is pressed on something; this is as far as it is seen to.
  const GIVES = 0.004
  it.each([['a round', rounds(6)], ['the turn after it', turns], ['the rod struck', cases], ['the cylinder looked at', [at(rest)]], ['the palm shown', [at({ ...rest, palm: 6 })]]] as const)('%s', (_, all) => {
    const worst = deepest(all)
    expect(worst.metres, worst.what).toBeLessThan(GIVES)
  })
  it('the cylinder pressed home', () => {
    const worst = deepest(shares.map((k) => at({ ...rest, open: 1 - k, shuts: true }, false, OPENS * Math.max(0, 1 - k * 1.6))))
    expect(worst.metres, worst.what).toBeLessThan(GIVES)
  })
  it('his palm is on the rod as it is struck, and by his coat before it comes with rounds', () => {
    const strike = cases.find((a) => rodAt(a.h) > 0.98)!, tip = v(0, 0, CYLINDER.at[2] - CYLINDER.half - ROD.long + ROD.stroke * rodAt(strike.h)), middle = inChamber(0, OPENS, 0, 0).add(inChamber(3, OPENS, 0, 0)).multiplyScalar(0.5)
    const inHand = v(middle.x, middle.y, tip.z).applyMatrix4(strike.toGun.clone().invert()).sub(strike.c.wrist.at).applyQuaternion(strike.c.wrist.turn.clone().invert())
    expect(Math.abs(inHand.x)).toBeLessThan(0.03)
    expect(inHand.y).toBeGreaterThan(0.02)
    expect(inHand.y).toBeLessThan(0.09)
    expect(Math.abs(inHand.z - 0.02)).toBeLessThan(0.006)
    expect(Math.min(...cases.map((a) => a.c.wrist.at.distanceTo(DOWN.at)))).toBeLessThan(0.02)
  })
})
