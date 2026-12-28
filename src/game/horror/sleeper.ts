/**
 * How a hunter lies asleep. The coordinating session, 2026-12-27: "legs folded under it, chin on the ground, tail round itself." Until then it stood on folded legs by the day's rig, its tail out stiff a metre over the ground
 * and its chin a hand above it. Metres in the animal's own frame at scale 1, its feet's ground at 0, its front +Z, curled to +X (its left); who curls the other way is its mirror (`side`, by its seed). Turns are radians, YXZ: down,
 * to +X, over to its right. The rules' body of a sleeper is measured from this as it is drawn (core/data/nightBodies.ts ASLEEP): tools/look/sleeper.ts prints it.
 */
import * as T from 'three'
import { BONE, type Body } from './body.ts'
import { joint, limb } from './limbs.ts'

type Three = readonly [x: number, y: number, z: number]
/** A leg: where its ankle lies, which way its knee stands out, which way its long foot and its toes lie from there, level or down. */
export interface SleepingLeg { readonly ankle: Three; readonly knee: Three; readonly foot: Three; readonly toes: Three }
export interface Sleeper {
  readonly hip: Three
  readonly back: Three
  /** The forebody's turn on top of the back's. */
  readonly chest: Three
  /** The skull's hinge, its turn, and which way the neck is bowed between it and the shoulders. */
  readonly head: Three
  readonly skull: Three
  readonly bow: Three
  /** The same three with its head lifted off the ground to look at who goes by, all else of it lying as it lay. Absent: it does not. */
  readonly up?: { readonly head: Three; readonly skull: Three; readonly bow: Three }
  /** The four lengths of the tail from the hips on, each turned by itself: down is below 0, and past a quarter turn to one side it comes forward again. */
  readonly tail: readonly [Three, Three, Three, Three]
  /** On the side it curls to, and on the other. */
  readonly near: SleepingLeg
  readonly off: SleepingLeg
  /** Which way the upper arm and the forearm lie from the shoulder, on the side it curls to; the other is its mirror. */
  readonly arm: readonly [upper: Three, fore: Three]
}

/** By the kind's name in the kit. The hunters drawn by gpt-6.3-astra, 2026-12-27; the gallimimus, as a swan lies, its head on its back, 2026-12-28. */
export const SLEEPERS: Record<string, Sleeper> = {
  'animal.velociraptor': {
    hip: [0, 0.214, 0], back: [-0.039, 0, -0.166], chest: [0.484, -0.189, 0.123],
    head: [0.162, 0.166, 0.988], skull: [0.11, 2.561, -0.199], bow: [-0.752, -0.161, 0.639],
    tail: [[-0.361, -1.298, 0], [-0.1, -2.478, 0], [-0.075, -3.32, 0], [-0.063, -3.794, 0]],
    near: { ankle: [0.352, 0.064, -0.045], knee: [-0.131, -0.092, 1], foot: [0.09, -0.12, 1], toes: [-0.03, -0.17, 1] },
    off: { ankle: [-0.277, 0.064, -0.086], knee: [-0.077, -0.157, 1], foot: [-0.407, -0.129, 1], toes: [-0.006, -0.169, 1] },
    arm: [[0.839, 0.781, -0.705], [-0.543, -0.523, 1]],
  },
  'animal.dilophosaurus': {
    hip: [0, 0.315, 0], back: [-0.037, 0, -0.123], chest: [0.561, -0.197, 0.143],
    head: [0.256, 0.295, 1.894], skull: [0.21, 2.262, 0.043], bow: [-0.849, -0.258, 0.461],
    tail: [[-0.277, -1.638, 0], [-0.101, -2.905, 0], [-0.087, -3.042, 0], [-0.1, -3.186, 0]],
    near: { ankle: [0.5, 0.081, -0.137], knee: [-0.021, -0.068, 1], foot: [0.3, -0.07, 1], toes: [-0.128, -0.137, 1] },
    off: { ankle: [-0.434, 0.081, -0.142], knee: [0.037, -0.096, 1], foot: [-0.255, -0.07, 1], toes: [0.045, -0.138, 1] },
    arm: [[0.425, 0.58, -0.79], [-0.382, -0.729, 1]],
  },
  'animal.gallimimus': {
    hip: [0, 0.386, 0], back: [-0.126, 0, -0.07], chest: [0.052, 0.217, 0.037],
    head: [0.021, 0.846, 0.007], skull: [0.364, 3.25, -1.031], bow: [1, 0.958, 0.26],
    tail: [[-0.609, -1.052, 0], [-0.026, -2.019, 0], [-0.097, -2.795, 0], [0, -3.411, 0]],
    near: { ankle: [0.346, 0.061, -0.302], knee: [0.318, -0.39, 0.34], foot: [-0.246, -0.045, 1], toes: [-0.035, -0.126, 1] },
    off: { ankle: [-0.328, 0.061, -0.322], knee: [-0.301, -0.386, 0.36], foot: [0.213, -0.045, 1], toes: [0.05, -0.125, 1] },
    arm: [[0.89, 1.22, -1], [-0.5, -0.477, 1]],
    up: { head: [0.447, 1.314, 1.534], skull: [-0.065, 0.226, -0.132], bow: [0.831, 0.28, 1] },
  },
}

const turnOf = ([down, across, over]: Three, side: number): T.Quaternion => new T.Quaternion().setFromEuler(new T.Euler(down, across * side, over * side, 'YXZ'))
const put = ([x, y, z]: Three, side: number): T.Vector3 => new T.Vector3(x * side, y, z)

const between = (a: Three, b: Three, t: number): Three => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const raised = (s: Sleeper, t: number): Sleeper => (s.up === undefined || t <= 0 ? s : { ...s, head: between(s.head, s.up.head, t), skull: between(s.skull, s.up.skull, t), bow: between(s.bow, s.up.bow, t) })

/** Sets every bone of `bones` as it lies, in the root's own frame. `side` 1: curled to its left; `breath` -1 to 1; `rise`: how much higher the ground is at a place of that frame than under it; `lifted`: how far its head is up, 0 to 1. */
export function lieAsleep({ build, bind }: Body, bones: readonly T.Bone[], given: Sleeper, side: 1 | -1, breath: number, rise: (x: number, z: number) => number, lifted = 0): void {
  const s = raised(given, lifted)
  const one = new T.Vector3(1, 1, 1), m = new T.Matrix4(), span = (a: number, b: number): T.Vector3 => bind[b]!.clone().sub(bind[a]!)
  const set = (bone: number, at: T.Vector3, turn: T.Quaternion, size = one): void => {
    // The skin was cut unturned about `bind`.
    bones[bone]!.matrixWorld.compose(at, turn, size).multiply(m.makeTranslation(-bind[bone]!.x, -bind[bone]!.y, -bind[bone]!.z))
  }
  const grounded = (p: T.Vector3): T.Vector3 => p.setY(p.y + rise(p.x, p.z))
  // The breath of one that sleeps: all of its side goes up with it, slowly.
  const deep = new T.Vector3(1 + 0.035 * breath, 1 + 0.045 * breath, 1)
  const hip = grounded(put(s.hip, side)), back = turnOf(s.back, side), chestTurn = back.clone().multiply(turnOf(s.chest, side)), chest = span(BONE.pelvis, BONE.chest).applyQuaternion(back).add(hip)
  set(BONE.pelvis, hip, back, deep)
  set(BONE.chest, chest, chestTurn, deep)

  // The neck, from the shoulders down to the head on the ground; no longer than it is.
  const nape = span(BONE.chest, BONE.neck1).applyQuaternion(chestTurn).add(chest), head = grounded(put(s.head, side)), [l1, l2] = [span(BONE.neck1, BONE.neck2).length(), span(BONE.neck2, BONE.head).length()]
  const reach = head.clone().sub(nape)
  if (reach.length() > (l1 + l2) * 1.05) head.copy(nape).addScaledVector(reach.normalize(), (l1 + l2) * 1.05)
  const middle = new T.Vector3()
  joint(nape, head, l1, l2, put(s.bow, side).normalize(), middle)
  const toward = (a: number, b: number, from: T.Vector3, to: T.Vector3, base: T.Quaternion): T.Quaternion => new T.Quaternion().setFromUnitVectors(span(a, b).normalize().applyQuaternion(base), to.clone().sub(from).normalize()).multiply(base)
  const first = toward(BONE.neck1, BONE.neck2, nape, middle, chestTurn)
  set(BONE.neck1, nape, first)
  set(BONE.neck2, middle, toward(BONE.neck2, BONE.head, middle, head, first))
  set(BONE.head, head, turnOf(s.skull, side))

  const chain = [BONE.tail1, BONE.tail2, BONE.tail3, BONE.tail4] as const, from = span(BONE.pelvis, BONE.tail1).applyQuaternion(back).add(hip)
  chain.forEach((bone, i) => {
    const turn = turnOf(s.tail[i]!, side)
    set(bone, i === 0 ? from : grounded(from.clone()), turn)
    if (i < 3) from.add(span(bone, chain[i + 1]!).applyQuaternion(turn))
  })

  const { thigh, shin, meta } = build.leg
  for (const [bone, own] of [[BONE.thighL, 1], [BONE.thighR, -1]] as const) {
    const leg = own === side ? s.near : s.off, socket = new T.Vector3(own * build.hipX, -0.034 * build.hip, 0.011 * build.hip).applyQuaternion(back).add(hip), ankle = grounded(put(leg.ankle, side)), pole = put(leg.knee, side).normalize(), knee = new T.Vector3()
    const gap = ankle.clone().sub(socket), most = (thigh + shin) * 0.985
    if (gap.length() > most) ankle.copy(socket).addScaledVector(gap.normalize(), most)
    joint(socket, ankle, thigh, shin, pole, knee)
    const foot = put(leg.foot, side).normalize(), toe = ankle.clone().addScaledVector(foot, meta), toes = put(leg.toes, side).normalize()
    limb(bones[bone]!, socket, knee, pole)
    limb(bones[bone + 1]!, knee, ankle, pole)
    limb(bones[bone + 2]!, ankle, toe, new T.Vector3(0, 1, 0))
    const x = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), toes).normalize()
    bones[bone + 3]!.matrixWorld.makeBasis(x, new T.Vector3().crossVectors(toes, x), toes).setPosition(toe)
  }

  if (build.arm) {
    const { at, upper, fore } = build.arm
    for (const [bone, own] of [[BONE.upperL, 1], [BONE.upperR, -1]] as const) {
      const shoulder = new T.Vector3(own * at[0], at[1], at[2]).sub(bind[BONE.chest]!).applyQuaternion(chestTurn).add(chest), elbow = shoulder.clone().addScaledVector(put(s.arm[0], own).normalize().applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0, s.chest[1] * side, 0))), upper)
      const wrist = elbow.clone().addScaledVector(put(s.arm[1], own).normalize().applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0, s.chest[1] * side, 0))), fore), ahead = new T.Vector3(0, 0, 1).applyQuaternion(chestTurn)
      limb(bones[bone]!, shoulder, elbow, ahead)
      limb(bones[bone + 1]!, elbow, wrist, new T.Vector3(0, 1, 0))
    }
  }
}
